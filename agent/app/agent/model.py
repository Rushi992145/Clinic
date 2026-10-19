from __future__ import annotations

from typing import Any, Protocol

from langchain_core.language_models import BaseChatModel
from langchain_core.messages import BaseMessage


class ModelProvider(Protocol):
    def bind_tools(self, tools: list[dict[str, Any]]) -> Any: ...
    async def ainvoke(self, messages: list[BaseMessage], **kwargs: Any) -> Any: ...


def create_model(provider: str, model_name: str, api_key: str) -> BaseChatModel:
    if not provider or not model_name:
        raise RuntimeError("MODEL_PROVIDER and MODEL_NAME must be configured")
    if provider == "openai":
        from langchain_openai import ChatOpenAI
        return ChatOpenAI(model=model_name, api_key=api_key)
    if provider == "anthropic":
        from langchain_anthropic import ChatAnthropic
        return ChatAnthropic(model=model_name, api_key=api_key)
    if provider == "groq":
        from langchain_groq import ChatGroq
        return ChatGroq(model=model_name, api_key=api_key)
    raise RuntimeError(f"Unsupported MODEL_PROVIDER: {provider}")
