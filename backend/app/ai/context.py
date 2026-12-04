from pydantic import BaseModel, Field
from typing import List, Optional


class EnvironmentalContext(BaseModel):
    issue: str = Field(
        min_length=1,
        description="The environmental issue currently being discussed."
    )
    location: Optional[str] = Field(
        default=None,
        description="The geographical location relevant to the issue."
    )
    question: str = Field(
        min_length=1,
        description="The user's environmental question."
    )
    risk_score: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=1.0,
        description="Risk score provided by the ML system. The AI must not calculate this."
    )
    risk_level: Optional[str] = Field(
        default=None,
        description="Risk level provided by the ML system."
    )
    background_information: Optional[List[str]] = Field(
        default=None,
        description="Trusted environmental information supplied by the backend."
    )
    sources: Optional[List[str]] = Field(
        default=None,
        description="Trusted sources supplied by the backend."
    )