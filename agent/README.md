# Clinic Booking Agent

This repository contains the channel-neutral LangGraph agent for patient appointment booking. It does not expose Clinic REST endpoints and does not access the Clinic database. All patient and booking operations go through the existing MCP server at `/mcp`.

## Local setup

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
docker compose up -d redis
```

Start the MCP server separately, then configure `MCP_BASE_URL` and a model provider in `.env`.

Start the private agent API:

```powershell
python -m app.main
```

It listens on `http://127.0.0.1:4100` and accepts requests only with the
`X-Agent-Internal-Token` header. The NestJS server is the public gateway; the
browser should never call this endpoint directly.

The first production adapter can use Groq:

```env
MODEL_PROVIDER=groq
MODEL_NAME=openai/gpt-oss-20b
MODEL_API_KEY=<groq-api-key>
```

## Service contract

```python
from app.agent import BookingAgentService
from app.config import settings
from app.contracts import InboundMessage

agent = BookingAgentService(settings())
response = await agent.invoke(InboundMessage(
    channel="web",
    channel_user_id="web-user-123",
    message_id="message-1",
    text="I need an appointment with a cardiologist",
))
```

When the response state is `needs_confirmation`, retain its `thread_id` and call `resume(thread_id, "confirm")` only after the patient explicitly confirms. The same thread ID is derived from the stable channel and channel user ID for normal invocations.

## Tests

```powershell
pytest -q
```

WhatsApp, Telegram, and HTTP adapters are intentionally outside this repository's first runtime. They should translate inbound messages to `InboundMessage` and outbound responses from `AgentResponse`.

The website integration is provided by the Clinic NestJS server. It authenticates
the logged-in patient, calls this private service, and forwards the website JWT
through protected MCP metadata. The token is not stored in LangGraph state or
shown to the model.
