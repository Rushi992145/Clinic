from __future__ import annotations

import hashlib
import uuid
from typing import Any

from langgraph.types import Command
from langgraph.checkpoint.memory import MemorySaver

from ..config import Settings
from ..contracts import AgentResponse, AgentState, InboundMessage, Action
from ..mcp_client import MCPToolClient
from ..observability import tracing_callbacks
from ..persistence import create_checkpointer
from .graph import build_graph, user_input
from .model import create_model


class BookingAgentService:
    def __init__(self, settings: Settings, model: Any | None = None, checkpointer: Any | None = None) -> None:
        self.settings = settings
        self.model = model or create_model(settings.model_provider, settings.model_name, settings.model_api_key)
        self.checkpointer = checkpointer or create_checkpointer(settings.redis_url, settings.checkpoint_ttl_seconds)
        self.fallback_checkpointer = MemorySaver()

    @staticmethod
    def thread_id(message: InboundMessage) -> str:
        raw = f"{message.channel.value}:{message.channel_user_id}"
        return hashlib.sha256(raw.encode()).hexdigest()

    async def invoke(self, message: InboundMessage) -> AgentResponse:
        return await self._run(message, resume=None)

    async def resume(self, thread_id: str, message: str, website_access_token: str | None = None) -> AgentResponse:
        correlation_id = str(uuid.uuid4())
        async with MCPToolClient(self.settings.mcp_base_url, website_access_token) as mcp:
            graph = await build_graph(mcp, self.model, self.checkpointer, self.fallback_checkpointer)
            config = {
                "configurable": {"thread_id": thread_id},
                "recursion_limit": self.settings.agent_recursion_limit,
                "callbacks": self._callbacks(),
            }
            # A resume can arrive after an agent restart when development is
            # using MemorySaver. In that case the interrupted state no longer
            # exists; return a safe restart response instead of allowing the
            # graph to fail with a missing channel key.
            snapshot = await graph.aget_state(config)
            values = getattr(snapshot, "values", None) or {}
            if not values.get("channel") or not values.get("channel_user_id"):
                return AgentResponse(
                    text="This booking session has expired. Please start the appointment request again.",
                    state=AgentState.FAILED,
                    thread_id=thread_id,
                    correlation_id=correlation_id,
                )
            result = await graph.ainvoke(
                Command(resume=message),
                config=config,
            )
            return self._response(result, thread_id, correlation_id)

    async def _run(self, message: InboundMessage, resume: str | None) -> AgentResponse:
        thread_id = self.thread_id(message)
        correlation_id = str(uuid.uuid4())
        async with MCPToolClient(self.settings.mcp_base_url, message.website_access_token) as mcp:
            graph = await build_graph(mcp, self.model, self.checkpointer, self.fallback_checkpointer)
            initial = {
                "thread_id": thread_id,
                "channel": message.channel.value,
                "channel_user_id": message.channel_user_id,
                "phone_number": message.phone_number,
                "message_id": message.message_id,
                "correlation_id": correlation_id,
                "messages": [],
            }
            result = await graph.ainvoke(
                user_input(initial, message.text),
                config={"configurable": {"thread_id": thread_id}, "recursion_limit": self.settings.agent_recursion_limit, "callbacks": self._callbacks()},
            )
            return self._response(result, thread_id, correlation_id)

    def _callbacks(self) -> list[Any]:
        return tracing_callbacks(self.settings.langfuse_enabled, self.settings.langfuse_public_key, self.settings.langfuse_secret_key, self.settings.langfuse_host)

    @staticmethod
    def _response(result: dict[str, Any], thread_id: str, correlation_id: str) -> AgentResponse:
        interrupts = result.get("__interrupt__") or []
        state = result.get("response_state")
        pending = result.get("pending_summary")
        if interrupts or pending:
            if pending:
                lines = [
                    "Please review your appointment details:",
                    f"Date: {pending.get('date', 'selected date')}",
                    f"Time: {pending.get('time', 'selected time')}",
                ]
                if pending.get("doctor"):
                    specialty = f" ({pending['specialty']})" if pending.get("specialty") else ""
                    lines.append(f"Doctor: {pending['doctor']}{specialty}")
                if pending.get("clinic"):
                    address = f", {pending['clinic_address']}" if pending.get("clinic_address") else ""
                    lines.append(f"Clinic: {pending['clinic']}{address}")
                lines.extend([
                    f"Reason: {pending.get('reason', 'General consultation')}",
                    "",
                    "Reply yes or confirm to book this appointment.",
                ])
                text = "\n".join(lines)
            else:
                text = result.get("response_text") or "Please review the appointment details and explicitly confirm."
            return AgentResponse(text=text, state=AgentState.NEEDS_CONFIRMATION, thread_id=thread_id, correlation_id=correlation_id, actions=[Action(id="confirm_booking", label="Confirm appointment", value="confirm")])
        if state == "completed":
            return AgentResponse(text=result.get("response_text") or "Your appointment was booked successfully.", state=AgentState.COMPLETED, thread_id=thread_id, correlation_id=correlation_id)
        if state == "failed":
            return AgentResponse(text="I could not complete that booking request. Please try again.", state=AgentState.FAILED, thread_id=thread_id, correlation_id=correlation_id)
        return AgentResponse(text=result.get("response_text") or "What would you like help with?", state=AgentState.NEEDS_INPUT, thread_id=thread_id, correlation_id=correlation_id)
