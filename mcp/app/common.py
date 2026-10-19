from datetime import datetime
from enum import StrEnum

from pydantic import BaseModel


class Channel(StrEnum):
    WHATSAPP = "whatsapp"
    TELEGRAM = "telegram"
    WEB = "web"


class BookingDraft(BaseModel):
    confirmation_id: str
    patient_id: str
    doctor_id: str
    clinic_id: str
    date: str
    start_time: str
    end_time: str
    reason: str | None = None
    created_at: datetime


class Session(BaseModel):
    channel: Channel
    channel_user_id: str
    patient_id: str | None = None
    patient_name: str | None = None
    patient_mobile: str | None = None
    access_token: str | None = None
    refresh_token: str | None = None
    pending_booking: BookingDraft | None = None
    updated_at: datetime


def session_key(channel: str | Channel, channel_user_id: str) -> str:
    return f"agent:session:{channel}:{channel_user_id}"
