
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "PIXELMIND AI"
    APP_VERSION: str = "1.0.0"

    DATABASE_URL: str = "sqlite:///./pixelmind.db"

    MAX_UPLOAD_SIZE: int = 10 * 1024 * 1024
    MAX_IMAGE_PIXELS: int = 40_000_000

    ALLOWED_EXTENSIONS: list[str] = [
        ".jpg",
        ".jpeg",
        ".png",
        ".webp"
    ]

    ALLOWED_FORMATS: list[str] = [
        "JPEG",
        "PNG",
        "WEBP"
    ]

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore"
    )


settings = Settings()
