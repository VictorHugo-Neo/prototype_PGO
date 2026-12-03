import hmac
from passlib.context import CryptContext
from datetime import datetime, timedelta
from typing import Optional
from jose import jwt
from .config import settings

SECRET_KEY = settings.SECRET_KEY
ALGORITHM = settings.ALGORITHM
ACCESS_TOKEN_EXPIRE_MINUTES = settings.ACCESS_TOKEN_EXPIRE_MINUTES

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def is_valid_advisor_signup_code(code: Optional[str]) -> bool:
    """Confere o código de convite de orientador em tempo constante.

    Sem ADVISOR_SIGNUP_CODE configurado, o cadastro como orientador fica fechado.
    """
    expected = settings.ADVISOR_SIGNUP_CODE
    if not expected or not code:
        return False
    return hmac.compare_digest(code.encode(), expected.encode())


def issue_token_for(user) -> str:
    return create_access_token(
        data={"sub": user.email, "id": user.id, "type": user.type, "ver": user.token_version or 0},
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
    )
