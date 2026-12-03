import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    SERVICE_NAME: str = "pgo-whatsapp-notifier"
    SERVICE_PORT: int = 8001
    SERVICE_HOST: str = "127.0.0.1"
    # Token exigido em X-Notifier-Token nas rotas /notify e /metrics.
    # Vazio só é aceito com ALLOW_UNAUTHENTICATED=true (desenvolvimento local).
    NOTIFIER_TOKEN: str = ""
    ALLOW_UNAUTHENTICATED: bool = False
    WHATSAPP_PROVIDER: str = "mock"
    WHATSAPP_API_URL: str = ""
    WHATSAPP_API_KEY: str = ""
    WHATSAPP_INSTANCE_ID: str = "pgo"
    REQUEST_TIMEOUT_SECONDS: float = 8.0
    IDEMPOTENCY_TTL_HOURS: int = 24
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
