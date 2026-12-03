from pydantic_settings import BaseSettings
from functools import lru_cache
from pydantic import ConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str
    API_V1_STR: str
    DATABASE_URL: str
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    WHATSAPP_SERVICE_URL: str = "http://localhost:8001"
    WHATSAPP_TIMEOUT_SECONDS: float = 3.0
    WHATSAPP_API_URL: str = "http://localhost:8080"
    WHATSAPP_API_KEY: str = "pgo_evolution_secret_key_123"
    WHATSAPP_INSTANCE_ID: str = "pgo"
    WHATSAPP_PROVIDER: str = "evolution"
    PUBLIC_URL: str = "https://pgo.tearweb.com"
    # Código exigido para cadastro como orientador. Vazio: ninguém se cadastra como orientador.
    ADVISOR_SIGNUP_CODE: str = ""
    model_config = ConfigDict(
        env_file=".env",
        extra ="ignore"
    )
    
@lru_cache
def get_settings() -> Settings:
    return Settings()

settings = get_settings()