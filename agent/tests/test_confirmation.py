from langchain_core.messages import AIMessage

from app.agent.nodes import AFFIRMATIVE, has_tool_calls
from app.agent.state import AgentState


def test_confirmation_requires_explicit_affirmative():
    assert AFFIRMATIVE.match("yes")
    assert AFFIRMATIVE.match("confirm the appointment")
    assert not AFFIRMATIVE.match("maybe")
    assert not AFFIRMATIVE.match("no")


def test_graph_routes_tool_calls_to_tools():
    state: AgentState = {"messages": [AIMessage(content="", tool_calls=[{"name": "list_clinics", "args": {}, "id": "1", "type": "tool_call"}])]}
    assert has_tool_calls(state) == "tools"


def test_graph_finishes_without_tool_calls():
    state: AgentState = {"messages": [AIMessage(content="Hello") ]}
    assert has_tool_calls(state) == "finish"
