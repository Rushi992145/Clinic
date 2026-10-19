from __future__ import annotations

from typing import Any


def tracing_callbacks(enabled: bool, public_key: str = "", secret_key: str = "", host: str = "") -> list[Any]:
    if not enabled:
        return []
    if not public_key or not secret_key:
        raise RuntimeError("Langfuse is enabled but credentials are missing")
    from langfuse.langchain import CallbackHandler
    return [CallbackHandler(public_key=public_key, secret_key=secret_key, host=host)]
