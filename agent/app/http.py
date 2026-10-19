from __future__ import annotations

import logging
from typing import Any

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

from .agent.service import BookingAgentService
from .config import settings
from .contracts import AgentResponse, InboundMessage

logger = logging.getLogger(__name__)


class AuthContext(BaseModel):
    type: str = "none"
    access_token: str | None = None


class AgentMessageRequest(BaseModel):
    channel: str
    channel_user_id: str = Field(min_length=1, max_length=256)
    message_id: str = Field(min_length=1, max_length=256)
    text: str = Field(min_length=1, max_length=4000)
    phone_number: str | None = None
    auth_context: AuthContext | None = None


class AgentResumeRequest(BaseModel):
    thread_id: str = Field(min_length=1, max_length=256)
    text: str = Field(min_length=1, max_length=4000)
    auth_context: AuthContext | None = None


def create_app(agent: BookingAgentService | None = None) -> FastAPI:
    config = settings()
    service = agent or BookingAgentService(config)
    app = FastAPI(title="Clinic Booking Agent", docs_url=None, redoc_url=None)

    def authorize(token: str | None) -> None:
        if not config.agent_internal_token or token != config.agent_internal_token:
            raise HTTPException(status_code=401, detail="Invalid agent service credentials")

    def website_token(context: AuthContext | None) -> str | None:
        if context and context.type == "website_authenticated":
            if not context.access_token:
                raise HTTPException(status_code=400, detail="Website authentication token is required")
            return context.access_token
        return None

    @app.get("/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.post("/internal/agent/messages", response_model=AgentResponse)
    async def message(request: AgentMessageRequest, x_agent_internal_token: str | None = Header(default=None)) -> AgentResponse:
        authorize(x_agent_internal_token)
        try:
            inbound = InboundMessage(
                channel=request.channel,
                channel_user_id=request.channel_user_id,
                message_id=request.message_id,
                text=request.text,
                phone_number=request.phone_number,
                website_access_token=website_token(request.auth_context),
            )
            return await service.invoke(inbound)
        except HTTPException:
            raise
        except Exception as exc:
            logger.exception("Agent message execution failed")
            raise HTTPException(status_code=502, detail="Agent execution failed") from exc

    @app.post("/internal/agent/resume", response_model=AgentResponse)
    async def resume(request: AgentResumeRequest, x_agent_internal_token: str | None = Header(default=None)) -> AgentResponse:
        authorize(x_agent_internal_token)
        try:
            return await service.resume(request.thread_id, request.text, website_token(request.auth_context))
        except HTTPException:
            raise
        except Exception as exc:
            logger.exception("Agent resume execution failed")
            raise HTTPException(status_code=502, detail="Agent execution failed") from exc

    return app
