import argparse
import asyncio
import logging

from mcp.server.mcpserver import MCPServer
from redis.asyncio import Redis

from .clinic_api import ClinicApi
from .config import settings
from .session_store import MemoryStore, RedisStore, ResilientStore, SessionStore
from .tools.patient_booking import PatientBookingService
from .tools.patient_booking.tools import register


async def create_store() -> tuple[SessionStore, Redis | None]:
    config = settings()
    # Do not ping Redis here. build_server() is created with asyncio.run(),
    # while the Streamable HTTP transport starts its own event loop. An
    # eager ping binds redis-py to the short-lived startup loop and later
    # causes "Event loop is closed" on the first MCP tool call. Redis is
    # intentionally connected lazily from the request loop instead.
    client = Redis.from_url(config.redis_url, decode_responses=True, socket_connect_timeout=1, socket_timeout=1)
    return ResilientStore(RedisStore(client, config.session_encryption_key), MemoryStore()), client


async def build_server() -> tuple[MCPServer, ClinicApi, Redis | None]:
    config = settings()
    store, redis = await create_store()
    api = ClinicApi(config.clinic_api_base_url)
    mcp = MCPServer(
        "clinic-patient-booking",
        instructions=(
            "You are connected to the Clinic patient-booking tool server. "
            "Use the tools in this order: authenticate with request_patient_otp "
            "and verify_patient_otp; discover clinics/doctors; find available "
            "slots; prepare_appointment; show its summary and obtain explicit "
            "patient confirmation; then call confirm_appointment. Never invent "
            "IDs, times, or patient data. Never pass a model-selected patient ID. "
            "Patient-specific tools require the same channel and channel_user_id "
            "for the whole conversation. Do not expose OTPs or tokens."
        ),
    )
    register(mcp, api, PatientBookingService(api, store))
    return mcp, api, redis


def run(transport: str) -> None:
    config = settings()
    mcp, api, redis = asyncio.run(build_server())
    try:
        if transport == "streamable-http":
            mcp.run(transport="streamable-http", host=config.mcp_http_host, port=config.mcp_http_port, streamable_http_path="/mcp", stateless_http=True)
        else:
            mcp.run()
    finally:
        asyncio.run(api.close())
        if redis:
            asyncio.run(redis.aclose())


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--transport", choices=("stdio", "streamable-http"), default="stdio")
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO)
    run(args.transport)


if __name__ == "__main__":
    main()
