# Clinic Management System

Clinic is a multi-service healthcare appointment and clinic-management application. It combines a React web client, a NestJS backend, an MCP server for AI tools, and a LangGraph-based booking agent.

## Architecture

```text
Browser
   |
   v
client/  React + Vite
   |
   v
server/  NestJS REST/WebSocket API
   |                    \
   |                     \-- agent/  private AI booking service
   |                              |
   |                              v
   |                         mcp/  MCP tool server
   |                              |
   +------------------------------+
                                  v
                         Clinic REST API operations
```

The services have separate responsibilities:

| Directory | Responsibility | Default address |
| --- | --- | --- |
| `client/` | Patient, doctor, receptionist, and admin web UI | `http://localhost:5173` |
| `server/` | Main Clinic REST API, authentication, WebSockets, and database access | `http://localhost:3000` |
| `mcp/` | Secure AI-facing appointment tools | `http://localhost:4000/mcp` |
| `agent/` | LangGraph AI booking workflow and private agent API | `http://localhost:4100` |

The AI agent does not access MongoDB directly. It calls the MCP server, and the MCP server calls the existing Clinic API.

## Main features

- OTP and JWT authentication
- Role-based clinic management
- Doctor schedules and appointment availability
- Patient appointment booking and cancellation
- Consultations, prescriptions, and medical records
- Real-time updates through WebSockets
- Email, SMS, and WhatsApp integrations
- AI-assisted appointment booking
- MCP tools for patient authentication and booking workflows

## Prerequisites

- Node.js 18 or newer
- Python 3.12 or newer
- MongoDB, local or Atlas
- Redis
- An API key for the selected AI model provider
- Docker Desktop is recommended for Redis, but MongoDB may run locally or remotely

## Repository structure

```text
client/       React frontend
server/       NestJS backend and Clinic REST API
mcp/          MCP server and patient-booking tools
agent/        LangGraph agent and private agent HTTP API
```

Important MCP files:

```text
mcp/app/mcp_server.py                         MCP server entry point
mcp/app/tools/patient_booking/tools.py        MCP tool definitions
mcp/app/tools/patient_booking/service.py      Booking business rules
mcp/app/clinic_api.py                          Clinic API HTTP client
mcp/app/session_store.py                       Redis and memory sessions
mcp/app/security.py                            Token encryption
agent/app/mcp_client/client.py                MCP client used by the agent
```

## Local setup

Each Python service loads its `.env` relative to its working directory. Run Python commands from the service directory.

### 1. Start the Clinic backend

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Configure at least MongoDB and strong JWT secrets in `server/.env`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/clinic
JWT_ACCESS_SECRET=use-a-long-random-secret
JWT_REFRESH_SECRET=use-another-long-random-secret
```

Start the backend:

```powershell
npm run start:dev
```

The API is normally available at `http://localhost:3000/api/v1`.

### 2. Start Redis

From the MCP directory:

```powershell
cd mcp
docker compose up -d redis
```

### 3. Start the MCP server

```powershell
cd mcp
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Set a real encryption key in `mcp/.env` before using the service:

```env
CLINIC_API_BASE_URL=http://localhost:3000/api/v1
REDIS_URL=redis://127.0.0.1:6379/0
SESSION_ENCRYPTION_KEY=replace-with-a-long-random-secret
MCP_HTTP_HOST=127.0.0.1
MCP_HTTP_PORT=4000
```

Start the MCP server:

```powershell
python -m app.mcp_server --transport streamable-http
```

The MCP endpoint is:

```text
http://localhost:4000/mcp
```

The server also supports local stdio hosts:

```powershell
python -m app.mcp_server --transport stdio
```

### 4. Start the AI agent

```powershell
cd agent
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Configure the MCP endpoint and model provider in `agent/.env`:

```env
MCP_BASE_URL=http://localhost:4000/mcp
AGENT_HTTP_HOST=127.0.0.1
AGENT_HTTP_PORT=4100
AGENT_INTERNAL_TOKEN=use-a-long-random-internal-token
MODEL_PROVIDER=groq
MODEL_NAME=openai/gpt-oss-20b
MODEL_API_KEY=your-model-provider-key
```

Start the private agent API:

```powershell
python -m app.main
```

The agent listens on `http://127.0.0.1:4100`. Its internal routes require the `X-Agent-Internal-Token` header. The browser should call the public NestJS backend rather than calling this service directly.

### 5. Start the web client

```powershell
cd client
npm install
npm run dev
```

Open the address printed by Vite, normally `http://localhost:5173`.

## MCP booking flow

The MCP server exposes tools rather than a second booking REST API. A normal booking follows this sequence:

```text
request_patient_otp
        -> verify_patient_otp
        -> list_clinics / search_doctors
        -> find_available_slots
        -> prepare_appointment
        -> patient explicitly confirms
        -> confirm_appointment
```

`prepare_appointment` validates the selected slot and creates a pending confirmation. It does not create the appointment. `confirm_appointment` checks authentication, verifies the confirmation ID, rechecks availability, and then calls the Clinic API.

Patient-specific operations use the session associated with the channel and `channel_user_id`. The model must not select or provide a patient ID.

## MCP tools

- `request_patient_otp`
- `verify_patient_otp`
- `get_my_patient_profile`
- `list_clinics`
- `search_doctors`
- `get_doctor_schedule`
- `find_available_slots`
- `list_my_appointments`
- `prepare_appointment`
- `confirm_appointment`
- `cancel_appointment`

## Authentication and data protection

- Website conversations pass a verified website JWT through private MCP metadata.
- WhatsApp and Telegram conversations use OTP verification.
- Patient IDs are derived from authenticated sessions.
- Access and refresh tokens are encrypted before Redis persistence.
- Booking confirmation requires explicit patient approval.
- Keep all `.env` files and API keys out of version control.
- Use strong, unique secrets in every environment.
- Keep the MCP and agent services on private networks in production and place authenticated service-to-service access in front of them.

## Testing

### MCP tests

```powershell
cd mcp
.\.venv\Scripts\python.exe -m pytest -q
```

### Agent tests

```powershell
cd agent
.\.venv\Scripts\python.exe -m pytest -q
```

### Backend tests

```powershell
cd server
npm test
npm run test:e2e
```

### Frontend tests and build

```powershell
cd client
npm test
npm run build
```

## Service-specific documentation

- [MCP server README](mcp/README.md)
- [AI agent README](agent/README.md)
- [Backend comprehensive README](server/COMPREHENSIVE_README.md)
- [Frontend contributor instructions](client/AGENTS.md)

## Production checklist

Before production deployment:

- Replace every placeholder secret.
- Do not use the development encryption-key default.
- Require authentication for the MCP endpoint.
- Keep the agent API private and protect its internal token.
- Use TLS for service-to-service traffic.
- Use a shared Redis deployment rather than process-local memory for booking state.
- Add monitoring for Clinic API, Redis, MCP, and model-provider failures.
- Test duplicate confirmations, timeouts, expired tokens, and concurrent bookings.
- Review logging and retention for patient and healthcare information.

## License

This project is currently marked as private and unlicensed in the backend package configuration.
