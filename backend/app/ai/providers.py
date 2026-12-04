"""
AI providers for the Eco Conscious assistant.

Supported (configure in backend/.env, see .env.example):

  gemini      Google Gemini              GEMINI_API_KEY      (google-genai SDK)
  openrouter  OpenRouter                 OPENROUTER_API_KEY  (OpenAI-compatible)
  nvidia      NVIDIA NIM (build.nvidia)  NVIDIA_API_KEY      (OpenAI-compatible)
  omniroute   OmniRoute gateway (local)  runs on localhost:20128 by default
  ollama      Ollama (local models)      runs on localhost:11434 by default

AI_PROVIDER chooses the default ("auto" = first one that is ready, in the
order above). The chat panel can also switch provider per request.
"""

from __future__ import annotations

import os
import time
from dataclasses import dataclass, field

import httpx


@dataclass
class Provider:
    id: str
    label: str
    kind: str  # "gemini" | "openai"
    base_url: str = ""
    api_key: str = ""
    model: str = ""
    local: bool = False
    key_required: bool = True
    extra_headers: dict = field(default_factory=dict)

    @property
    def configured(self) -> bool:
        return bool(self.api_key) or not self.key_required


def _env(name: str, default: str = "") -> str:
    return (os.getenv(name) or default).strip()


def load_providers() -> list[Provider]:
    """Read the configuration every time, so editing .env + restart is all it takes."""
    return [
        Provider(
            id="gemini",
            label="Google Gemini",
            kind="gemini",
            api_key=_env("GEMINI_API_KEY"),
            model=_env("GEMINI_MODEL", "gemini-3.6-flash"),
        ),
        Provider(
            id="openrouter",
            label="OpenRouter",
            kind="openai",
            base_url=_env("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1"),
            api_key=_env("OPENROUTER_API_KEY"),
            model=_env("OPENROUTER_MODEL", "openrouter/free"),
            extra_headers={"HTTP-Referer": "http://localhost:8080", "X-Title": "Eco Conscious"},
        ),
        Provider(
            id="nvidia",
            label="NVIDIA NIM",
            kind="openai",
            base_url=_env("NVIDIA_BASE_URL", "https://integrate.api.nvidia.com/v1"),
            api_key=_env("NVIDIA_API_KEY"),
            model=_env("NVIDIA_MODEL", "nvidia/llama-3.3-nemotron-super-49b-v1.5"),
        ),
        Provider(
            id="omniroute",
            label="OmniRoute (local gateway)",
            kind="openai",
            base_url=_env("OMNIROUTE_BASE_URL", "http://localhost:20128/v1"),
            api_key=_env("OMNIROUTE_API_KEY"),
            model=_env("OMNIROUTE_MODEL", "auto"),
            local=True,
            key_required=False,
        ),
        Provider(
            id="ollama",
            label="Ollama (local)",
            kind="openai",
            base_url=_env("OLLAMA_BASE_URL", "http://localhost:11434/v1"),
            api_key=_env("OLLAMA_API_KEY", "ollama"),
            model=_env("OLLAMA_MODEL"),  # empty = use the first installed model
            local=True,
            key_required=False,
        ),
    ]


# ---------------------------------------------------------------------------
# Availability checks (local providers only need to be running)
# ---------------------------------------------------------------------------

_status_cache: dict[str, tuple[float, dict]] = {}


async def check_provider(p: Provider) -> dict:
    """{'available': bool, 'reason': str, 'model': str} – cached for 60 s."""
    cache_key = f"{p.id}|{p.base_url}|{p.model}|{bool(p.api_key)}"
    hit = _status_cache.get(cache_key)
    if hit and time.monotonic() - hit[0] < 60:
        return hit[1]

    if p.kind == "gemini" or not p.local:
        status = (
            {"available": True, "reason": "API key set", "model": p.model}
            if p.api_key
            else {"available": False, "reason": f"Add {p.id.upper()}_API_KEY to backend/.env", "model": p.model}
        )
    else:
        status = await _ping_local(p)

    _status_cache[cache_key] = (time.monotonic(), status)
    return status


async def _ping_local(p: Provider) -> dict:
    headers = {"Authorization": f"Bearer {p.api_key}"} if p.api_key else {}
    try:
        async with httpx.AsyncClient(timeout=2.0) as client:
            r = await client.get(f"{p.base_url.rstrip('/')}/models", headers=headers)
            r.raise_for_status()
            models = [m.get("id") for m in (r.json().get("data") or []) if m.get("id")]
    except Exception:  # noqa: BLE001
        where = p.base_url.replace("/v1", "")
        return {"available": False, "reason": f"Not running at {where}", "model": p.model}

    model = p.model
    if p.id == "ollama" and not model:
        if not models:
            return {"available": False, "reason": "Ollama is running but has no models (run: ollama pull llama3.2)", "model": ""}
        chat_models = [m for m in models if "embed" not in m]
        model = (chat_models or models)[0]
    return {"available": True, "reason": "Running", "model": model or (models[0] if models else "auto"), "models": models[:30]}


async def provider_statuses() -> list[dict]:
    result = []
    for p in load_providers():
        s = await check_provider(p)
        result.append(
            {
                "id": p.id,
                "label": p.label,
                "model": s.get("model") or p.model,
                "available": s["available"],
                "reason": s["reason"],
                "local": p.local,
            }
        )
    return result


async def choose_provider(requested: str | None = None) -> tuple[Provider | None, list[Provider]]:
    """Return (provider to use, fallbacks in order). None if nothing is ready."""
    providers = load_providers()
    ready: list[Provider] = []
    for p in providers:
        s = await check_provider(p)
        if s["available"]:
            p.model = s.get("model") or p.model
            ready.append(p)
    if not ready:
        return None, []

    preferred = (requested or _env("AI_PROVIDER", "auto")).lower()
    first = next((p for p in ready if p.id == preferred), None) if preferred != "auto" else None
    first = first or ready[0]
    return first, [p for p in ready if p is not first]
