"""
"Eco" – the Eco Conscious AI assistant (floating chat button at the bottom-right).

* Knows the project: app/ai/knowledge/*.md is given to the model.
* Uses live data: if the question mentions a pincode / coordinates (or the user
  is looking at a place), the Eco Report for that place is fetched first; the
  model can also call tools to look up other places or run the heat what-if.
* Works with Gemini, OpenRouter, NVIDIA NIM, OmniRoute or Ollama
  (see providers.py) and falls back to the next ready provider on errors.
* Without any provider it still answers from the knowledge base ("offline").
"""

from __future__ import annotations

import base64
import json
import re
from datetime import date
from functools import lru_cache
from pathlib import Path
from typing import Literal

import httpx
from pydantic import BaseModel, Field

from app.ai.providers import Provider, choose_provider
from app.services.geo import LocationError, resolve_location
from app.services.heat_model import heat_for_location
from app.services.report import build_report, compact_report

KNOWLEDGE_DIR = Path(__file__).resolve().parent / "knowledge"
MAX_TOOL_ROUNDS = 3


# ---------------------------------------------------------------------------
# Request / response models
# ---------------------------------------------------------------------------

class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=4000)


class ChatLocation(BaseModel):
    latitude: float
    longitude: float
    label: str | None = None


class ChatImage(BaseModel):
    data: str = Field(description="base64 without the data: prefix", max_length=8_000_000)
    mime_type: str = "image/jpeg"


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=30)
    provider: str | None = None
    page: str | None = None
    location: ChatLocation | None = None
    image: ChatImage | None = None


class ProviderError(RuntimeError):
    pass


# ---------------------------------------------------------------------------
# Knowledge base + prompt
# ---------------------------------------------------------------------------

@lru_cache(maxsize=1)
def knowledge() -> str:
    return "\n\n".join(p.read_text(encoding="utf-8") for p in sorted(KNOWLEDGE_DIR.glob("*.md")))


def system_prompt(page: str | None, live: list[dict]) -> str:
    live_block = ""
    if live:
        live_block = (
            "\n\nLIVE DATA (fetched just now from the Eco Conscious backend – use these numbers, do not invent others):\n"
            + json.dumps(live, ensure_ascii=False)[:12000]
        )
    return f"""You are "Eco", the friendly AI assistant of the Eco Conscious website (an environmental awareness college project).
Today is {date.today().isoformat()}. The user is on page: {page or '/'}.

How to answer:
- Help with environmental topics, the user's local environment and how to use this website.
- Base facts on the KNOWLEDGE BASE below and on LIVE DATA / tool results. Never invent statistics or readings. If something is not known, say so.
- For current conditions anywhere (air quality, weather, heat, soil, best time to go outside) call get_location_report. For "what if we add/remove buildings or greenery" questions call heat_what_if.
- Mention when a pincode location is approximate, and that air data are model estimates.
- Keep answers short and practical: 2–6 sentences or a few bullet points, simple language for students. Use **bold** for key numbers.
- Reply in the same language the user writes in (e.g. English, Hindi, Telugu, Urdu).
- If the user shares a photo: describe what is relevant environmentally (e.g. fabric type and microfiber shedding risk from a clothing label, soil texture/health signs, which bin waste belongs in, signs of pollution) and give practical tips.
- Politely decline unrelated requests (homework solving, coding, personal advice) and steer back to the environment.

KNOWLEDGE BASE:
{knowledge()}{live_block}"""


# ---------------------------------------------------------------------------
# Tools
# ---------------------------------------------------------------------------

TOOL_SCHEMAS = [
    {
        "name": "get_location_report",
        "description": "Live environmental report for a place: air quality now and next days, best time outdoors, "
        "weather and heat stress, soil, predicted urban heat island and Eco Score.",
        "parameters": {
            "type": "object",
            "properties": {
                "location": {
                    "type": "string",
                    "description": "A 6-digit Indian pincode (e.g. 500032), coordinates 'lat, lon', or a place name.",
                }
            },
            "required": ["location"],
        },
    },
    {
        "name": "heat_what_if",
        "description": "Predict how the urban heat island of a place changes if its built-up area or vegetation changes "
        "(Eco Conscious ML model).",
        "parameters": {
            "type": "object",
            "properties": {
                "location": {"type": "string", "description": "Pincode, 'lat, lon' or place name."},
                "built_up_percent": {"type": "number", "description": "New built-up area in percent (0-100)."},
                "vegetation_ndvi": {"type": "number", "description": "New vegetation index NDVI (-0.1 to 0.9)."},
            },
            "required": ["location"],
        },
    },
]

OPENAI_TOOLS = [{"type": "function", "function": t} for t in TOOL_SCHEMAS]


async def run_tool(name: str, args: dict, used: list[str]) -> dict:
    try:
        loc = await resolve_location(str(args.get("location", "")))
        used.append(loc["label"])
        if name == "get_location_report":
            return compact_report(await build_report(loc))
        if name == "heat_what_if":
            result = heat_for_location(
                loc["latitude"],
                loc["longitude"],
                built_up=args.get("built_up_percent"),
                ndvi=args.get("vegetation_ndvi"),
            )
            result.pop("model", None)
            return {"place": loc["label"], **result}
        return {"error": f"Unknown tool {name}"}
    except LocationError as error:
        return {"error": str(error)}
    except Exception as error:  # noqa: BLE001
        print(f"[assistant] tool {name} failed: {error!r}")
        return {"error": "Live data is unavailable right now."}


# ---------------------------------------------------------------------------
# Live-data prefetch from the question itself
# ---------------------------------------------------------------------------

PIN_IN_TEXT = re.compile(r"(?<!\d)([1-9]\d{2})\s?(\d{3})(?!\d)")
COORDS_IN_TEXT = re.compile(r"(?<![\d.])([-+]?\d{1,2}\.\d+)\s*°?\s*[NS]?\s*[,\s]\s*([-+]?\d{1,3}\.\d+)\s*°?\s*[EW]?")


async def prefetch_live(request: ChatRequest, used: list[str]) -> list[dict]:
    text = next((m.content for m in reversed(request.messages) if m.role == "user"), "")
    queries = [f"{a}{b}" for a, b in PIN_IN_TEXT.findall(text)][:2]
    queries += [f"{a}, {b}" for a, b in COORDS_IN_TEXT.findall(text)][:1]

    live = []
    for q in queries:
        try:
            loc = await resolve_location(q)
        except LocationError:
            continue
        except Exception:  # noqa: BLE001
            continue
        used.append(loc["label"])
        live.append(compact_report(await build_report(loc)))

    if not live and request.location:
        loc = await resolve_location(lat=request.location.latitude, lon=request.location.longitude)
        if request.location.label:
            loc["label"] = request.location.label
        used.append(loc["label"])
        live.append({"note": "This is the place the user is currently looking at.", **compact_report(await build_report(loc))})
    return live


# ---------------------------------------------------------------------------
# Provider calls
# ---------------------------------------------------------------------------

THINK_RE = re.compile(r"<think>.*?</think>", re.DOTALL | re.IGNORECASE)


def clean_reply(text: str | None) -> str:
    return THINK_RE.sub("", text or "").strip()


async def chat_openai(p: Provider, system: str, request: ChatRequest, used: list[str]) -> tuple[str, str]:
    url = f"{p.base_url.rstrip('/')}/chat/completions"
    headers = {"Content-Type": "application/json", **p.extra_headers}
    if p.api_key:
        headers["Authorization"] = f"Bearer {p.api_key}"

    if "nemotron" in p.model.lower():
        system = "/no_think\n" + system

    msgs: list[dict] = [{"role": "system", "content": system}]
    msgs += [{"role": m.role, "content": m.content} for m in request.messages]
    if request.image:
        last = msgs[-1]
        last["content"] = [
            {"type": "text", "text": last["content"] or "What can you tell me about this photo?"},
            {"type": "image_url", "image_url": {"url": f"data:{request.image.mime_type};base64,{request.image.data}"}},
        ]

    use_tools = True
    async with httpx.AsyncClient(timeout=httpx.Timeout(90.0, connect=10.0)) as client:
        for round_no in range(MAX_TOOL_ROUNDS + 2):
            body = {"model": p.model, "messages": msgs, "temperature": 0.4}
            if use_tools:
                body["tools"] = OPENAI_TOOLS
                if round_no >= MAX_TOOL_ROUNDS:
                    body["tool_choice"] = "none"  # last round: answer in text
            response = await client.post(url, json=body, headers=headers)

            if response.status_code >= 400:
                detail = response.text[:400]
                if use_tools and response.status_code in (400, 404, 422) and re.search(r"tool|function", detail, re.I):
                    use_tools = False  # model does not support tools – retry without
                    continue
                raise ProviderError(f"{p.label} returned HTTP {response.status_code}: {detail}")

            data = response.json()
            if data.get("error"):
                raise ProviderError(f"{p.label}: {data['error']}")
            message = (data.get("choices") or [{}])[0].get("message") or {}
            calls = message.get("tool_calls") or []

            if calls and round_no < MAX_TOOL_ROUNDS:
                msgs.append({"role": "assistant", "content": message.get("content") or "", "tool_calls": calls})
                for call in calls:
                    fn = call.get("function") or {}
                    try:
                        args = json.loads(fn.get("arguments") or "{}")
                    except json.JSONDecodeError:
                        args = {}
                    result = await run_tool(fn.get("name", ""), args, used)
                    msgs.append(
                        {
                            "role": "tool",
                            "tool_call_id": call.get("id", fn.get("name", "tool")),
                            "content": json.dumps(result, ensure_ascii=False)[:9000],
                        }
                    )
                continue

            reply = clean_reply(message.get("content"))
            if not reply:
                raise ProviderError(f"{p.label} returned an empty answer.")
            return reply, data.get("model") or p.model

    raise ProviderError(f"{p.label} did not finish answering.")


async def chat_gemini(p: Provider, system: str, request: ChatRequest, used: list[str]) -> tuple[str, str]:
    from google import genai
    from google.genai import types

    client = genai.Client(api_key=p.api_key)
    contents = [
        types.Content(role="user" if m.role == "user" else "model", parts=[types.Part.from_text(text=m.content)])
        for m in request.messages
    ]
    if request.image:
        contents[-1].parts.append(
            types.Part.from_bytes(data=base64.b64decode(request.image.data), mime_type=request.image.mime_type)
        )

    config = types.GenerateContentConfig(
        system_instruction=system,
        temperature=0.4,
        tools=[
            types.Tool(
                function_declarations=[
                    types.FunctionDeclaration(
                        name=t["name"], description=t["description"], parameters_json_schema=t["parameters"]
                    )
                    for t in TOOL_SCHEMAS
                ]
            )
        ],
        automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
    )

    for round_no in range(MAX_TOOL_ROUNDS + 1):
        try:
            response = await client.aio.models.generate_content(model=p.model, contents=contents, config=config)
        except Exception as error:  # noqa: BLE001
            raise ProviderError(f"Gemini error: {error}") from error

        calls = response.function_calls or []
        if calls and round_no < MAX_TOOL_ROUNDS and response.candidates:
            contents.append(response.candidates[0].content)
            parts = []
            for call in calls:
                result = await run_tool(call.name or "", dict(call.args or {}), used)
                parts.append(types.Part.from_function_response(name=call.name or "tool", response={"result": result}))
            contents.append(types.Content(role="user", parts=parts))
            continue

        reply = clean_reply(response.text)
        if not reply:
            raise ProviderError("Gemini returned an empty answer.")
        return reply, p.model

    raise ProviderError("Gemini did not finish answering.")


# ---------------------------------------------------------------------------
# Offline answers (no AI provider ready)
# ---------------------------------------------------------------------------

STOPWORDS = set(
    "a an the is are was were be to of in on for and or what how why when where which who can i you me my we our "
    "it this that do does about tell with from as at by your there their should".split()
)


def offline_answer(request: ChatRequest, live: list[dict]) -> str:
    question = next((m.content for m in reversed(request.messages) if m.role == "user"), "")
    setup_tip = (
        "\n\n_I'm in offline mode. For full AI answers, add a Gemini, OpenRouter or NVIDIA key to "
        "`backend/.env`, or start Ollama / OmniRoute, then restart the backend._"
    )

    if request.image:
        return "I need an AI provider to look at photos." + setup_tip

    if live:
        r = live[0]
        lines = [f"Here is the latest for **{r['place']}**:"]
        lines += [f"- {h}" for h in r.get("summary", [])]
        score = r.get("eco_score") or {}
        if score.get("score") is not None:
            lines.append(f"- Eco Score: **{score['score']}/100** ({score['label']}).")
        return "\n".join(lines) + setup_tip

    words = {w for w in re.findall(r"[a-zA-Z0-9]+", question.lower()) if w not in STOPWORDS and len(w) > 2}
    best, best_score = None, 0
    for section in re.split(r"\n(?=## )", knowledge()):
        title, _, body = section.partition("\n")
        text = section.lower()
        score = sum(text.count(w) for w in words) + 3 * sum(w in title.lower() for w in words)
        if score > best_score:
            best, best_score = (title.strip("# ").strip(), body.strip()), score

    if not best:
        return (
            "I can help with the six topics on this site (microfiber, deforestation, soil, water, heat and air "
            "quality) and with live data – try typing a pincode like **500032**." + setup_tip
        )
    title, body = best
    lines = [l for l in body.splitlines() if l.strip()][:7]
    return f"**{title}**\n" + "\n".join(lines) + setup_tip


# ---------------------------------------------------------------------------
# Entry point used by the API
# ---------------------------------------------------------------------------

async def chat(request: ChatRequest) -> dict:
    used: list[str] = []
    try:
        live = await prefetch_live(request, used)
    except Exception as error:  # noqa: BLE001
        print(f"[assistant] prefetch failed: {error!r}")
        live = []

    first, fallbacks = await choose_provider(request.provider)
    if not first:
        return {
            "reply": offline_answer(request, live),
            "mode": "offline",
            "provider": None,
            "model": None,
            "live_data": used,
        }

    system = system_prompt(request.page, live)
    errors = []
    for provider in [first, *fallbacks][:3]:
        try:
            if provider.kind == "gemini":
                reply, model = await chat_gemini(provider, system, request, used)
            else:
                reply, model = await chat_openai(provider, system, request, used)
            notice = None
            if provider is not first:
                notice = f"{first.label} failed, so {provider.label} answered instead."
            return {
                "reply": reply,
                "mode": "ai",
                "provider": provider.id,
                "provider_label": provider.label,
                "model": model,
                "live_data": list(dict.fromkeys(used)),
                "notice": notice,
            }
        except (ProviderError, httpx.HTTPError) as error:
            print(f"[assistant] {provider.id} failed: {error!r}")
            errors.append(f"{provider.label}: {str(error)[:160]}")

    return {
        "reply": offline_answer(request, live),
        "mode": "offline",
        "provider": None,
        "model": None,
        "live_data": used,
        "notice": "AI providers failed – " + " | ".join(errors),
    }
