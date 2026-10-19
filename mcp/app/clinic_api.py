from typing import Any

import httpx


class ClinicApiError(RuntimeError):
    def __init__(self, status: int, message: str, body: Any = None) -> None:
        super().__init__(message)
        self.status = status
        self.body = body


class ClinicApi:
    def __init__(self, base_url: str, client: httpx.AsyncClient | None = None) -> None:
        self.base_url = base_url.rstrip("/")
        self.client = client or httpx.AsyncClient(timeout=20)

    async def close(self) -> None:
        await self.client.aclose()

    async def _request(self, method: str, path: str, *, token: str | None = None, **kwargs: Any) -> Any:
        headers = kwargs.pop("headers", {})
        if token:
            headers["Authorization"] = f"Bearer {token}"
        response = await self.client.request(method, f"{self.base_url}{path}", headers=headers, **kwargs)
        body = response.json() if response.content else None
        if response.is_error:
            message = body.get("message", "Clinic API request failed") if isinstance(body, dict) else "Clinic API request failed"
            raise ClinicApiError(response.status_code, str(message), body)
        return body.get("data") if isinstance(body, dict) and "data" in body else body

    async def send_otp(self, mobile_number: str) -> Any:
        return await self._request("POST", "/auth/send-otp", json={"mobileNumber": mobile_number})

    async def verify_otp(self, mobile_number: str, otp: str, full_name: str | None = None) -> Any:
        body: dict[str, Any] = {"mobileNumber": mobile_number, "otp": otp}
        if full_name:
            body["fullName"] = full_name
        return await self._request("POST", "/auth/verify-otp", json=body)

    async def patient_profile(self, token: str) -> Any:
        return await self._request("GET", "/patients/me", token=token)

    async def clinics(self) -> Any:
        return await self._request("GET", "/clinics")

    async def doctors(self, **params: Any) -> Any:
        return await self._request("GET", "/doctors", params={k: v for k, v in params.items() if v is not None})

    async def specializations(self) -> Any:
        return await self._request("GET", "/specializations")

    async def doctor_schedule(self, doctor_id: str) -> Any:
        return await self._request("GET", f"/doctors/{doctor_id}/schedule")

    async def doctor(self, doctor_id: str) -> Any:
        return await self._request("GET", f"/doctors/{doctor_id}")

    async def available_slots(self, doctor_id: str, clinic_id: str, date: str, token: str | None = None) -> Any:
        return await self._request("GET", "/appointments/available-slots", token=token, params={"doctorId": doctor_id, "clinicId": clinic_id, "date": date})

    async def my_appointments(self, token: str, **params: Any) -> Any:
        return await self._request("GET", "/patients/me/appointments", token=token, params={k: v for k, v in params.items() if v is not None})

    async def create_appointment(self, token: str, body: dict[str, Any]) -> Any:
        return await self._request("POST", "/appointments", token=token, json=body)

    async def cancel_appointment(self, token: str, appointment_id: str, reason: str) -> Any:
        return await self._request("POST", f"/appointments/{appointment_id}/cancel", token=token, json={"reason": reason})
