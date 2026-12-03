from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import Literal
from pydantic import ConfigDict, model_validator

KNOWN_PLACEHOLDER_SECRETS = {
    "change-this-in-production-use-a-strong-secret-key",
    "secret", "changeme", "change-me",
}
MIN_PRODUCTION_SECRET_LENGTH = 32

class Settings(BaseSettings):
    PROJECT_NAME: str
    API_V1_STR: str
    DATABASE_URL: str
    SECRET_KEY: str
    # Só HMAC: a mesma SECRET_KEY assina e confere. "none" e algoritmos assimétricos são recusados.
    ALGORITHM: Literal["HS256", "HS384", "HS512"] = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    WHATSAPP_SERVICE_URL: str = "http://localhost:8001"
    WHATSAPP_TIMEOUT_SECONDS: float = 3.0
    # Token compartilhado com services/whatsapp-notifier (NOTIFIER_TOKEN lá), enviado em X-Notifier-Token.
    WHATSAPP_SERVICE_TOKEN: str = ""
    WHATSAPP_API_URL: str = "http://localhost:8080"
    WHATSAPP_API_KEY: str = ""
    WHATSAPP_INSTANCE_ID: str = "pgo"
    WHATSAPP_PROVIDER: str = "evolution"
    PUBLIC_URL: str = "https://pgo.tearweb.com"
    # Código exigido para cadastro como orientador. Vazio: ninguém se cadastra como orientador.
    ADVISOR_SIGNUP_CODE: str = ""
    # "production" liga as checagens de segredo e desliga o Swagger por padrão.
    ENVIRONMENT: str = "development"
    # Vazio: segue o ambiente (ligado em development, desligado em production).
    ENABLE_API_DOCS: bool | None = None
    # Origens aceitas pelo CORS, separadas por vírgula. Em produção o site e a API
    # ficam no mesmo domínio e nenhuma origem extra é necessária.
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    model_config = ConfigDict(
        env_file=".env",
        extra ="ignore"
    )

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.strip().lower() == "production"

    @property
    def api_docs_enabled(self) -> bool:
        return (not self.is_production) if self.ENABLE_API_DOCS is None else self.ENABLE_API_DOCS

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @model_validator(mode="after")
    def _production_secrets(self):
        # Em produção, um segredo fraco permitiria forjar tokens de qualquer usuário.
        if self.is_production:
            key = self.SECRET_KEY.strip()
            if key.lower() in KNOWN_PLACEHOLDER_SECRETS or len(key) < MIN_PRODUCTION_SECRET_LENGTH:
                raise ValueError(
                    f"SECRET_KEY fraca para produção: use {MIN_PRODUCTION_SECRET_LENGTH}+ caracteres "
                    "aleatórios (openssl rand -hex 32)."
                )
        return self
    
@lru_cache
def get_settings() -> Settings:
    return Settings()

settings = get_settings()