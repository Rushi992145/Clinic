from datetime import UTC, datetime
from uuid import uuid4

from ...clinic_api import ClinicApi, ClinicApiError
from ...common import BookingDraft, Channel, Session, session_key
from ...session_store import SessionStore


class PatientBookingService:
    def __init__(self, api: ClinicApi, store: SessionStore) -> None:
        self.api = api
        self.store = store

    def require_patient(self, session: Session) -> tuple[str, str]:
        if not session.patient_id or not session.access_token:
            raise ValueError("Patient verification is required before this action")
        return session.patient_id, session.access_token

    async def get_session(self, channel: Channel, channel_user_id: str) -> Session:
        return await self.store.get(session_key(channel, channel_user_id)) or Session(
            channel=channel,
            channel_user_id=channel_user_id,
            updated_at=datetime.now(UTC),
        )

    async def save_session(self, session: Session) -> None:
        await self.store.set(session_key(session.channel, session.channel_user_id), session)

    async def authenticate_access_token(self, session: Session, access_token: str) -> Session:
        """Bind a trusted website JWT to the channel session after Clinic validates it."""
        result = await self.api.patient_profile(access_token)
        user = result.get("user", {}) if isinstance(result, dict) else {}
        patient_id = user.get("id") or user.get("_id")
        if not patient_id:
            raise ValueError("Clinic API did not return an authenticated patient")
        updated = session.model_copy(update={
            "patient_id": str(patient_id),
            "patient_name": user.get("fullName"),
            "patient_mobile": user.get("mobileNumber"),
            "access_token": access_token,
            "updated_at": datetime.now(UTC),
        })
        await self.save_session(updated)
        return updated

    async def request_otp(self, mobile_number: str) -> dict:
        return await self.api.send_otp(mobile_number)

    async def verify_otp(self, session: Session, mobile_number: str, otp: str, full_name: str | None = None) -> Session:
        result = await self.api.verify_otp(mobile_number, otp, full_name)
        user = result.get("user", {})
        patient_id = user.get("id") or user.get("_id")
        if not patient_id:
            raise ValueError("Clinic API did not return a patient ID")
        return session.model_copy(update={"patient_id": str(patient_id), "patient_name": user.get("fullName"), "patient_mobile": user.get("mobileNumber", mobile_number), "access_token": result["accessToken"], "refresh_token": result["refreshToken"], "updated_at": datetime.now(UTC)})

    async def prepare(self, session: Session, *, doctor_id: str, clinic_id: str, date: str, start_time: str, end_time: str, reason: str | None = None) -> Session:
        patient_id, token = self.require_patient(session)
        result = await self.api.available_slots(doctor_id, clinic_id, date, token=token)
        slots = result.get("slots", []) if isinstance(result, dict) else []
        if not any(s.get("startTime") == start_time and s.get("endTime") == end_time for s in slots):
            raise ValueError("That appointment slot is no longer available")
        draft = BookingDraft(confirmation_id=str(uuid4()), patient_id=patient_id, doctor_id=doctor_id, clinic_id=clinic_id, date=date, start_time=start_time, end_time=end_time, reason=reason, created_at=datetime.now(UTC))
        return session.model_copy(update={"pending_booking": draft, "updated_at": datetime.now(UTC)})

    async def confirm(self, session: Session, confirmation_id: str) -> tuple[Session, dict]:
        patient_id, token = self.require_patient(session)
        draft = session.pending_booking
        if not draft or draft.confirmation_id != confirmation_id:
            raise ValueError("No matching booking confirmation is pending")
        if not await self.store.claim(session_key(session.channel, session.channel_user_id) + ":" + confirmation_id, confirmation_id, 86400):
            raise ValueError("This booking confirmation has already been processed")
        result = await self.api.available_slots(draft.doctor_id, draft.clinic_id, draft.date, token=token)
        slots = result.get("slots", []) if isinstance(result, dict) else []
        if not any(s.get("startTime") == draft.start_time and s.get("endTime") == draft.end_time for s in slots):
            raise ValueError("That slot was just taken. Please choose another available slot")
        try:
            appointment = await self.api.create_appointment(token, {"patientId": patient_id, "doctorId": draft.doctor_id, "clinicId": draft.clinic_id, "date": draft.date, "startTime": draft.start_time, "endTime": draft.end_time, "reason": draft.reason})
        except ClinicApiError as error:
            if error.status == 409:
                raise ValueError("That slot was just booked by someone else. Please choose another slot") from error
            raise
        return session.model_copy(update={"pending_booking": None, "updated_at": datetime.now(UTC)}), appointment

    async def appointments(self, session: Session, **params):
        _, token = self.require_patient(session)
        return await self.api.my_appointments(token, **params)

    async def cancel(self, session: Session, appointment_id: str, reason: str = "Cancelled by patient"):
        _, token = self.require_patient(session)
        return await self.api.cancel_appointment(token, appointment_id, reason)
