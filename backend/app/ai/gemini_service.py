import os
from time import sleep

from google import genai
from google.genai.errors import ClientError, ServerError
from dotenv import load_dotenv
from pydantic import ValidationError

from app.ai.models import EnvironmentalExplanation
from app.ai.context import EnvironmentalContext
from pathlib import Path


load_dotenv(Path(__file__).resolve().parents[2] / ".env")

# The client is created lazily so the backend can start (and every non-AI
# endpoint keeps working) even when GEMINI_API_KEY is not configured yet.
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.6-flash")
_client = None


def get_client() -> genai.Client:
    global _client
    if _client is None:
        if not os.getenv("GEMINI_API_KEY"):
            raise RuntimeError(
                "GEMINI_API_KEY is not set. Add it to backend/.env to enable AI explanations."
            )
        _client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
    return _client


def ask_gemini(
    context: EnvironmentalContext,
    mode: str = "general"
) -> EnvironmentalExplanation:

    if not context.question or not context.question.strip():
        raise ValueError("Question cannot be empty.")

    prompt = f"""
You are Eco Conscious, an environmental research and education assistant.
The current response mode is: {mode}

Follow the mode-specific instruction:
- general: Provide a balanced environmental explanation.
- explain_issue: Focus on explaining the issue, its causes, and impacts.
- answer_question: Directly answer the user's question first, then provide relevant context.
- solutions: Focus on practical solutions and recommended actions.
- simulation: Explain the provided ML simulation result and what it means. Do not calculate or modify the result.

Explain environmental issues clearly, accurately, and practically.

Rules:
- Do not invent statistics, sources, or unsupported facts.
- Use the provided background information and trusted sources when available.
- If important information is missing or uncertain, say so.
- The risk score and risk level are provided by the ML system.
- Do NOT calculate, change, or invent the risk score or risk level.
- If provided, explain the ML result as a model output or estimate,
  not as a confirmed fact.
- Solutions must be categorized into individual, community,
  government, and industry.
- Recommended actions should be practical and specific.

Return exactly these fields:
- summary
- causes
- impacts
- solutions
  - individual
  - community
  - government
  - industry
- recommended_actions

Eco Conscious context:

Issue:
{context.issue}

Location:
{context.location}

User question:
{context.question}

ML risk score:
{context.risk_score}

ML risk level:
{context.risk_level}

Background information:
{context.background_information}

Trusted sources:
{context.sources}
"""

    response = None

    for attempt in range(3):
        try:
            response = get_client().models.generate_content(
                model=GEMINI_MODEL,
                contents=prompt,
                config={
                    "response_mime_type": "application/json",
                    "response_schema": EnvironmentalExplanation,
                },
            )
            break

        except ServerError as e:
            if attempt == 2:
                raise RuntimeError(
                    f"Gemini service unavailable after 3 attempts: {e}"
                ) from e

            sleep(2 * (attempt + 1))

        except ClientError as e:
            raise RuntimeError(
                f"Gemini API request failed: {e}"
            ) from e

    if response is None or not response.text:
        raise RuntimeError("Gemini returned an empty response.")

    try:
        return EnvironmentalExplanation.model_validate_json(response.text)

    except ValidationError as e:
        raise RuntimeError(
            f"Gemini returned an invalid response: {e}"
        ) from e


def explain_issue(context: EnvironmentalContext) -> EnvironmentalExplanation:
    return ask_gemini(context, mode="explain_issue")


def answer_question(context: EnvironmentalContext) -> EnvironmentalExplanation:
    return ask_gemini(context, mode="answer_question")


def generate_solutions(context: EnvironmentalContext) -> EnvironmentalExplanation:
    return ask_gemini(context, mode="solutions")


def explain_simulation(context: EnvironmentalContext) -> EnvironmentalExplanation:
    return ask_gemini(context, mode="simulation")