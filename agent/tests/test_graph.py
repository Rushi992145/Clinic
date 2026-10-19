from langchain_core.messages import AIMessage, HumanMessage
from langgraph.checkpoint.memory import MemorySaver

import pytest

from app.agent.graph import build_graph
from app.mcp_client import ToolSpec


class FakeMCP:
    async def list_tools(self):
        return [
            ToolSpec("prepare_appointment", "Prepare", {"type": "object"}),
            ToolSpec("confirm_appointment", "Confirm", {"type": "object"}),
        ]

    async def call(self, name, arguments):
        assert arguments["channel"] == "web"
        assert arguments["channel_user_id"] == "user-1"
        return {"state": "needs_confirmation", "confirmation_id": "c-1", "summary": {"date": "2030-01-01", "time": "10:00-10:30"}}


class FakeModel:
    def __init__(self, responses):
        self.responses = iter(responses)

    def bind_tools(self, tools):
        return self

    async def ainvoke(self, messages):
        return next(self.responses)


@pytest.mark.asyncio
async def test_prepare_flow_reaches_confirmation_state():
    model = FakeModel([
        AIMessage(content="", tool_calls=[{"name": "prepare_appointment", "args": {"doctor_id": "d", "clinic_id": "c", "date": "2030-01-01", "start_time": "10:00", "end_time": "10:30"}, "id": "prepare-1"}]),
        AIMessage(content="Please review and confirm this appointment."),
    ])
    graph = await build_graph(FakeMCP(), model, MemorySaver())
    result = await graph.ainvoke({"thread_id": "t", "channel": "web", "channel_user_id": "user-1", "messages": [HumanMessage(content="book it")]}, config={"configurable": {"thread_id": "t"}})
    assert result["pending_confirmation_id"] == "c-1"
    assert result["response_state"] == "needs_confirmation"


@pytest.mark.asyncio
async def test_confirm_tool_interrupts_before_side_effect():
    model = FakeModel([AIMessage(content="", tool_calls=[{"name": "confirm_appointment", "args": {"confirmation_id": "c-1"}, "id": "confirm-1"}])])
    graph = await build_graph(FakeMCP(), model, MemorySaver())
    result = await graph.ainvoke({"thread_id": "t2", "channel": "web", "channel_user_id": "user-1", "pending_confirmation_id": "c-1", "pending_summary": {"date": "2030-01-01"}, "messages": [HumanMessage(content="confirm")]}, config={"configurable": {"thread_id": "t2"}})
    assert result.get("__interrupt__")
