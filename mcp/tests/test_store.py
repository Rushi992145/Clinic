from datetime import UTC, datetime

import pytest

from app.common import Channel, Session
from app.session_store import MemoryStore


@pytest.mark.asyncio
async def test_memory_session_and_idempotency() -> None:
    store = MemoryStore()
    await store.set("key", Session(channel=Channel.WEB, channel_user_id="u1", updated_at=datetime.now(UTC)))
    assert (await store.get("key")).channel_user_id == "u1"
    assert await store.claim("booking", "confirmation", 60)
    assert await store.claim("booking", "confirmation", 60)
    assert not await store.claim("booking", "different", 60)
