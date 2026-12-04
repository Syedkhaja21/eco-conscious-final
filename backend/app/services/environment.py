"""
Live environmental data for a point:

* weather + soil moisture/temperature  -> Open-Meteo Forecast API (free, no key)
* air-quality forecast                  -> Open-Meteo Air Quality API (free, no key)
* soil properties (pH, carbon, texture) -> ISRIC SoilGrids (free, no key)

Results are cached in memory for a while so repeated searches are instant
and the free services are not hammered.
"""

from __future__ import annotations

import asyncio
import time
from collections import defaultdict
from datetime import datetime
from typing import Any, Awaitable, Callable

import httpx

from app.services.aqi import calculate_overall_aqi, calculate_pollutant_sub_index, get_aqi_category

FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
AIR_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
SOILGRIDS_URL = "https://rest.isric.org/soilgrids/v2.0/properties/query"

# ---------------------------------------------------------------------------
# Tiny in-memory cache
# ---------------------------------------------------------------------------

_cache: dict[tuple, tuple[float, Any]] = {}
_locks: dict[tuple, asyncio.Lock] = defaultdict(asyncio.Lock)


async def cached(key: tuple, ttl: float, fetch: Callable[[], Awaitable[Any]]) -> Any:
    now = time.monotonic()
    hit = _cache.get(key)
    if hit and now - hit[0] < ttl:
        return hit[1]
    async with _locks[key]:
        hit = _cache.get(key)
        if hit and time.monotonic() - hit[0] < ttl:
            return hit[1]
        value = await fetch()
        _cache[key] = (time.monotonic(), value)
        if len(_cache) > 500:  # keep memory small
            for old in sorted(_cache, key=lambda k: _cache[k][0])[:100]:
                _cache.pop(old, None)
        return value


def _key(name: str, lat: float, lon: float) -> tuple:
    return (name, round(lat, 3), round(lon, 3))


async def _get_json(url: str, params: dict, timeout: float = 15.0) -> dict:
    async with httpx.AsyncClient(timeout=timeout, headers={"User-Agent": "EcoConscious/1.0 (college project)"}) as c:
        response = await c.get(url, params=params)
        response.raise_for_status()
        return response.json()


# ---------------------------------------------------------------------------
# Weather + soil moisture
# ---------------------------------------------------------------------------

WEATHER_CODES = {
    0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
    45: "Fog", 48: "Rime fog", 51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle",
    56: "Freezing drizzle", 57: "Freezing drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain",
    66: "Freezing rain", 67: "Freezing rain", 71: "Light snow", 73: "Snow", 75: "Heavy snow",
    77: "Snow grains", 80: "Rain showers", 81: "Rain showers", 82: "Violent rain showers",
    85: "Snow showers", 86: "Snow showers", 95: "Thunderstorm", 96: "Thunderstorm with hail",
    99: "Thunderstorm with hail",
}


def heat_stress(apparent_c: float | None) -> dict | None:
    """Heat-index style bands (based on the US NWS heat index categories)."""
    if apparent_c is None:
        return None
    if apparent_c < 27:
        return {"level": "Comfortable", "color": "green"}
    if apparent_c < 32:
        return {"level": "Caution", "color": "yellow"}
    if apparent_c < 39:
        return {"level": "Extreme caution", "color": "orange"}
    if apparent_c < 51:
        return {"level": "Danger", "color": "red"}
    return {"level": "Extreme danger", "color": "purple"}


def uv_band(uv: float | None) -> str | None:
    if uv is None:
        return None
    if uv < 3:
        return "Low"
    if uv < 6:
        return "Moderate"
    if uv < 8:
        return "High"
    if uv < 11:
        return "Very high"
    return "Extreme"


def _hour_index(times: list[str], current_time: str | None) -> int:
    if not times:
        return 0
    if current_time:
        prefix = current_time[:13]  # YYYY-MM-DDTHH
        for i, t in enumerate(times):
            if t.startswith(prefix):
                return i
    return min(len(times) - 1, 0)


def parse_weather(data: dict) -> dict:
    cur = data.get("current") or {}
    hourly = data.get("hourly") or {}
    daily = data.get("daily") or {}
    i = _hour_index(hourly.get("time") or [], cur.get("time"))

    def at(name: str):
        values = hourly.get(name) or []
        return values[i] if i < len(values) else None

    days = []
    today = (cur.get("time") or "")[:10]
    for j, day in enumerate(daily.get("time") or []):
        entry = {
            "date": day,
            "max_c": (daily.get("temperature_2m_max") or [None])[j],
            "min_c": (daily.get("temperature_2m_min") or [None])[j],
            "feels_max_c": (daily.get("apparent_temperature_max") or [None])[j],
            "rain_mm": (daily.get("precipitation_sum") or [None])[j],
            "uv_max": (daily.get("uv_index_max") or [None])[j],
        }
        entry["past"] = bool(today) and day < today
        days.append(entry)

    times = hourly.get("time") or []
    temps = hourly.get("temperature_2m") or []
    feels = hourly.get("apparent_temperature") or []
    next_24h = [
        {"time": times[k], "temp_c": temps[k] if k < len(temps) else None, "feels_c": feels[k] if k < len(feels) else None}
        for k in range(i, min(len(times), i + 24))
    ]

    past = [d for d in days if d["past"]]
    upcoming = [d for d in days if not d["past"]]
    rain_7 = sum(d["rain_mm"] or 0 for d in past[-7:]) if past else None
    moisture = at("soil_moisture_0_to_1cm")

    return {
        "time": cur.get("time"),
        "timezone": data.get("timezone"),
        "temperature_c": cur.get("temperature_2m"),
        "feels_like_c": cur.get("apparent_temperature"),
        "humidity_pct": cur.get("relative_humidity_2m"),
        "wind_kmh": cur.get("wind_speed_10m"),
        "precipitation_mm": cur.get("precipitation"),
        "uv_index": cur.get("uv_index"),
        "uv_band": uv_band(cur.get("uv_index")),
        "condition": WEATHER_CODES.get(cur.get("weather_code"), "—"),
        "is_day": bool(cur.get("is_day", 1)),
        "heat_stress": heat_stress(cur.get("apparent_temperature")),
        "today_feels_max_c": upcoming[0]["feels_max_c"] if upcoming else None,
        "forecast": upcoming,
        "next_24h": next_24h,
        "rain_last_7_days_mm": round(rain_7, 1) if rain_7 is not None else None,
        "soil_now": {
            "temperature_surface_c": at("soil_temperature_0cm"),
            "moisture_surface_m3m3": moisture,
            "moisture_root_m3m3": at("soil_moisture_3_to_9cm"),
            "moisture_level": moisture_level(moisture),
        },
    }


def moisture_level(m: float | None) -> str | None:
    if m is None:
        return None
    if m < 0.1:
        return "Very dry"
    if m < 0.2:
        return "Dry"
    if m < 0.35:
        return "Moist"
    return "Wet"


async def get_weather(lat: float, lon: float) -> dict:
    async def fetch():
        data = await _get_json(
            FORECAST_URL,
            {
                "latitude": lat,
                "longitude": lon,
                "current": "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,"
                "weather_code,wind_speed_10m,uv_index,is_day",
                "hourly": "temperature_2m,apparent_temperature,soil_temperature_0cm,soil_moisture_0_to_1cm,"
                "soil_moisture_3_to_9cm",
                "daily": "temperature_2m_max,temperature_2m_min,apparent_temperature_max,"
                "precipitation_sum,uv_index_max",
                "past_days": 7,
                "forecast_days": 5,
                "timezone": "auto",
            },
        )
        return parse_weather(data)

    return await cached(_key("weather", lat, lon), 15 * 60, fetch)


# ---------------------------------------------------------------------------
# Air-quality forecast (CPCB AQI)
# ---------------------------------------------------------------------------

POLLUTANTS = {
    "pm10": "pm10",
    "pm2_5": "pm25",
    "nitrogen_dioxide": "no2",
    "sulphur_dioxide": "so2",
    "ozone": "o3",
    "carbon_monoxide": "co",
}


def _mean(values: list) -> float | None:
    v = [x for x in values if x is not None]
    return sum(v) / len(v) if v else None


def _max_rolling_mean(values: list, window: int) -> float | None:
    v = [x for x in values if x is not None]
    if not v:
        return None
    if len(v) <= window:
        return sum(v) / len(v)
    return max(sum(v[i:i + window]) / window for i in range(len(v) - window + 1))


def parse_air_forecast(data: dict, now_local: str | None = None) -> dict:
    hourly = data.get("hourly") or {}
    times: list[str] = hourly.get("time") or []
    series = {short: hourly.get(name) or [None] * len(times) for name, short in POLLUTANTS.items()}

    # Daily CPCB AQI (24h means; 8h max for ozone and CO)
    by_day: dict[str, list[int]] = defaultdict(list)
    for i, t in enumerate(times):
        by_day[t[:10]].append(i)

    today = (now_local or datetime.now().strftime("%Y-%m-%dT%H:%M"))[:10]
    daily = []
    for day, idx in sorted(by_day.items()):
        if day < today or len(idx) < 18:
            continue
        conc = {}
        for short, values in series.items():
            vals = [values[i] for i in idx]
            conc[short] = _max_rolling_mean(vals, 8) if short in ("o3", "co") else _mean(vals)
        if conc.get("co") is not None:
            conc["co"] = conc["co"] / 1000  # µg/m³ -> mg/m³
        try:
            aqi = calculate_overall_aqi(conc)
        except ValueError:
            continue
        daily.append(
            {
                "date": day,
                "aqi": aqi["value"],
                "category": aqi["category"],
                "dominant_pollutant": aqi["dominant_pollutant"],
            }
        )

    # Hourly "instant" pollution index for the next 48 hours (PM2.5/PM10)
    now_prefix = (now_local or "")[:13]
    start = next((i for i, t in enumerate(times) if now_prefix and t.startswith(now_prefix)), None)
    if start is None:
        start = next((i for i, t in enumerate(times) if t[:10] >= today), 0)
    hours = []
    for i in range(start, min(len(times), start + 48)):
        pm25, pm10 = series["pm25"][i], series["pm10"][i]
        subs = [s for s in (calculate_pollutant_sub_index("pm25", pm25), calculate_pollutant_sub_index("pm10", pm10)) if s is not None]
        if not subs:
            continue
        index = max(subs)
        hours.append({"time": times[i], "index": index, "category": get_aqi_category(index), "pm25": pm25, "pm10": pm10})

    return {"daily": daily, "hourly": hours, "best_time_outdoors": best_window(hours)}


def best_window(hours: list[dict], length: int = 3) -> dict | None:
    """Cleanest 3-hour daytime window (06:00-21:00) in the next 48 hours."""
    best = None
    for i in range(len(hours) - length + 1):
        window = hours[i:i + length]
        hour = int(window[0]["time"][11:13])
        if hour < 6 or hour + length > 21:
            continue
        avg = sum(h["index"] for h in window) / length
        if best is None or avg < best["index"]:
            best = {"start": window[0]["time"], "end": window[-1]["time"], "index": round(avg)}
    if best:
        best["category"] = get_aqi_category(best["index"])
    return best


async def get_air_forecast(lat: float, lon: float, now_local: str | None = None) -> dict:
    async def fetch():
        data = await _get_json(
            AIR_URL,
            {
                "latitude": lat,
                "longitude": lon,
                "hourly": ",".join(POLLUTANTS),
                "past_days": 1,
                "forecast_days": 5,
                "timezone": "auto",
                "domains": "cams_global",
            },
        )
        return data

    data = await cached(_key("air-forecast", lat, lon), 30 * 60, fetch)
    return parse_air_forecast(data, now_local)


# ---------------------------------------------------------------------------
# Soil properties (SoilGrids)
# ---------------------------------------------------------------------------

SOIL_PROPERTIES = ["phh2o", "soc", "clay", "sand", "silt", "nitrogen"]


def soil_texture(sand: float, silt: float, clay: float) -> str:
    """USDA soil texture class from % sand / silt / clay."""
    if silt + 1.5 * clay < 15:
        return "Sand"
    if silt + 1.5 * clay < 30:
        return "Loamy sand"
    if (7 <= clay < 20 and sand > 52 and silt + 2 * clay >= 30) or (clay < 7 and silt < 50 and silt + 2 * clay >= 30):
        return "Sandy loam"
    if 7 <= clay < 27 and 28 <= silt < 50 and sand <= 52:
        return "Loam"
    if (silt >= 50 and 12 <= clay < 27) or (50 <= silt < 80 and clay < 12):
        return "Silt loam"
    if silt >= 80 and clay < 12:
        return "Silt"
    if 20 <= clay < 35 and silt < 28 and sand > 45:
        return "Sandy clay loam"
    if 27 <= clay < 40 and 20 < sand <= 45:
        return "Clay loam"
    if 27 <= clay < 40 and sand <= 20:
        return "Silty clay loam"
    if clay >= 35 and sand > 45:
        return "Sandy clay"
    if clay >= 40 and silt >= 40:
        return "Silty clay"
    return "Clay"


def parse_soilgrids(data: dict) -> dict:
    values: dict[str, float | None] = {}
    units: dict[str, str] = {}
    for layer in (data.get("properties") or {}).get("layers") or []:
        name = layer.get("name")
        unit = layer.get("unit_measure") or {}
        factor = unit.get("d_factor") or 1
        depth = (layer.get("depths") or [{}])[0]
        mean = (depth.get("values") or {}).get("mean")
        values[name] = round(mean / factor, 2) if mean is not None else None
        units[name] = unit.get("target_units", "")

    ph, soc = values.get("phh2o"), values.get("soc")
    clay, sand, silt = values.get("clay"), values.get("sand"), values.get("silt")
    texture = None
    if None not in (clay, sand, silt):
        total = clay + sand + silt
        if total > 0:
            texture = soil_texture(sand * 100 / total, silt * 100 / total, clay * 100 / total)

    available = any(v is not None for v in values.values())
    return {
        "available": available,
        "depth": "0-5 cm",
        "ph": ph,
        "ph_label": ph_label(ph),
        "organic_carbon_g_kg": soc,
        "organic_carbon_label": carbon_label(soc),
        "nitrogen_g_kg": values.get("nitrogen"),
        "clay_pct": clay,
        "sand_pct": sand,
        "silt_pct": silt,
        "texture": texture,
        "units": units,
        "note": None if available else "No soil data here (water, rock or dense city area).",
    }


def ph_label(ph: float | None) -> str | None:
    if ph is None:
        return None
    if ph < 5.5:
        return "Strongly acidic"
    if ph < 6.5:
        return "Slightly acidic"
    if ph <= 7.5:
        return "Neutral (ideal)"
    if ph <= 8.5:
        return "Alkaline"
    return "Strongly alkaline"


def carbon_label(soc: float | None) -> str | None:
    if soc is None:
        return None
    if soc < 5:
        return "Low (needs organic matter)"
    if soc < 10:
        return "Fair"
    if soc < 20:
        return "Good"
    return "Very good"


async def get_soil(lat: float, lon: float) -> dict:
    async def fetch():
        data = await _get_json(
            SOILGRIDS_URL,
            {
                "lat": lat,
                "lon": lon,
                "property": SOIL_PROPERTIES,
                "depth": "0-5cm",
                "value": "mean",
            },
            timeout=20.0,
        )
        return parse_soilgrids(data)

    return await cached(_key("soil", lat, lon), 24 * 3600, fetch)
