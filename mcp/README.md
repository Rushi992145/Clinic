# Clinic Patient Booking MCP Server

This repository contains MCP tools only. It calls the existing Clinic REST API internally and exposes no second REST API for booking.

AI clients connect over Streamable HTTP at:

```text
POST http://localhost:4000/mcp
```

The same server supports stdio for local MCP hosts.

For authenticated website conversations, the agent passes the already-verified
website JWT through private MCP request metadata. The MCP server validates that
token against Clinic and binds it to the web channel session. OTP remains the
authentication path for WhatsApp and Telegram sessions.

## Structure

```text
app/
  tools/
    patient_booking/             patient booking MCP tools and workflow
      tools.py                   MCP tool definitions
      service.py                 booking workflow and confirmation rules
  common.py                      models and channel contracts
  config.py                      environment configuration
  clinic_api.py                  Clinic REST API client
  session_store.py               Redis and local memory sessions
  security.py                    encrypted token storage
  mcp_server.py                  MCP entry point
tests/
```

## Setup

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
docker compose up -d redis
```

Start the remote MCP server:

```powershell
python -m app.mcp_server --transport streamable-http
```

Start the local stdio server:

```powershell
python -m app.mcp_server --transport stdio
```

## Tool flow

`request_patient_otp` → `verify_patient_otp` → discover clinics/doctors → `find_available_slots` → `prepare_appointment` → explicit patient confirmation → `confirm_appointment`.

Patient JWTs are encrypted before Redis persistence. Patient-specific tools use the verified session and never accept a model-selected patient ID. Availability is checked during preparation and immediately before confirmation. Rescheduling is not exposed because the current Clinic API does not permit patient rescheduling.
