"""Application configuration.

All secrets come from environment variables (or a local .env file).
No real secret key or database password is stored in source code.
"""

from __future__ import annotations

import secrets
from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[1]
APP_DIR = Path(__file__).resolve().parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "Intelligent Agricultural Land Suitability and Resource Assessment Platform"
    version: str = "1.0.0"
    environment: str = "development"

    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/agriculture"
    secret_key: str | None = None
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7

    cors_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:5174,http://127.0.0.1:5174"
    )

    weather_api_base: str = "https://api.open-meteo.com/v1/forecast"
    weather_timeout_seconds: float = 10.0
    weather_cache_minutes: int = 10

    model_path: Path = APP_DIR / "ml_model" / "crop_model.joblib"
    metadata_path: Path = APP_DIR / "ml_model" / "metadata.json"
    pdf_font_path: Path = APP_DIR / "assets" / "fonts" / "NotoSansTamil-Variable.ttf"
    browser_executable: str | None = None

    @field_validator("database_url")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        """Railway provides postgres:// URLs; SQLAlchemy needs postgresql+psycopg://."""
        if value.startswith("postgres://"):
            return "postgresql+psycopg://" + value[len("postgres://") :]
        if value.startswith("postgresql://"):
            return "postgresql+psycopg://" + value[len("postgresql://") :]
        return value

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @field_validator("secret_key")
    @classmethod
    def resolve_secret_key(cls, value: str | None, info) -> str:
        if value:
            return value
        environment = str(info.data.get("environment", "development")).lower()
        if environment == "production":
            raise ValueError(
                "SECRET_KEY must be set in production. Add it to your Railway environment variables."
            )
        # Generate once per Settings instance, so tokens signed by this process
        # remain valid across requests during local development.
        return secrets.token_urlsafe(48)

    @property
    def effective_secret_key(self) -> str:
        return self.secret_key or ""


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
