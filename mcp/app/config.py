from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    clinic_api_base_url: str = "http://localhost:3000/api/v1"
    redis_url: str = "redis://localhost:6379/0"
    session_encryption_key: str = Field(default="development-only-key-change-me-32", min_length=32)
    mcp_http_host: str = "127.0.0.1"
    mcp_http_port: int = 4000


@lru_cache
def settings() -> Settings:
    return Settings()
