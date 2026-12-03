from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from .. import database, schemas, models, security, crud, deps, rate_limit, audit
from ..database import get_db

router = APIRouter(prefix="/auth", tags=["auth"])

TOO_MANY_LOGINS = "Muitas tentativas de login. Aguarde alguns minutos e tente de novo."
TOO_MANY_SIGNUPS = "Muitos cadastros a partir desta rede. Tente novamente mais tarde."


def register_user(user: schemas.UserCreate, request: Request, db: Session) -> models.User:
    """Cadastro compartilhado por /auth/signup e POST /users/."""
    ip_key = f"signup:{rate_limit.client_ip(request)}"
    rate_limit.raise_if_limited(rate_limit.signups_per_ip, ip_key, TOO_MANY_SIGNUPS)
    # Conta toda tentativa, inclusive com código de convite errado ou e-mail repetido:
    # assim o limite também freia adivinhar o código e varrer e-mails cadastrados.
    rate_limit.signups_per_ip.hit(ip_key)
    try:
        crud.ensure_signup_allowed(user)
    except HTTPException:
        audit.event("advisor_signup_denied", request, email=user.email)
        raise
    if crud.get_user_by_email(db, email=user.email):
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    created = crud.create_user(db=db, user=user)
    audit.event("signup", request, user_id=created.id, email=created.email, role=getattr(created.type, "value", created.type))
    return created


@router.post("/signup", response_model=schemas.UserResponse, status_code=status.HTTP_201_CREATED)
def signup(user: schemas.UserCreate, request: Request, db: Session = Depends(get_db)):
    return register_user(user, request, db)


@router.post("/login", response_model=schemas.Token)
def login_for_access_token(
    request: Request,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(database.get_db)
):
    ip = rate_limit.client_ip(request)
    account_key = f"login:{ip}:{form_data.username.strip().lower()}"
    ip_key = f"login:{ip}"
    rate_limit.raise_if_limited(rate_limit.login_failures_per_account, account_key, TOO_MANY_LOGINS)
    rate_limit.raise_if_limited(rate_limit.login_failures_per_ip, ip_key, TOO_MANY_LOGINS)

    user = crud.authenticate_user(db, email=form_data.username, password=form_data.password)

    if not user:
        rate_limit.login_failures_per_account.hit(account_key)
        rate_limit.login_failures_per_ip.hit(ip_key)
        audit.event("login_failed", request, email=form_data.username.strip().lower())
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou senha incorretos",
            headers={"WWW-Authenticate": "Bearer"},
        )

    rate_limit.login_failures_per_account.reset(account_key)
    audit.event("login_ok", request, user_id=user.id, email=user.email)
    return {"access_token": security.issue_token_for(user), "token_type": "bearer"}


@router.post("/change-password", response_model=schemas.Token)
def change_password(
    payload: schemas.PasswordChange,
    request: Request,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(deps.get_current_user),
):
    """Troca a senha pedindo a atual e encerra as outras sessões.

    Devolve um token novo para a sessão atual continuar; os antigos deixam de valer.
    """
    # Conta como tentativa de login: sem isso, um token roubado viraria um oráculo de senha.
    account_key = f"login:{rate_limit.client_ip(request)}:{current_user.email.lower()}"
    rate_limit.raise_if_limited(rate_limit.login_failures_per_account, account_key, TOO_MANY_LOGINS)
    if not security.verify_password(payload.current_password, current_user.hashed_password):
        rate_limit.login_failures_per_account.hit(account_key)
        audit.event("password_change_failed", request, user_id=current_user.id)
        raise HTTPException(status_code=400, detail="Senha atual incorreta.")

    current_user.hashed_password = security.get_password_hash(payload.new_password)
    current_user.token_version = (current_user.token_version or 0) + 1
    db.commit()
    db.refresh(current_user)
    audit.event("password_changed", request, user_id=current_user.id)
    return {"access_token": security.issue_token_for(current_user), "token_type": "bearer"}
