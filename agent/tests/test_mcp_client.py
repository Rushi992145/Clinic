import pytest

from app.mcp_client import MCPToolClient, MCPToolError


@pytest.mark.asyncio
async def test_call_requires_connection():
    client = MCPToolClient("http://localhost:4000/mcp")
    with pytest.raises(MCPToolError, match="not connected"):
        await client.call("list_clinics", {})


def test_tool_error_is_public():
    assert issubclass(MCPToolError, RuntimeError)
