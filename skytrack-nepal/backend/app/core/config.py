from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List


class Settings(BaseSettings):
    PROJECT_NAME: str = "SKYTRACK NEPAL"
    ENVIRONMENT: str = "development"
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # Local development defaults to a file-backed SQLite database so the API runs
    # with no external services. Point DATABASE_URL at PostgreSQL for production:
    #   postgresql+asyncpg://<user>:<password>@localhost:5432/skytrack_nepal
    DATABASE_URL: str = "sqlite+aiosqlite:///./skytrack_dev.db"
    # Emit raw SQL in the console; off by default to keep development logs readable.
    SQL_ECHO: bool = False
    REDIS_URL: str = "redis://localhost:6379/0"
    ALLOWED_ORIGINS: List[str] = ["http://localhost:5173", "http://localhost:3000"]

    API_V1_STR: str = "/api/v1"

    # Buddha Air API (when available)
    BUDDHA_AIR_API_URL: str = ""
    BUDDHA_AIR_API_KEY: str = ""

    # Flight tracking data source
    FLIGHT_TRACKING_API_URL: str = ""
    FLIGHT_TRACKING_API_KEY: str = ""

    # Email notifications
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    EMAILS_FROM_EMAIL: str = "noreply@skytracknepal.com"
    EMAILS_FROM_NAME: str = "SKYTRACK NEPAL"

    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True)


settings = Settings()