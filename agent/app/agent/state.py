from __future__ import annotations

from typing import Any, Annotated, TypedDict

from langchain_core.messages import AnyMessage
from langgraph.graph.message import add_messages


class AgentState(TypedDict, total=False):
    thread_id: str
    channel: str
    channel_user_id: str
    phone_number: str | None
    message_id: str
    correlation_id: str
    messages: Annotated[list[AnyMessage], add_messages]
    pending_confirmation_id: str | None
    pending_summary: dict[str, Any] | None
    response_text: str
    response_state: str
    failure_category: str | None
