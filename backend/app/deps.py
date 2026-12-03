from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
import jwt
from sqlalchemy.orm import Session
from . import crud, database, models, schemas
from .config import settings


oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

def get_current_user(
        db: Session = Depends(database.get_db),
        token: str = Depends(oauth2_scheme)
):
    credentials_exception = HTTPException(
        
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Não foi possível validar as credenciais.",
            headers={"WWW-Authenticate": "Bearer"},
    )    
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM],
            options={"require": ["exp", "sub"]},
        )
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except jwt.PyJWTError:
        raise credentials_exception
        
    user = crud.get_user_by_email(db, email=email)
    if user is None:
        raise credentials_exception
    # Tokens anteriores à última troca de senha deixam de valer.
    if payload.get("ver", 0) != (user.token_version or 0):
        raise credentials_exception
    return user