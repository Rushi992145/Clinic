import json
import time
import logging
from typing import Protocol

from redis.asyncio import Redis

from .common import Session
from .security import decrypt, encrypt

logger = logging.getLogger(__name__)


class SessionStore(Protocol):
    async def get(self, key: str) -> Session | None: ...
    async def set(self, key: str, value: Session, ttl: int = 86400) -> None: ...
    async def claim(self, key: str, value: str, ttl: int) -> bool: ...


class MemoryStore:
    def __init__(self) -> None:
        self.sessions: dict[str, tuple[float, str]] = {}
        self.claims: dict[str, tuple[float, str]] = {}

    async def get(self, key: str) -> Session | None:
        item = self.sessions.get(key)
        if not item or item[0] <= time.time():
            self.sessions.pop(key, None)
            return None
        return Session.model_validate_json(item[1])

    async def set(self, key: str, value: Session, ttl: int = 86400) -> None:
        self.sessions[key] = (time.time() + ttl, value.model_dump_json())

    async def claim(self, key: str, value: str, ttl: int) -> bool:
        item = self.claims.get(key)
        if item and item[0] > time.time():
            return item[1] == value
        self.claims[key] = (time.time() + ttl, value)
        return True


class RedisStore:
    def __init__(self, client: Redis, encryption_key: str) -> None:
        self.client = client
        self.encryption_key = encryption_key

    async def get(self, key: str) -> Session | None:
        raw = await self.client.get(key)
        if not raw:
            return None
        data = json.loads(raw)
        for field in ("access_token", "refresh_token"):
            if data.get(field):
                data[field] = decrypt(data[field], self.encryption_key)
        return Session.model_validate(data)

    async def set(self, key: str, value: Session, ttl: int = 86400) -> None:
        data = value.model_dump(mode="json")
        for field in ("access_token", "refresh_token"):
            if data.get(field):
                data[field] = encrypt(data[field], self.encryption_key)
        await self.client.set(key, json.dumps(data), ex=ttl)

    async def claim(self, key: str, value: str, ttl: int) -> bool:
        return bool(await self.client.set(f"idempotency:{key}", value, ex=ttl, nx=True))


class ResilientStore:
    """Use Redis when healthy and keep the MCP workflow usable when its
    connection is bound to a closed Windows event loop or becomes unavailable.
    """

    def __init__(self, primary: SessionStore, fallback: MemoryStore) -> None:
        self.primary = primary
        self.fallback = fallback
        self._degraded = False

    async def get(self, key: str) -> Session | None:
        if self._degraded:
            return await self.fallback.get(key)
        try:
            return await self.primary.get(key)
        except Exception as exc:
            self._degraded = True
            logger.warning("Session Redis unavailable; using memory sessions: %s", exc)
            return await self.fallback.get(key)

    async def set(self, key: str, value: Session, ttl: int = 86400) -> None:
        if self._degraded:
            await self.fallback.set(key, value, ttl)
            return
        try:
            await self.primary.set(key, value, ttl)
        except Exception as exc:
            self._degraded = True
            logger.warning("Session Redis unavailable; using memory sessions: %s", exc)
            await self.fallback.set(key, value, ttl)

    async def claim(self, key: str, value: str, ttl: int) -> bool:
        if self._degraded:
            return await self.fallback.claim(key, value, ttl)
        try:
            return await self.primary.claim(key, value, ttl)
        except Exception as exc:
            self._degraded = True
            logger.warning("Session Redis unavailable; using memory sessions: %s", exc)
            return await self.fallback.claim(key, value, ttl)
