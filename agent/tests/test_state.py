from datetime import datetime, timezone

import pytest
from pydantic import ValidationError

from app.agent.service import BookingAgentService
from app.contracts import InboundMessage


def message(user: str = "user-1") -> InboundMessage:
    return InboundMessage(channel="web", channel_user_id=user, message_id="m1", text=" hello ", received_at=datetime.now(timezone.utc))


def test_message_normalizes_text_and_thread_is_stable():
    first = message()
    second = message()
    assert first.text == "hello"
    assert BookingAgentService.thread_id(first) == BookingAgentService.thread_id(second)
    assert BookingAgentService.thread_id(first) != BookingAgentService.thread_id(message("user-2"))


def test_blank_message_is_rejected():
    with pytest.raises(ValidationError):
        InboundMessage(channel="web", channel_user_id="u", message_id="m", text="   ")
