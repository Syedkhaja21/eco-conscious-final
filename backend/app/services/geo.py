"""
Location engine: turn what the user typed (pincode, coordinates or a place
name) or their GPS position into a location the rest of the app can use.

* Indian pincodes come from the bundled database backend/data/pincodes.db
  (official India Post directory, see scripts/build_pincode_db.py).
* Place names use the Open-Meteo geocoding API (free, no key).
* Reverse look-ups (coordinates -> nearest pincode / city) are done locally.
"""

from __future__ import annotations

import json
import math
import re
import sqlite3
from functools import lru_cache
from pathlib import Path

import httpx

APP_DIR = Path(__file__).resolve().parent.parent
PINCODE_DB = APP_DIR.parent / "data" / "pincodes.db"
HEAT_CITIES = APP_DIR / "ml" / "heat_cities.json"
GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"

PINCODE_RE = re.compile(r"^\s*([1-9]\d{2})\s?(\d{3})\s*$")
COORDS_RE = re.compile(
    r"^\s*(?P<lat>[-+]?\d{1,2}(?:\.\d+)?)\s*°?\s*(?P<ns>[NS])?\s*[,;\s]\s*"
    r"(?P<lon>[-+]?\d{1,3}(?:\.\d+)?)\s*°?\s*(?P<ew>[EW])?\s*$",
    re.IGNORECASE,
)


class LocationError(ValueError):
    """Raised when a query cannot be understood or found."""


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(min(1.0, h)))


def validate_coords(lat: float, lon: float) -> None:
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        raise LocationError("Latitude must be between -90 and 90 and longitude between -180 and 180.")


def parse_query(query: str) -> tuple[str, object]:
    """Return ("pincode", "500032"), ("coords", (lat, lon)) or ("place", text)."""
    text = (query or "").strip()
    if not text:
        raise LocationError("Type a pincode, coordinates or a place name.")

    m = PINCODE_RE.match(text)
    if m:
        return "pincode", m.group(1) + m.group(2)

    m = COORDS_RE.match(text)
    if m:
        lat, lon = float(m.group("lat")), float(m.group("lon"))
        if (m.group("ns") or "").upper() == "S":
            lat = -abs(lat)
        if (m.group("ew") or "").upper() == "W":
            lon = -abs(lon)
        validate_coords(lat, lon)
        return "coords", (lat, lon)

    if text.isdigit():
        raise LocationError("An Indian pincode has exactly 6 digits, e.g. 500032.")
    return "place", text


# ---------------------------------------------------------------------------
# Pincode database
# ---------------------------------------------------------------------------

def _connect() -> sqlite3.Connection:
    if not PINCODE_DB.exists():
        raise LocationError("Pincode database is missing (backend/data/pincodes.db).")
    con = sqlite3.connect(f"file:{PINCODE_DB}?mode=ro", uri=True, check_same_thread=False)
    con.row_factory = sqlite3.Row
    return con


def lookup_pincode(pincode: str) -> dict | None:
    with _connect() as con:
        row = con.execute("SELECT * FROM pincodes WHERE pincode = ?", (pincode,)).fetchone()
        if not row:
            return None
        offices = con.execute(
            "SELECT name, type, lat, lon FROM offices WHERE pincode = ? ORDER BY name", (pincode,)
        ).fetchall()
    return {
        "pincode": row["pincode"],
        "district": row["district"],
        "state": row["state"],
        "latitude": row["lat"],
        "longitude": row["lon"],
        "precise": bool(row["precise"]),
        "offices": [
            {"name": o["name"], "type": o["type"], "latitude": o["lat"], "longitude": o["lon"]}
            for o in offices
        ],
    }


@lru_cache(maxsize=1)
def _pincode_points() -> list[tuple[float, float, str, str, str]]:
    with _connect() as con:
        rows = con.execute(
            "SELECT lat, lon, pincode, district, state FROM pincodes WHERE lat IS NOT NULL AND precise = 1"
        ).fetchall()
    return [(r[0], r[1], r[2], r[3], r[4]) for r in rows]


def nearest_pincode(lat: float, lon: float, max_km: float = 30) -> dict | None:
    """Closest pincode centre to a point (India only)."""
    if not (5 <= lat <= 38 and 67 <= lon <= 98):
        return None
    best, best_d = None, max_km
    for plat, plon, pin, district, state in _pincode_points():
        if abs(plat - lat) > 0.5 or abs(plon - lon) > 0.5:
            continue
        d = haversine_km(lat, lon, plat, plon)
        if d < best_d:
            best, best_d = (pin, district, state), d
    if not best:
        return None
    return {"pincode": best[0], "district": best[1], "state": best[2], "distance_km": round(best_d, 1)}


# ---------------------------------------------------------------------------
# Reference cities (from the ML dataset)
# ---------------------------------------------------------------------------

@lru_cache(maxsize=1)
def heat_cities() -> list[dict]:
    return json.loads(HEAT_CITIES.read_text(encoding="utf-8"))


def nearest_cities(lat: float, lon: float, count: int = 5) -> list[dict]:
    scored = []
    for c in heat_cities():
        if abs(c["la"] - lat) > 6:
            continue
        scored.append((haversine_km(lat, lon, c["la"], c["lo"]), c))
    if len(scored) < count:
        scored = [(haversine_km(lat, lon, c["la"], c["lo"]), c) for c in heat_cities()]
    scored.sort(key=lambda x: x[0])
    return [{**c, "distance_km": round(d, 1)} for d, c in scored[:count]]


def nearest_city(lat: float, lon: float) -> dict:
    best, best_d = None, float("inf")
    for c in heat_cities():
        if abs(c["la"] - lat) > 8 and best is not None:
            continue
        d = haversine_km(lat, lon, c["la"], c["lo"])
        if d < best_d:
            best, best_d = c, d
    return {**best, "distance_km": round(best_d, 1)}


# ---------------------------------------------------------------------------
# Place-name geocoding
# ---------------------------------------------------------------------------

async def geocode_places(name: str, count: int = 5) -> list[dict]:
    params = {"name": name, "count": count, "language": "en", "format": "json"}
    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.get(GEOCODING_URL, params=params)
        response.raise_for_status()
        data = response.json()
    results = []
    for r in data.get("results") or []:
        parts = [r.get("name"), r.get("admin1"), r.get("country")]
        results.append(
            {
                "kind": "place",
                "label": ", ".join(dict.fromkeys(p for p in parts if p)),
                "name": r.get("name"),
                "region": r.get("admin1"),
                "country": r.get("country"),
                "latitude": r.get("latitude"),
                "longitude": r.get("longitude"),
                "approximate": False,
            }
        )
    return results


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def describe_point(lat: float, lon: float, kind: str = "coords") -> dict:
    """Location dict for raw coordinates, labelled with the nearest pincode/city."""
    validate_coords(lat, lon)
    near_pin = nearest_pincode(lat, lon)
    city = nearest_city(lat, lon)
    if near_pin:
        label = f"Near {near_pin['pincode']}, {near_pin['district']}, {near_pin['state']}"
    elif city["distance_km"] <= 60:
        label = f"Near {city['c']}, {city['n']}"
    else:
        label = f"{lat:.4f}, {lon:.4f}"
    return {
        "kind": kind,
        "label": label,
        "latitude": round(lat, 5),
        "longitude": round(lon, 5),
        "pincode": near_pin["pincode"] if near_pin else None,
        "district": near_pin["district"] if near_pin else None,
        "state": near_pin["state"] if near_pin else None,
        "country": "India" if near_pin else city["n"] if city["distance_km"] <= 60 else None,
        "approximate": False,
    }


def pincode_location(info: dict, office: str | None = None) -> dict:
    lat, lon = info["latitude"], info["longitude"]
    chosen = None
    if office:
        chosen = next(
            (o for o in info["offices"] if o["name"].lower() == office.lower() and o["latitude"] is not None),
            None,
        )
        if chosen:
            lat, lon = chosen["latitude"], chosen["longitude"]
    if lat is None:
        raise LocationError(f"No coordinates are available for pincode {info['pincode']}.")
    area = chosen["name"] if chosen else None
    label = f"{info['pincode']} · {area + ', ' if area else ''}{info['district']}, {info['state']}"
    return {
        "kind": "pincode",
        "label": label,
        "latitude": round(lat, 5),
        "longitude": round(lon, 5),
        "pincode": info["pincode"],
        "district": info["district"],
        "state": info["state"],
        "country": "India",
        "area": area,
        "offices": [o["name"] for o in info["offices"] if o["latitude"] is not None][:40],
        "approximate": True,
        "note": (
            "Pincode locations are approximate (based on post office records). "
            "Use 'My location' or the map for exact readings."
        ),
    }


async def search_locations(query: str) -> list[dict]:
    """All matching locations for a search box (best first)."""
    kind, value = parse_query(query)
    if kind == "pincode":
        info = lookup_pincode(value)
        if not info:
            raise LocationError(f"Pincode {value} was not found in the India Post directory.")
        return [pincode_location(info)]
    if kind == "coords":
        lat, lon = value
        return [describe_point(lat, lon)]
    results = await geocode_places(value)
    if not results:
        raise LocationError(f"No place called '{value}' was found. Try a pincode or coordinates.")
    return results


async def resolve_location(
    query: str | None = None,
    lat: float | None = None,
    lon: float | None = None,
    office: str | None = None,
) -> dict:
    """Exactly one location (the best match)."""
    if lat is not None and lon is not None:
        return describe_point(lat, lon, kind="gps" if not query else "coords")
    if not query:
        raise LocationError("Provide a pincode, coordinates, a place name or lat/lon.")
    kind, value = parse_query(query)
    if kind == "pincode":
        info = lookup_pincode(value)
        if not info:
            raise LocationError(f"Pincode {value} was not found in the India Post directory.")
        return pincode_location(info, office)
    results = await search_locations(query)
    return results[0]
