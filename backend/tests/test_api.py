"""
API tests with all external services mocked (no internet or API keys needed).

Run from the backend folder:
    pip install pytest respx
    python -m pytest -q
"""

import json

import httpx

from conftest import client
from app.services import environment

# ---------------------------------------------------------------------------
# Location + report
# ---------------------------------------------------------------------------

def test_search_pincode_coords_and_place():
    r = client.get("/api/location/search", params={"q": "110001"}).json()["results"][0]
    assert r["pincode"] == "110001" and r["state"] == "Delhi" and r["approximate"]

    r = client.get("/api/location/search", params={"q": "17.44, 78.35"}).json()["results"][0]
    assert r["kind"] == "coords" and r["pincode"]

    r = client.get("/api/location/search", params={"q": "Hyderabad"}).json()["results"][0]
    assert r["label"].startswith("Hyderabad")

    assert client.get("/api/location/search", params={"q": "111111"}).status_code == 404
    assert client.get("/api/location/search", params={"q": "12345"}).status_code == 404


def test_full_report():
    data = client.get("/api/report", params={"q": "500032"}).json()
    assert data["location"]["pincode"] == "500032"
    for section in ("air", "air_forecast", "weather", "soil", "heat"):
        assert data[section]["ok"], section
    assert 0 <= data["score"]["score"] <= 100
    assert data["air"]["data"]["aqi"]["value"] > 0
    assert len(data["air_forecast"]["data"]["daily"]) >= 4
    assert data["air_forecast"]["data"]["best_time_outdoors"]["start"]
    soil = data["soil"]["data"]
    assert soil["ph"] == 7.2 and soil["texture"] == "Clay loam" and soil["nitrogen_g_kg"] == 1.2
    assert data["weather"]["data"]["heat_stress"]["level"] == "Extreme caution"
    assert len(data["weather"]["data"]["next_24h"]) == 24
    assert data["weather"]["data"]["next_24h"][0]["temp_c"] is not None
    assert len(data["heat"]["data"]["nearby_cities"]) == 6
    assert data["highlights"]


def test_report_survives_a_broken_service(mocked_services):
    mocked_services.get(url__startswith="https://rest.isric.org/soilgrids").mock(return_value=httpx.Response(503))
    environment._cache.clear()
    data = client.get("/api/report", params={"lat": 28.61, "lon": 77.21}).json()
    assert data["soil"]["ok"] is False and data["air"]["ok"] is True
    assert "soil" not in data["score"]["parts"]


def test_heat_what_if():
    base = client.get("/api/heat/predict", params={"lat": 28.61, "lon": 77.21}).json()
    more = client.get("/api/heat/predict", params={"lat": 28.61, "lon": 77.21, "built_up": 60}).json()
    less = client.get("/api/heat/predict", params={"lat": 28.61, "lon": 77.21, "built_up": 5}).json()
    assert base["reference_city"]["name"] == "Delhi"
    assert more["scenario"]["uhi_c"] > less["scenario"]["uhi_c"]
    assert client.get("/api/heat/model").json()["metrics"]["r2_cv"] > 0.3


# ---------------------------------------------------------------------------
# Community delete protection
# ---------------------------------------------------------------------------

def test_only_owner_can_delete_post():
    post = client.post("/api/community/actions", json={"name": "Test", "city": "Hyd", "text": "Planted trees"}).json()
    assert post["delete_token"]
    pid = post["id"]
    assert client.delete(f"/api/community/actions/{pid}").status_code == 403
    assert client.delete(f"/api/community/actions/{pid}", headers={"X-Delete-Token": "wrong"}).status_code == 403
    assert "delete_token" not in client.get("/api/community/actions").json()[0]
    ok = client.delete(f"/api/community/actions/{pid}", headers={"X-Delete-Token": post["delete_token"]})
    assert ok.status_code == 200


# ---------------------------------------------------------------------------
# AI assistant
# ---------------------------------------------------------------------------

def test_providers_listed_and_offline_mode():
    data = client.get("/api/ai/providers").json()
    ids = [p["id"] for p in data["providers"]]
    assert ids == ["gemini", "openrouter", "nvidia", "omniroute", "ollama"]
    assert not any(p["available"] for p in data["providers"])

    reply = client.post("/api/ai/chat", json={"messages": [{"role": "user", "content": "Who built this project?"}]}).json()
    assert reply["mode"] == "offline"
    assert "Aammat Ul Fatima" in reply["reply"]

    live = client.post("/api/ai/chat", json={"messages": [{"role": "user", "content": "How is the air at 500032?"}]}).json()
    assert "500032" in live["reply"] and live["live_data"]


def test_openai_compatible_provider_with_tool_call(mocked_services, monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    calls = []

    def completions(request):
        body = json.loads(request.content)
        calls.append(body)
        assert request.headers["authorization"] == "Bearer test-key"
        if len(calls) == 1:
            assert body["tools"][0]["function"]["name"] == "get_location_report"
            return httpx.Response(200, json={"model": "test/model", "choices": [{"message": {
                "role": "assistant", "content": None,
                "tool_calls": [{"id": "c1", "type": "function", "function": {
                    "name": "get_location_report", "arguments": json.dumps({"location": "Hyderabad"})}}]}}]})
        tool_msg = body["messages"][-1]
        assert tool_msg["role"] == "tool" and "aqi_now" in tool_msg["content"]
        return httpx.Response(200, json={"model": "test/model", "choices": [{"message": {
            "role": "assistant", "content": "<think>hmm</think>Air in Hyderabad is **moderate**."}}]})

    mocked_services.post("https://openrouter.ai/api/v1/chat/completions").mock(side_effect=completions)
    reply = client.post("/api/ai/chat", json={"messages": [{"role": "user", "content": "Air in Hyderabad?"}]}).json()
    assert reply["mode"] == "ai" and reply["provider"] == "openrouter"
    assert reply["reply"] == "Air in Hyderabad is **moderate**."
    assert reply["live_data"] == ["Hyderabad, Telangana, India"]


def test_model_without_tool_support_is_retried(mocked_services, monkeypatch):
    monkeypatch.setenv("NVIDIA_API_KEY", "nv")
    seen = []

    def completions(request):
        body = json.loads(request.content)
        seen.append("tools" in body)
        if "tools" in body:
            return httpx.Response(400, json={"error": {"message": "This model does not support tools"}})
        return httpx.Response(200, json={"choices": [{"message": {"content": "Hello from NVIDIA"}}]})

    mocked_services.post("https://integrate.api.nvidia.com/v1/chat/completions").mock(side_effect=completions)
    reply = client.post("/api/ai/chat", json={"messages": [{"role": "user", "content": "hi"}], "provider": "nvidia"}).json()
    assert reply["reply"] == "Hello from NVIDIA" and seen == [True, False]


def test_ollama_autodetects_model(mocked_services):
    mocked_services.get("http://ollama.test/v1/models").mock(
        return_value=httpx.Response(200, json={"data": [{"id": "nomic-embed-text"}, {"id": "llama3.2:latest"}]})
    )
    mocked_services.post("http://ollama.test/v1/chat/completions").mock(
        side_effect=lambda req: httpx.Response(200, json={"choices": [{"message": {
            "content": f"model={json.loads(req.content)['model']}"}}]})
    )
    status = {p["id"]: p for p in client.get("/api/ai/providers").json()["providers"]}
    assert status["ollama"]["available"] and status["ollama"]["model"] == "llama3.2:latest"
    reply = client.post("/api/ai/chat", json={"messages": [{"role": "user", "content": "hi"}]}).json()
    assert reply["provider"] == "ollama" and reply["reply"] == "model=llama3.2:latest"


def test_gemini_function_calling_and_fallback(mocked_services, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "g-key")
    monkeypatch.setenv("OPENROUTER_API_KEY", "or-key")
    bodies = []

    def gemini(request):
        body = json.loads(request.content)
        bodies.append(body)
        assert body["tools"][0]["functionDeclarations"][0]["name"] == "get_location_report"
        if len(bodies) == 1:
            return httpx.Response(200, json={"candidates": [{"content": {"role": "model", "parts": [
                {"functionCall": {"name": "get_location_report", "args": {"location": "110001"}}}]}, "finishReason": "STOP"}]})
        last = body["contents"][-1]["parts"][0]
        assert last["functionResponse"]["name"] == "get_location_report"
        return httpx.Response(200, json={"candidates": [{"content": {"role": "model", "parts": [
            {"text": "Delhi's AQI is **moderate** today."}]}, "finishReason": "STOP"}]})

    route = mocked_services.post(url__regex=r"https://generativelanguage\.googleapis\.com/.*generateContent").mock(side_effect=gemini)
    reply = client.post("/api/ai/chat", json={"messages": [{"role": "user", "content": "Air in Delhi?"}]}).json()
    assert reply["provider"] == "gemini" and "moderate" in reply["reply"]
    assert reply["live_data"] == ["110001 · New Delhi, Delhi"]

    # Gemini down -> OpenRouter answers instead
    route.mock(return_value=httpx.Response(500, json={"error": {"code": 500, "message": "boom", "status": "INTERNAL"}}))
    mocked_services.post("https://openrouter.ai/api/v1/chat/completions").mock(
        return_value=httpx.Response(200, json={"choices": [{"message": {"content": "Backup answer"}}]})
    )
    reply = client.post("/api/ai/chat", json={"messages": [{"role": "user", "content": "hello"}]}).json()
    assert reply["provider"] == "openrouter" and reply["notice"]


def test_image_is_sent_to_vision_model(mocked_services, monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "k")
    seen = {}

    def completions(request):
        seen["body"] = json.loads(request.content)
        return httpx.Response(200, json={"choices": [{"message": {"content": "That's a polyester label."}}]})

    mocked_services.post("https://openrouter.ai/api/v1/chat/completions").mock(side_effect=completions)
    reply = client.post("/api/ai/chat", json={
        "messages": [{"role": "user", "content": "What fabric is this?"}],
        "image": {"data": "aGVsbG8=", "mime_type": "image/png"},
    }).json()
    content = seen["body"]["messages"][-1]["content"]
    assert content[1]["image_url"]["url"].startswith("data:image/png;base64,")
    assert reply["reply"] == "That's a polyester label."
