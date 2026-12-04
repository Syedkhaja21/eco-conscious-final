"""
Build backend/data/pincodes.db from the official India Post pincode directory.

Source: "All India Pincode Directory" (Open Government Data Platform India,
data.gov.in, licensed under GODL-India). Download the CSV with the columns
CircleName, RegionName, DivisionName, OfficeName, Pincode, OfficeType,
Delivery, District, StateName, Latitude, Longitude and run:

    python -m scripts.build_pincode_db path/to/pincode.csv

The raw file contains some bad coordinates (latitude/longitude swapped, or
points far away from their district). They are fixed or dropped here so that
look-ups stay sensible. Pincode coordinates are still approximate: they are
the median position of the post offices that serve the pincode.
"""

import csv
import math
import sqlite3
import statistics
import sys
from collections import defaultdict
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data" / "pincodes.db"

# Rough bounding box of India (incl. islands)
LAT_MIN, LAT_MAX = 6.0, 37.6
LON_MIN, LON_MAX = 68.0, 97.6
MAX_KM_FROM_DISTRICT = 60


def in_india(lat: float, lon: float) -> bool:
    return LAT_MIN <= lat <= LAT_MAX and LON_MIN <= lon <= LON_MAX


def km(a_lat, a_lon, b_lat, b_lon) -> float:
    r = 6371.0
    p1, p2 = math.radians(a_lat), math.radians(b_lat)
    dp, dl = p2 - p1, math.radians(b_lon - a_lon)
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def nice(text: str) -> str:
    """'RANGA REDDY' -> 'Ranga Reddy', 'Gachibowli S.O' stays readable."""
    text = (text or "").strip()
    return text.title() if text.isupper() else text


def to_float(value: str):
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def main(csv_path: str) -> None:
    rows = []
    with open(csv_path, newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            pin = (r.get("Pincode") or "").strip()
            if not (pin.isdigit() and len(pin) == 6) or len(set(pin)) == 1:
                continue  # skip malformed and placeholder codes such as 999999
            lat, lon = to_float(r.get("Latitude")), to_float(r.get("Longitude"))
            if lat is not None and lon is not None and not in_india(lat, lon) and in_india(lon, lat):
                lat, lon = lon, lat  # swapped columns
            if lat is None or lon is None or not in_india(lat, lon):
                lat = lon = None
            rows.append(
                {
                    "pincode": pin,
                    "office": nice(r.get("OfficeName", "")),
                    "type": (r.get("OfficeType") or "").strip(),
                    "district": nice(r.get("District", "")),
                    "state": nice(r.get("StateName", "")),
                    "lat": lat,
                    "lon": lon,
                }
            )

    # District medians, used to reject points that are clearly misplaced
    by_district = defaultdict(list)
    for r in rows:
        if r["lat"] is not None:
            by_district[(r["state"], r["district"])].append((r["lat"], r["lon"]))
    district_centre = {
        k: (statistics.median(p[0] for p in v), statistics.median(p[1] for p in v))
        for k, v in by_district.items()
    }

    dropped = 0
    for r in rows:
        centre = district_centre.get((r["state"], r["district"]))
        if r["lat"] is not None and centre and km(r["lat"], r["lon"], *centre) > MAX_KM_FROM_DISTRICT:
            r["lat"] = r["lon"] = None
            dropped += 1

    by_pin = defaultdict(list)
    for r in rows:
        by_pin[r["pincode"]].append(r)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    if OUT.exists():
        OUT.unlink()
    con = sqlite3.connect(OUT)
    con.executescript(
        """
        CREATE TABLE pincodes (
            pincode TEXT PRIMARY KEY,
            district TEXT, state TEXT,
            lat REAL, lon REAL,
            precise INTEGER,          -- 1 = from post offices, 0 = district centre
            office_count INTEGER
        );
        CREATE TABLE offices (
            pincode TEXT, name TEXT, type TEXT, lat REAL, lon REAL
        );
        CREATE INDEX idx_offices_pin ON offices(pincode);
        """
    )

    for pin, offices in by_pin.items():
        first = offices[0]
        pts = [(o["lat"], o["lon"]) for o in offices if o["lat"] is not None]
        if pts:
            lat = statistics.median(p[0] for p in pts)
            lon = statistics.median(p[1] for p in pts)
            precise = 1
        else:
            centre = district_centre.get((first["state"], first["district"]))
            lat, lon = centre if centre else (None, None)
            precise = 0
        con.execute(
            "INSERT INTO pincodes VALUES (?,?,?,?,?,?,?)",
            (pin, first["district"], first["state"], lat, lon, precise, len(offices)),
        )
        con.executemany(
            "INSERT INTO offices VALUES (?,?,?,?,?)",
            [(pin, o["office"], o["type"], o["lat"], o["lon"]) for o in offices],
        )

    con.commit()
    con.execute("VACUUM")
    con.close()
    print(f"✅ {len(by_pin):,} pincodes, {len(rows):,} post offices -> {OUT}")
    print(f"   {dropped:,} misplaced office coordinates ignored")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python -m scripts.build_pincode_db path/to/pincode.csv")
    main(sys.argv[1])
