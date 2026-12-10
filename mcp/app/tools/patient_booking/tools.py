import re
from typing import Any

from mcp.server.mcpserver import MCPServer
from mcp.server.mcpserver.context import Context

from ...clinic_api import ClinicApi, ClinicApiError
from ...common import Channel
from .service import PatientBookingService


def _website_access_token(ctx: Context) -> str | None:
    metadata = ctx.request_context.meta or {}
    auth = metadata.get("_clinic_auth") if isinstance(metadata, dict) else None
    if isinstance(auth, dict):
        token = auth.get("access_token")
        return token if isinstance(token, str) and token else None
    return None


async def _patient_session(booking: PatientBookingService, channel: Channel, channel_user_id: str, ctx: Context):
    session = await booking.get_session(channel, channel_user_id)
    if channel == Channel.WEB:
        token = _website_access_token(ctx)
        if token:
            session = await booking.authenticate_access_token(session, token)
    return session


def register(mcp: MCPServer, api: ClinicApi, booking: PatientBookingService) -> None:
    @mcp.tool()
    async def request_patient_otp(channel: Channel, channel_user_id: str, phone_number: str) -> dict[str, Any]:
        """Start patient authentication for the current conversation.

        Call this before any patient-specific tool when the conversation has not
        been verified. The phone number must be supplied by the patient. For
        Telegram, use the phone number explicitly shared by the Telegram user;
        do not infer it from a username or chat ID. For WhatsApp, use the
        verified sender phone number.

        This tool only sends the code. It does not authenticate the patient,
        return the OTP, or create an appointment. After this succeeds, ask the
        patient for the six-digit code and call verify_patient_otp.

        Args:
            channel: The source channel: whatsapp, telegram, or web.
            channel_user_id: Opaque, stable user ID from the channel adapter.
            phone_number: Patient phone number in the format accepted by Clinic.

        Returns:
            A state of otp_sent. Never expose an OTP from tool output.
        """
        try:
            await booking.request_otp(phone_number)
        except ClinicApiError as exc:
            # Return a safe, actionable tool result instead of allowing the
            # MCP SDK to replace the Clinic API message with a generic
            # "Error executing tool" response. Do not include response
            # bodies because they may contain internal backend details.
            state = "rate_limited" if exc.status == 429 else "otp_failed"
            return {
                "state": state,
                "message": str(exc),
            }
        return {"state": "otp_sent", "message": "OTP sent. Ask the patient for the six-digit code."}

    @mcp.tool()
    async def verify_patient_otp(channel: Channel, channel_user_id: str, phone_number: str, otp: str, full_name: str | None = None) -> dict[str, Any]:
        """Verify the patient OTP and create a patient-scoped session.

        Call only after request_patient_otp has succeeded and the patient has
        supplied the code. A successful call stores the Clinic access and
        refresh tokens in the configured session store and associates them with
        this channel user. The model receives only a safe verification result;
        tokens are never returned.

        For a first-time patient, pass the patient's requested full name. Do
        not guess the name and do not reuse another conversation's OTP.

        Args:
            channel: The source channel used for the conversation.
            channel_user_id: The same stable channel user ID used for the OTP request.
            phone_number: The same phone number to which the OTP was sent.
            otp: Exactly six digits supplied by the patient.
            full_name: Optional name used only for first-time patient creation.

        Returns:
            Verification state and a safe display name, without credentials.
        """
        if not otp.isdigit() or len(otp) != 6:
            raise ValueError("OTP must be exactly six digits")
        session = await booking.get_session(channel, channel_user_id)
        session = await booking.verify_otp(session, phone_number, otp, full_name)
        await booking.save_session(session)
        return {"state": "verified", "patient_name": session.patient_name, "message": "Patient identity verified."}

    @mcp.tool()
    async def get_my_patient_profile(channel: Channel, channel_user_id: str, ctx: Context) -> Any:
        """Read the authenticated patient's own basic profile.

        Use this only when the patient asks about their profile or when the
        conversation needs to confirm the verified identity. It requires a
        previously verified session and is automatically scoped to that
        session's patient. Never ask the model to provide a patient ID.

        Args:
            channel: The source channel used for the conversation.
            channel_user_id: The stable ID whose patient session should be read.

        Returns:
            The patient profile returned by Clinic, scoped to the verified user.
        """
        session = await _patient_session(booking, channel, channel_user_id, ctx)
        _, token = booking.require_patient(session)
        return await api.patient_profile(token)

    @mcp.tool()
    async def list_clinics() -> Any:
        """List clinics that can be selected for an appointment.

        This is a public discovery tool and does not require patient
        verification. Call it when the patient has not specified a clinic or
        when multiple clinics are available. Do not invent clinic IDs; use an
        ID returned by this tool in find_available_slots and prepare_appointment.

        Returns:
            Clinic records from the Clinic API.
        """
        return await api.clinics()

    @mcp.tool()
    async def search_doctors(search: str | None = None, specialization: str | None = None, is_available: bool = True, page: int = 1, limit: int = 20) -> Any:
        """Find doctors for patient appointment discovery.

        Use this when the patient names a doctor, specialty, or wants to browse
        available doctors. Present returned names and specialties to the
        patient, then use the returned doctor ID for schedule and slot lookup.
        This tool does not book an appointment and does not require patient
        verification.

        Args:
            search: Optional doctor-name or free-text search.
            specialization: Optional specialization name (for example
                "cardiology") or specialization ID. Names are resolved by
                the MCP server before calling Clinic.
            is_available: Return available doctors by default.
            page: One-based result page.
            limit: Number of results, from 1 through 100.

        Returns:
            Doctor results and the Clinic API pagination metadata.
        """
        if not 1 <= limit <= 100:
            raise ValueError("limit must be between 1 and 100")
        if specialization and not re.fullmatch(r"[0-9a-fA-F]{24}", specialization):
            specialization_records = await api.specializations()
            records = specialization_records.get("data", []) if isinstance(specialization_records, dict) else specialization_records or []
            wanted = specialization.strip().casefold()
            match = next(
                (
                    item for item in records
                    if isinstance(item, dict)
                    and wanted in {
                        str(item.get("name", "")).casefold(),
                        str(item.get("code", "")).casefold(),
                    }
                ),
                None,
            )
            if not match:
                return {"data": [], "message": f"No specialization matching '{specialization}' was found."}
            specialization = str(match.get("_id") or match.get("id"))
        return await api.doctors(search=search, specialization=specialization, isAvailable=is_available, page=page, limit=limit)

    @mcp.tool()
    async def get_doctor_schedule(doctor_id: str) -> Any:
        """Read a doctor's recurring weekly working schedule.

        Use this for explaining working days or hours. It is informational only;
        use find_available_slots to determine actual bookable times because
        breaks, holidays, past times, and existing appointments are applied
        there.

        Args:
            doctor_id: Doctor ID returned by search_doctors.

        Returns:
            The doctor's weekly schedule and slot-duration configuration.
        """
        return await api.doctor_schedule(doctor_id)

    @mcp.tool()
    async def find_available_slots(doctor_id: str, clinic_id: str, date: str, channel: Channel, channel_user_id: str, ctx: Context = None) -> Any:
        """Find currently bookable appointment slots.

        Call this after the patient has selected a doctor, clinic, and date.
        The date must be yyyy-mm-dd. Use only returned start and end times in
        prepare_appointment. The Clinic API applies working hours, breaks,
        holidays, past-time filtering, and already-booked appointments.

        This tool is read-only and does not reserve a slot. It uses the
        authenticated patient session because the Clinic endpoint is
        patient-protected. Availability must be checked again by
        prepare_appointment and confirm_appointment.

        Args:
            doctor_id: Doctor ID returned by search_doctors.
            clinic_id: Clinic ID returned by list_clinics.
            date: Appointment date in yyyy-mm-dd format.
            channel: The source channel used for the conversation.
            channel_user_id: The stable authenticated conversation ID.

        Returns:
            The date and the currently available start/end slot pairs.
        """
        if ctx is None:
            raise ValueError("MCP request context is required")
        session = await _patient_session(booking, channel, channel_user_id, ctx)
        try:
            _, token = booking.require_patient(session)
        except ValueError:
            return {
                "state": "authentication_required",
                "message": "Patient verification is required before checking appointment slots.",
            }
        return await api.available_slots(doctor_id, clinic_id, date, token=token)

    @mcp.tool()
    async def list_my_appointments(channel: Channel, channel_user_id: str, upcoming: bool = True, status: str | None = None, ctx: Context = None) -> Any:
        """List appointments owned by the verified patient.

        This tool requires OTP verification. It never accepts a patient ID;
        ownership is derived from the patient session associated with the
        channel user. Use upcoming=true for the normal "my appointments"
        request. Use upcoming=false when the patient asks for history.

        Args:
            channel: The source channel used for the conversation.
            channel_user_id: The stable ID whose patient session should be read.
            upcoming: Restrict results to active appointments from today onward.
            status: Optional Clinic appointment status filter.

        Returns:
            The patient's appointments and pagination metadata.
        """
        if ctx is None:
            raise ValueError("MCP request context is required")
        session = await _patient_session(booking, channel, channel_user_id, ctx)
        return await booking.appointments(session, upcoming=upcoming, status=status)

    @mcp.tool()
    async def prepare_appointment(channel: Channel, channel_user_id: str, doctor_id: str, clinic_id: str, date: str, start_time: str, end_time: str, reason: str | None = None, ctx: Context = None) -> dict[str, Any]:
        """Prepare a booking and return a confirmation summary.

        This is the first write step but it does not create an appointment. It
        requires a verified patient session and validates that the requested
        slot is currently available. Save the returned confirmation_id and show
        the summary to the patient. Do not call confirm_appointment until the
        patient explicitly says yes, confirms, or otherwise clearly approves.

        Args:
            channel: The source channel used for the conversation.
            channel_user_id: The verified patient conversation ID.
            doctor_id: Doctor ID returned by search_doctors.
            clinic_id: Clinic ID returned by list_clinics.
            date: Appointment date in yyyy-mm-dd format.
            start_time: Slot start time returned by find_available_slots.
            end_time: Slot end time returned by find_available_slots.
            reason: Optional patient-provided reason, maximum 500 characters.

        Returns:
            needs_confirmation state, confirmation_id, and a human-readable
            date/time/reason summary. No appointment is created yet.
        """
        if ctx is None:
            raise ValueError("MCP request context is required")
        session = await _patient_session(booking, channel, channel_user_id, ctx)
        session = await booking.prepare(session, doctor_id=doctor_id, clinic_id=clinic_id, date=date, start_time=start_time, end_time=end_time, reason=reason)
        await booking.save_session(session)
        draft = session.pending_booking
        assert draft is not None
        summary: dict[str, Any] = {
            "date": draft.date,
            "time": f"{draft.start_time}-{draft.end_time}",
            "reason": draft.reason or "General consultation",
        }
        try:
            doctor = await api.doctor(doctor_id)
            doctor_record = doctor.get("data", doctor) if isinstance(doctor, dict) else doctor
            user = doctor_record.get("userId", {}) if isinstance(doctor_record, dict) else {}
            summary["doctor"] = user.get("fullName") or doctor_record.get("fullName")
            specializations = doctor_record.get("specializationIds", []) if isinstance(doctor_record, dict) else []
            summary["specialty"] = ", ".join(
                str(item.get("name")) for item in specializations if isinstance(item, dict) and item.get("name")
            ) or None
            clinic = doctor_record.get("clinicId") if isinstance(doctor_record, dict) else None
            if isinstance(clinic, dict):
                summary["clinic"] = clinic.get("name")
                summary["clinic_address"] = clinic.get("address")
            elif clinic:
                clinics = await api.clinics()
                clinic_records = clinics.get("data", []) if isinstance(clinics, dict) else clinics or []
                match = next((item for item in clinic_records if str(item.get("_id")) == str(clinic)), None)
                if match:
                    summary["clinic"] = match.get("name")
                    summary["clinic_address"] = match.get("address")
        except Exception:
            # The booking is already validated; displayable names are best effort.
            pass
        return {"state": "needs_confirmation", "confirmation_id": draft.confirmation_id, "summary": summary, "message": "Ask the patient to explicitly confirm before calling confirm_appointment."}

    @mcp.tool()
    async def confirm_appointment(channel: Channel, channel_user_id: str, confirmation_id: str, ctx: Context = None) -> dict[str, Any]:
        """Create the pending appointment after explicit patient confirmation.

        Call only after prepare_appointment and a clear affirmative response
        from the patient. The confirmation ID must come from the latest
        prepare_appointment result for the same channel user. This tool
        re-checks availability immediately before creating the appointment and
        uses an idempotency claim to prevent duplicate bookings.

        Never call this speculatively, on behalf of an implied confirmation, or
        with a confirmation ID copied from another conversation.

        Args:
            channel: The source channel used for the conversation.
            channel_user_id: The verified patient conversation ID.
            confirmation_id: The UUID returned by prepare_appointment.

        Returns:
            completed state and the newly created appointment details.
        """
        if ctx is None:
            raise ValueError("MCP request context is required")
        session = await _patient_session(booking, channel, channel_user_id, ctx)
        session, appointment = await booking.confirm(session, confirmation_id)
        await booking.save_session(session)
        return {"state": "completed", "appointment": appointment, "message": "Appointment booked successfully."}

    @mcp.tool()
    async def cancel_appointment(channel: Channel, channel_user_id: str, appointment_id: str, reason: str = "Cancelled by patient", ctx: Context = None) -> Any:
        """Cancel an appointment owned by the verified patient.

        This requires OTP verification. The Clinic API enforces patient
        ownership and appointment status rules. Ask for confirmation before
        cancelling if the patient has not clearly requested cancellation.

        Rescheduling is intentionally not supported by this server. The
        current Clinic API does not authorize patient rescheduling.

        Args:
            channel: The source channel used for the conversation.
            channel_user_id: The verified patient conversation ID.
            appointment_id: Appointment ID from list_my_appointments.
            reason: Optional cancellation reason recorded by Clinic.

        Returns:
            The cancelled appointment returned by Clinic.
        """
        if ctx is None:
            raise ValueError("MCP request context is required")
        session = await _patient_session(booking, channel, channel_user_id, ctx)
        return await booking.cancel(session, appointment_id, reason)
