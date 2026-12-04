"""
Shared test setup: a throw-away database, a clean AI configuration and mocked
external services (Open-Meteo, SoilGrids, local AI servers). No internet needed.
"""

import json
import os
import re
import tempfile
from datetime import datetime, timedelta

import httpx
import pytest
import respx

# Use a throw-away database and a clean AI configuration for the tests
_tmp = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"
for key in ["GEMINI_API_KEY", "OPENROUTER_API_KEY", "NVIDIA_API_KEY", "AI_PROVIDER", "ADMIN_KEY", "SMTP_HOST", "SMTP_FROM"]:
    os.environ[key] = ""
os.environ["OMNIROUTE_BASE_URL"] = "http://omniroute.test/v1"
os.environ["OLLAMA_BASE_URL"] = "http://ollama.test/v1"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.services import environment  # noqa: E402
from app.ai import providers  # noqa: E402
from app.services import auth  # noqa: E402

client = TestClient(app)


@pytest.fixture
def api():
    return client


# ---------------------------------------------------------------------------
# Fake external data
# ---------------------------------------------------------------------------

def _hours(days_back=1, days=6):
    start = (datetime.now() - timedelta(days=days_back)).replace(hour=0, minute=0, second=0, microsecond=0)
    return [(start + timedelta(hours=h)).strftime("%Y-%m-%dT%H:00") for h in range(24 * days)]


def fake_air(request):
    times = _hours()
    n = len(times)
    hourly = {
        "time": times,
        "pm10": [80 + (i % 24) for i in range(n)],
        "pm2_5": [40 + (i % 24) for i in range(n)],
        "nitrogen_dioxide": [20.0] * n,
        "sulphur_dioxide": [5.0] * n,
        "ozone": [60.0] * n,
        "carbon_monoxide": [400.0] * n,
    }
    return httpx.Response(200, json={"timezone": "Asia/Kolkata", "hourly": hourly})


def fake_forecast(request):
    times = _hours(days_back=7, days=12)
    now = datetime.now().strftime("%Y-%m-%dT%H:%M")
    days = sorted({t[:10] for t in times})
    return httpx.Response(
        200,
        json={
            "timezone": "Asia/Kolkata",
            "current": {
                "time": now, "temperature_2m": 31.2, "relative_humidity_2m": 40, "apparent_temperature": 33.0,
                "precipitation": 0, "weather_code": 2, "wind_speed_10m": 9.5, "uv_index": 7.2, "is_day": 1,
            },
            "hourly": {
                "time": times,
                "temperature_2m": [24 + 8 * ((i % 24) / 23) for i in range(len(times))],
                "apparent_temperature": [25 + 10 * ((i % 24) / 23) for i in range(len(times))],
                "soil_temperature_0cm": [30.0] * len(times),
                "soil_moisture_0_to_1cm": [0.18] * len(times),
                "soil_moisture_3_to_9cm": [0.22] * len(times),
            },
            "daily": {
                "time": days,
                "temperature_2m_max": [34.0] * len(days),
                "temperature_2m_min": [21.0] * len(days),
                "apparent_temperature_max": [36.0] * len(days),
                "precipitation_sum": [1.5] * len(days),
                "uv_index_max": [8.0] * len(days),
            },
        },
    )


def fake_soil(request):
    def layer(name, mean, factor, unit):
        return {"name": name, "unit_measure": {"d_factor": factor, "target_units": unit},
                "depths": [{"label": "0-5cm", "values": {"mean": mean}}]}
    return httpx.Response(200, json={"type": "Feature", "properties": {"layers": [
        layer("phh2o", 72, 10, "-"), layer("soc", 85, 10, "g/kg"), layer("clay", 350, 10, "%"),
        layer("sand", 400, 10, "%"), layer("silt", 250, 10, "%"), layer("nitrogen", 120, 100, "g/kg"),
    ]}})


def fake_geocode(request):
    return httpx.Response(200, json={"results": [
        {"name": "Hyderabad", "admin1": "Telangana", "country": "India", "latitude": 17.384, "longitude": 78.456},
    ]})


@pytest.fixture(autouse=True)
def mocked_services():
    environment._cache.clear()
    providers._status_cache.clear()
    auth._failed.clear()
    with respx.mock(assert_all_called=False) as router:
        router.get("https://air-quality-api.open-meteo.com/v1/air-quality").mock(side_effect=fake_air)
        router.get("https://api.open-meteo.com/v1/forecast").mock(side_effect=fake_forecast)
        router.get(url__startswith="https://rest.isric.org/soilgrids").mock(side_effect=fake_soil)
        router.get("https://geocoding-api.open-meteo.com/v1/search").mock(side_effect=fake_geocode)
        # local AI providers are "not running" unless a test says otherwise
        router.get("http://omniroute.test/v1/models").mock(side_effect=httpx.ConnectError("off"))
        router.get("http://ollama.test/v1/models").mock(side_effect=httpx.ConnectError("off"))
        yield router


