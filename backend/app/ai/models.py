from pydantic import BaseModel, Field
from typing import List


class Solutions(BaseModel):
    individual: List[str] = Field(
        description="Practical actions ordinary individuals can take."
    )
    community: List[str] = Field(
        description="Actions communities, local groups, and cities can take."
    )
    government: List[str] = Field(
        description="Policies, infrastructure, and actions governments can take."
    )
    industry: List[str] = Field(
        description="Changes companies and industries can make."
    )


class EnvironmentalExplanation(BaseModel):
    summary: str = Field(
        description="A clear and simple explanation of the environmental issue."
    )
    causes: List[str] = Field(
        description="The main causes of the environmental issue."
    )
    impacts: List[str] = Field(
        description="The effects on people, nature, and the environment."
    )
    solutions: Solutions = Field(
        description="Solutions categorized by who can take action."
    )
    recommended_actions: List[str] = Field(
        description="Specific practical actions recommended to the user."
    )