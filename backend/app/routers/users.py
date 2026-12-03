from fastapi import APIRouter, Depends, HTTPException, Request, UploadFile, File
from sqlalchemy.orm import Session
from PIL import Image, UnidentifiedImageError
import io
import logging
import os
import uuid

from .. import crud, schemas, deps, models, security, rate_limit, audit
from . import auth
from ..database import get_db


router = APIRouter(prefix="/users", tags=["users"])
logger = logging.getLogger(__name__)


AVATAR_DIR = "static/avatars"
os.makedirs(AVATAR_DIR, exist_ok=True)

MAX_AVATAR_BYTES = 5 * 1024 * 1024
MAX_AVATAR_PIXELS = 25_000_000
# Formato de saída -> extensão gravada. GIF e outros são convertidos para PNG.
AVATAR_FORMATS = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}
ACCEPTED_INPUT_FORMATS = {"JPEG", "PNG", "WEBP", "GIF"}


def load_avatar_image(file: UploadFile) -> tuple[Image.Image, str]:
    """Lê o upload e confirma, pelo conteúdo, que é uma imagem de formato aceito.

    O content-type e a extensão vêm do cliente e não provam nada: um .html enviado
    como image/png seria servido como página no mesmo domínio do site.
    """
    data = file.file.read(MAX_AVATAR_BYTES + 1)
    if len(data) > MAX_AVATAR_BYTES:
        raise HTTPException(413, "A imagem deve ter no máximo 5 MB.")

    invalid = HTTPException(400, "Envie uma imagem JPG, PNG, WEBP ou GIF válida.")
    try:
        with Image.open(io.BytesIO(data)) as probe:
            probe_format = probe.format
            width, height = probe.size
            probe.verify()
        if probe_format not in ACCEPTED_INPUT_FORMATS:
            raise invalid
        if width * height > MAX_AVATAR_PIXELS:
            raise HTTPException(400, "A imagem tem dimensões grandes demais.")
        image = Image.open(io.BytesIO(data))
        image.load()
    except HTTPException:
        raise
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError):
        raise invalid

    out_format = probe_format if probe_format in AVATAR_FORMATS else "PNG"
    if out_format == "JPEG" and image.mode not in ("RGB", "L"):
        image = image.convert("RGB")
    elif out_format != "JPEG" and image.mode not in ("RGB", "RGBA", "L", "LA"):
        image = image.convert("RGBA")
    return image, out_format


@router.get("/me", response_model=schemas.UserResponse)
def read_users_me(current_user: models.User = Depends(deps.get_current_user)):
    return current_user


@router.post("/me/tours/{tour_id}", response_model=schemas.UserResponse)
def complete_tour(
    tour_id: schemas.TourId,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    completed = list(current_user.completed_tours or [])
    if tour_id not in completed:
        current_user.completed_tours = completed + [tour_id]
        db.commit()
        db.refresh(current_user)
    return current_user


@router.post("/me/avatar", response_model=schemas.UserResponse)
def upload_avatar(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    image, out_format = load_avatar_image(file)

    unique_filename = f"user_{current_user.id}_{uuid.uuid4()}{AVATAR_FORMATS[out_format]}"
    file_path = os.path.join(AVATAR_DIR, unique_filename)

    try:
        # Regravar a imagem descarta o arquivo original, com metadados e qualquer conteúdo anexado.
        image.save(file_path, format=out_format)
    except Exception:
        logger.exception("Falha ao salvar avatar do usuário %s", current_user.id)
        raise HTTPException(500, "Erro ao salvar a imagem.")

    if current_user.avatar_path and os.path.exists(current_user.avatar_path):
        try:
            os.remove(current_user.avatar_path)
        except OSError:
            pass

    current_user.avatar_path = file_path 
    db.commit()     
    db.refresh(current_user) 
    
    return current_user

@router.delete("/me/avatar", response_model=schemas.UserResponse)
def remove_avatar(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    updated_user = crud.delete_user_avatar(db, current_user.id)
    if not updated_user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado.")
    return updated_user

@router.delete("/me", status_code=204)
def delete_user_me(
    payload: schemas.AccountDelete,
    request: Request,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    account_key = f"login:{rate_limit.client_ip(request)}:{current_user.email.lower()}"
    rate_limit.raise_if_limited(
        rate_limit.login_failures_per_account, account_key,
        "Muitas tentativas com senha errada. Aguarde alguns minutos.",
    )
    if not security.verify_password(payload.password, current_user.hashed_password):
        rate_limit.login_failures_per_account.hit(account_key)
        audit.event("account_delete_failed", request, user_id=current_user.id)
        raise HTTPException(status_code=400, detail="Senha incorreta.")

    user_id, email = current_user.id, current_user.email
    try:
        crud.delete_user(db, current_user)
    except crud.AccountDeletionBlocked as exc:
        db.rollback()
        audit.event("account_delete_blocked", request, user_id=user_id)
        raise HTTPException(status_code=409, detail=str(exc))
    audit.event("account_deleted", request, user_id=user_id, email=email)
    return None

@router.put("/me", response_model=schemas.UserResponse)
def update_user_me(
    user_update: schemas.UserUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    if user_update.email and user_update.email != current_user.email:
        existing_user = crud.get_user_by_email(db, email=user_update.email)
        if existing_user:
            raise HTTPException(status_code=400, detail="Email já está em uso")
            
    updated_user = crud.update_user(db, current_user.id, user_update)
    return updated_user


@router.post("/", response_model=schemas.UserResponse)
def create_user(user: schemas.UserCreate, request: Request, db: Session = Depends(get_db)):
    # Mesmo fluxo de /auth/signup (código de orientador e limite por IP).
    return auth.register_user(user, request, db)