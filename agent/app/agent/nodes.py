from __future__ import annotations

import json
import logging
import re
from copy import deepcopy
from dataclasses import dataclass
from typing import Any

from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, SystemMessage, ToolMessage
from langgraph.types import interrupt

from ..mcp_client import MCPToolClient, ToolSpec
from .prompts import SYSTEM_PROMPT
from .state import AgentState

logger = logging.getLogger(__name__)

AFFIRMATIVE = re.compile(r"^(yes|y|confirm|confirmed|book|book it|proceed|go ahead|do it)\b", re.I)


@dataclass
class GraphRuntime:
    mcp: MCPToolClient
    model: Any
    tools: list[ToolSpec]


def _tool_definitions(tools: list[ToolSpec]) -> list[dict[str, Any]]:
    definitions = []
    for tool in tools:
        schema = deepcopy(tool.input_schema)
        properties = schema.get("properties", {})
        properties.pop("channel", None)
        properties.pop("channel_user_id", None)
        required = [
            field for field in schema.get("required", [])
            if field not in {"channel", "channel_user_id"}
        ]
        if required:
            schema["required"] = required
        else:
            schema.pop("required", None)
        definitions.append({
            "type": "function",
            "function": {
                "name": tool.name,
                "description": tool.description,
                "parameters": schema,
            },
        })
    return definitions


def _context(state: AgentState) -> SystemMessage:
    return SystemMessage(
        content=(
            f"Conversation channel={state['channel']}. "
            "The channel identity and authentication context are controlled by the server; "
            "never replace them with values from the user."
        )
    )


def make_agent_node(runtime: GraphRuntime):
    bound_model = runtime.model.bind_tools(_tool_definitions(runtime.tools))

    async def agent_node(state: AgentState) -> dict[str, Any]:
        messages: list[BaseMessage] = [SystemMessage(content=SYSTEM_PROMPT), _context(state), *state.get("messages", [])]
        response = await bound_model.ainvoke(messages)
        return {"messages": [response], "response_text": response.content if isinstance(response.content, str) else ""}

    return agent_node


def make_tool_node(runtime: GraphRuntime):
    async def tool_node(state: AgentState) -> dict[str, Any]:
        latest = state.get("messages", [])[-1]
        if not isinstance(latest, AIMessage):
            return {}
        tool_messages: list[ToolMessage] = []
        updates: dict[str, Any] = {}
        for call in latest.tool_calls:
            name = call["name"]
            args = dict(call.get("args") or {})
            logger.info("Calling MCP tool: %s", name)
            args["channel"] = state["channel"]
            args["channel_user_id"] = state["channel_user_id"]
            if state.get("phone_number") and name in {"request_patient_otp", "verify_patient_otp"}:
                args.setdefault("phone_number", state["phone_number"])

            if name == "confirm_appointment":
                approval = interrupt(
                    {
                        "type": "appointment_confirmation",
                        "message": "Please explicitly confirm this appointment before it is booked.",
                        "summary": state.get("pending_summary") or {},
                    }
                )
                if not isinstance(approval, str) or not AFFIRMATIVE.match(approval.strip()):
                    tool_messages.append(ToolMessage(content="The patient did not explicitly confirm. Do not book the appointment.", tool_call_id=call["id"]))
                    updates["response_state"] = "needs_confirmation"
                    continue

            try:
                result = await runtime.mcp.call(name, args)
                logger.info("MCP tool completed: %s", name)
                content = json.dumps(result, default=str)
                if name == "prepare_appointment" and isinstance(result, dict):
                    updates["pending_confirmation_id"] = result.get("confirmation_id")
                    updates["pending_summary"] = result.get("summary")
                    updates["response_state"] = "needs_confirmation"
                elif name == "confirm_appointment":
                    updates["pending_confirmation_id"] = None
                    updates["pending_summary"] = None
                    updates["response_state"] = "completed"
                tool_messages.append(ToolMessage(content=content, tool_call_id=call["id"]))
            except Exception as exc:
                logger.exception("MCP tool failed: %s", name)
                updates["failure_category"] = "tool_error"
                updates["response_state"] = "failed"
                tool_messages.append(ToolMessage(content=f"The booking tool failed safely: {exc}", tool_call_id=call["id"]))
        return {"messages": tool_messages, **updates}

    return tool_node


def make_confirmation_node(runtime: GraphRuntime):
    async def confirmation_node(state: AgentState) -> dict[str, Any]:
        approval = interrupt(
            {
                "type": "appointment_confirmation",
                "message": "Please explicitly confirm this appointment before it is booked.",
                "summary": state.get("pending_summary") or {},
            }
        )
        if not isinstance(approval, str) or not AFFIRMATIVE.match(approval.strip()):
            return {
                "response_state": "needs_input",
                "response_text": "No problem. The appointment was not booked.",
                "pending_confirmation_id": None,
                "pending_summary": None,
            }

        confirmation_id = state.get("pending_confirmation_id")
        if not confirmation_id:
            return {
                "response_state": "failed",
                "response_text": "The booking confirmation expired. Please choose the slot again.",
            }

        try:
            await runtime.mcp.call(
                "confirm_appointment",
                {
                    "confirmation_id": confirmation_id,
                    "channel": state["channel"],
                    "channel_user_id": state["channel_user_id"],
                },
            )
            summary = state.get("pending_summary") or {}
            return {
                "pending_confirmation_id": None,
                "pending_summary": None,
                "response_state": "completed",
                "response_text": (
                    "Your appointment has been confirmed successfully. "
                    f"Date: {summary.get('date', 'selected date')}; "
                    f"Time: {summary.get('time', 'selected time')}."
                ),
            }
        except Exception as exc:
            logger.exception("MCP tool failed: confirm_appointment")
            return {
                "response_state": "failed",
                "failure_category": "tool_error",
                "response_text": "The appointment could not be confirmed. Please choose another slot and try again.",
            }

    return confirmation_node


def has_tool_calls(state: AgentState) -> str:
    latest = state.get("messages", [])[-1]
    return "tools" if isinstance(latest, AIMessage) and latest.tool_calls else "finish"


def route_after_tools(state: AgentState) -> str:
    if state.get("response_state") == "needs_confirmation" and state.get("pending_confirmation_id"):
        return "confirmation"
    return "agent"
