from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    mcp_base_url: str = "http://localhost:4000/mcp"
    redis_url: str = "redis://localhost:6379"
    agent_default_timezone: str = "Asia/Kolkata"
    agent_recursion_limit: int = 25
    model_provider: str = ""
    model_name: str = ""
    model_api_key: str = ""
    langfuse_enabled: bool = False
    langfuse_public_key: str = ""
    langfuse_secret_key: str = ""
    langfuse_host: str = "https://cloud.langfuse.com"
    checkpoint_ttl_seconds: int = 86400
    agent_http_host: str = "127.0.0.1"
    agent_http_port: int = 4100
    agent_internal_token: str = "change-agent-internal-token"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


@lru_cache
def settings() -> Settings:
    return Settings()
