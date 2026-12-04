"""
Eco Report Card: everything we know about one location, in one response.

Each section is fetched independently, so if one free service is slow or
down the rest of the report still works (that section just shows an error).
"""

from __future__ import annotations

import asyncio
from datetime import datetime, timezone

from app.services.aqi_service import get_aqi
from app.services.environment import get_air_forecast, get_soil, get_weather
from app.services.heat_model import heat_for_location


async def _safe(coro, label: str):
    try:
        return {"ok": True, "data": await asyncio.wait_for(coro, timeout=25)}
    except Exception as error:  # noqa: BLE001 - report the problem, keep going
        print(f"[report] {label} failed: {error!r}")
        return {"ok": False, "error": f"{label} is unavailable right now."}


def _clamp(v: float) -> float:
    return max(0.0, min(100.0, v))


def eco_score(air: dict | None, weather: dict | None, heat: dict | None, soil: dict | None) -> dict:
    """
    0-100, higher = healthier. Transparent and simple on purpose:
      Air quality 40%, Heat 30%, Soil 15%, Greenery 15%.
    Missing parts are left out and the weights re-balanced.
    """
    parts: dict[str, tuple[float, float, str]] = {}

    if air:
        aqi = air["aqi"]["value"]
        parts["air"] = (_clamp(100 - aqi / 3), 0.40, f"AQI {aqi} ({air['aqi']['category']})")

    if heat or weather:
        penalty = 0.0
        why = []
        feels = (weather or {}).get("today_feels_max_c") or (weather or {}).get("feels_like_c")
        if feels is not None:
            penalty += max(0.0, feels - 27) * 4
            why.append(f"feels like up to {round(feels)}°C")
        if heat:
            penalty += max(0.0, heat["uhi_c"]) * 8
            why.append(f"heat island +{heat['uhi_c']}°C")
        parts["heat"] = (_clamp(100 - penalty), 0.30, ", ".join(why))

    if soil and soil.get("available"):
        score, why = 100.0, []
        if soil.get("ph") is not None:
            score -= min(60.0, abs(soil["ph"] - 6.8) * 25)
            why.append(f"pH {soil['ph']}")
        if soil.get("organic_carbon_g_kg") is not None:
            soc = soil["organic_carbon_g_kg"]
            score -= 0 if soc >= 15 else (15 - soc) * 3
            why.append(f"organic carbon {soc} g/kg")
        parts["soil"] = (_clamp(score), 0.15, ", ".join(why))

    if heat:
        ndvi = heat["features"]["ndvi"]
        parts["green"] = (_clamp((ndvi - 0.05) / 0.55 * 100), 0.15, f"vegetation index {ndvi:.2f}")

    if not parts:
        return {"score": None, "label": "Not enough data", "parts": {}}

    total_weight = sum(w for _, w, _ in parts.values())
    score = round(sum(v * w for v, w, _ in parts.values()) / total_weight)
    label = "Healthy" if score >= 75 else "Fair" if score >= 50 else "Stressed" if score >= 30 else "Critical"
    return {
        "score": score,
        "label": label,
        "parts": {
            k: {"score": round(v), "weight": round(w / total_weight * 100), "why": why}
            for k, (v, w, why) in parts.items()
        },
    }


def highlights(air, forecast, weather, heat, soil) -> list[str]:
    """Plain-language one-liners, also used by the AI assistant."""
    out = []
    if air:
        a = air["aqi"]
        out.append(f"Air quality right now: AQI {a['value']} ({a['category']}), mainly {a['dominant_pollutant'].upper()}.")
    if forecast and forecast.get("best_time_outdoors"):
        b = forecast["best_time_outdoors"]
        out.append(f"Cleanest time to be outside soon: {b['start'][11:16]}–{b['end'][11:16]} on {b['start'][:10]}.")
    if weather and weather.get("temperature_c") is not None:
        hs = (weather.get("heat_stress") or {}).get("level", "")
        out.append(
            f"Weather: {weather['condition']}, {weather['temperature_c']}°C (feels like {weather['feels_like_c']}°C) – {hs}."
        )
    if heat:
        out.append(
            f"Predicted urban heat island: +{heat['uhi_c']}°C ({heat['level']}), based on {heat['reference_city']['name']}."
        )
    if soil and soil.get("available"):
        bits = [f"pH {soil['ph']} ({soil['ph_label']})" if soil.get("ph") is not None else None,
                f"{soil['texture']} texture" if soil.get("texture") else None,
                f"organic carbon {soil['organic_carbon_label'].lower()}" if soil.get("organic_carbon_label") else None]
        out.append("Soil: " + ", ".join(b for b in bits if b) + ".")
    return out


async def build_report(location: dict) -> dict:
    lat, lon = location["latitude"], location["longitude"]

    weather_r = await _safe(get_weather(lat, lon), "Weather")
    now_local = weather_r["data"]["time"] if weather_r["ok"] else None

    air_r, forecast_r, soil_r = await asyncio.gather(
        _safe(get_aqi(lat, lon), "Air quality"),
        _safe(get_air_forecast(lat, lon, now_local), "Air-quality forecast"),
        _safe(get_soil(lat, lon), "Soil data"),
    )
    try:
        heat = heat_for_location(lat, lon)
        heat_r = {"ok": True, "data": heat}
    except Exception as error:  # noqa: BLE001
        print(f"[report] heat model failed: {error!r}")
        heat_r = {"ok": False, "error": "Heat model is unavailable."}

    data = {k: (r["data"] if r["ok"] else None) for k, r in
            {"air": air_r, "forecast": forecast_r, "weather": weather_r, "soil": soil_r, "heat": heat_r}.items()}

    return {
        "location": location,
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "score": eco_score(data["air"], data["weather"], data["heat"], data["soil"]),
        "highlights": highlights(data["air"], data["forecast"], data["weather"], data["heat"], data["soil"]),
        "air": air_r,
        "air_forecast": forecast_r,
        "weather": weather_r,
        "soil": soil_r,
        "heat": heat_r,
        "sources": [
            "Air quality & weather: Open-Meteo (CAMS / national weather models)",
            "Soil: ISRIC SoilGrids 2.0",
            "Pincodes: India Post directory (data.gov.in, GODL-India)",
            "Heat island: Eco Conscious ML model trained on 6,021 cities",
        ],
    }


def compact_report(report: dict) -> dict:
    """Smaller version for the AI assistant (keeps tokens low)."""
    loc = report["location"]
    def d(key):
        r = report.get(key) or {}
        return r.get("data") if r.get("ok") else None

    air, fc, w, soil, heat = d("air"), d("air_forecast"), d("weather"), d("soil"), d("heat")
    return {
        "place": loc.get("label"),
        "coordinates": [loc.get("latitude"), loc.get("longitude")],
        "location_is_approximate": loc.get("approximate", False),
        "eco_score": report["score"],
        "summary": report["highlights"],
        "aqi_now": air["aqi"] if air else None,
        "aqi_next_days": fc["daily"] if fc else None,
        "best_time_outdoors": fc["best_time_outdoors"] if fc else None,
        "weather_now": {k: w.get(k) for k in ("temperature_c", "feels_like_c", "humidity_pct", "uv_index", "condition", "heat_stress", "rain_last_7_days_mm")} if w else None,
        "weather_next_days": w["forecast"] if w else None,
        "soil_moisture_now": w["soil_now"] if w else None,
        "soil": {k: soil.get(k) for k in ("ph", "ph_label", "organic_carbon_g_kg", "organic_carbon_label", "nitrogen_g_kg", "texture", "clay_pct", "sand_pct", "silt_pct")} if soil and soil.get("available") else None,
        "urban_heat_island": {k: heat.get(k) for k in ("uhi_c", "level", "advice", "reference_city", "confidence")} if heat else None,
        "unavailable": [k for k in ("air", "air_forecast", "weather", "soil", "heat") if not (report.get(k) or {}).get("ok")],
    }
