from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client


@dataclass(frozen=True)
class ToolSpec:
    name: str
    description: str
    input_schema: dict[str, Any]


class MCPToolError(RuntimeError):
    """A safe, agent-facing MCP failure."""


class MCPToolClient:
    def __init__(self, base_url: str, website_access_token: str | None = None) -> None:
        self.base_url = base_url
        self.website_access_token = website_access_token
        self._session: ClientSession | None = None
        self._transport = None

    async def __aenter__(self) -> "MCPToolClient":
        self._transport = streamable_http_client(self.base_url)
        streams = await self._transport.__aenter__()
        read_stream, write_stream = streams[:2]
        self._session = ClientSession(read_stream, write_stream)
        await self._session.__aenter__()
        await self._session.initialize()
        return self

    async def __aexit__(self, exc_type, exc, tb) -> None:
        if self._session is not None:
            await self._session.__aexit__(exc_type, exc, tb)
        if self._transport is not None:
            await self._transport.__aexit__(exc_type, exc, tb)
        self._session = None
        self._transport = None

    async def list_tools(self) -> list[ToolSpec]:
        if self._session is None:
            raise MCPToolError("MCP client is not connected")
        try:
            result = await self._session.list_tools()
            return [
                ToolSpec(
                    t.name,
                    t.description or "",
                    getattr(t, "input_schema", getattr(t, "inputSchema", {})),
                )
                for t in result.tools
            ]
        except Exception as exc:
            raise MCPToolError(f"Unable to list booking tools: {exc}") from exc

    async def call(self, name: str, arguments: dict[str, Any]) -> Any:
        if self._session is None:
            raise MCPToolError("MCP client is not connected")
        try:
            meta = None
            if self.website_access_token:
                # MCP metadata is transport context, not a model/tool argument.
                # The MCP server consumes it only to establish a patient session.
                meta = {"_clinic_auth": {"access_token": self.website_access_token}}
            result = await self._session.call_tool(name, arguments=arguments, meta=meta)
            if getattr(result, "is_error", getattr(result, "isError", False)):
                raise MCPToolError(self._text_result(result) or "Booking tool failed")
            structured = getattr(
                result,
                "structured_content",
                getattr(result, "structuredContent", None),
            )
            if structured is not None:
                return structured
            return self._text_result(result)
        except MCPToolError:
            raise
        except Exception as exc:
            raise MCPToolError(f"Booking tool '{name}' failed: {exc}") from exc

    @staticmethod
    def _text_result(result: Any) -> str:
        parts = []
        for item in getattr(result, "content", []) or []:
            text = getattr(item, "text", None)
            if text:
                parts.append(text)
        return "\n".join(parts)
