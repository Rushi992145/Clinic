from __future__ import annotations

import inspect
import logging
from typing import Any

from langchain_core.messages import HumanMessage
from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, START, StateGraph

from ..mcp_client import MCPToolClient
from .nodes import GraphRuntime, has_tool_calls, make_agent_node, make_confirmation_node, make_tool_node, route_after_tools
from .state import AgentState

logger = logging.getLogger(__name__)


async def build_graph(mcp: MCPToolClient, model: Any, checkpointer: Any, fallback_checkpointer: Any | None = None):
    setup = getattr(checkpointer, "setup", None)
    if setup is not None:
        try:
            result = setup()
            if inspect.isawaitable(result):
                await result
        except Exception as exc:
            # Memurai and plain Redis do not include Redis Search, which is
            # required by AsyncRedisSaver. Keep local development usable and
            # make the persistence limitation explicit in the logs.
            logger.warning("Redis checkpoint setup unavailable; using memory checkpoints: %s", exc)
            checkpointer = fallback_checkpointer or MemorySaver()
    tools = await mcp.list_tools()
    runtime = GraphRuntime(mcp=mcp, model=model, tools=tools)
    graph = StateGraph(AgentState)
    graph.add_node("agent", make_agent_node(runtime))
    graph.add_node("tools", make_tool_node(runtime))
    graph.add_node("confirmation", make_confirmation_node(runtime))
    graph.add_edge(START, "agent")
    graph.add_conditional_edges("agent", has_tool_calls, {"tools": "tools", "finish": END})
    graph.add_conditional_edges("tools", route_after_tools, {"confirmation": "confirmation", "agent": "agent"})
    graph.add_edge("confirmation", END)
    return graph.compile(checkpointer=checkpointer)


def user_input(state: AgentState, text: str) -> dict[str, Any]:
    return {**state, "messages": [HumanMessage(content=text)]}
