from .agent.service import BookingAgentService
from .config import settings
from .http import create_app


def create_agent() -> BookingAgentService:
    return BookingAgentService(settings())


if __name__ == "__main__":
    import uvicorn

    config = settings()
    uvicorn.run(create_app(), host=config.agent_http_host, port=config.agent_http_port)
