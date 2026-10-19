from __future__ import annotations

import logging
from typing import Any

from langgraph.checkpoint.memory import MemorySaver

logger = logging.getLogger(__name__)


def create_checkpointer(redis_url: str, ttl_seconds: int = 86400) -> Any:
    """Create the Redis saver when installed, keeping tests dependency-light."""
    try:
        from langgraph.checkpoint.redis import AsyncRedisSaver
        return AsyncRedisSaver(
            redis_url,
            ttl={"default_ttl": max(1, ttl_seconds // 60), "refresh_on_read": True},
            checkpoint_prefix="clinic_agent_checkpoint",
            checkpoint_write_prefix="clinic_agent_checkpoint_write",
        )
    except Exception:
        logger.warning("Redis LangGraph checkpoint package unavailable; using memory saver")
        return MemorySaver()
