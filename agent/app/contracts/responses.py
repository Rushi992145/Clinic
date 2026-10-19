from enum import StrEnum

from pydantic import BaseModel, Field


class AgentState(StrEnum):
    NEEDS_INPUT = "needs_input"
    NEEDS_CONFIRMATION = "needs_confirmation"
    COMPLETED = "completed"
    FAILED = "failed"


class Action(BaseModel):
    id: str
    label: str
    value: str


class AgentResponse(BaseModel):
    text: str
    state: AgentState
    thread_id: str
    actions: list[Action] = Field(default_factory=list)
    correlation_id: str
