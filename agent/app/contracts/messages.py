from datetime import datetime, timezone
from enum import StrEnum

from pydantic import BaseModel, Field, field_validator


class Channel(StrEnum):
    WHATSAPP = "whatsapp"
    TELEGRAM = "telegram"
    WEB = "web"


class InboundMessage(BaseModel):
    channel: Channel
    channel_user_id: str = Field(min_length=1, max_length=256)
    message_id: str = Field(min_length=1, max_length=256)
    text: str = Field(min_length=1, max_length=4000)
    phone_number: str | None = Field(default=None, max_length=32)
    received_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    website_access_token: str | None = Field(default=None, exclude=True)

    @field_validator("text")
    @classmethod
    def non_blank_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("text must not be blank")
        return value
