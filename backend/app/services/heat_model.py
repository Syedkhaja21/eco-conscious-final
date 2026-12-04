"""
Urban heat island (UHI) predictions from the model trained in
ml/train_heat_model.py.

The model is stored as plain JSON (backend/app/ml/heat_model.json) and
evaluated here in pure Python, so the backend does not need scikit-learn.

For any point on Earth we take the land features (vegetation, built-up area,
elevation, surface temperature) of the nearest city in the training dataset
and the point's own latitude/longitude. The "what-if" simulator changes the
built-up area and vegetation and predicts again.
"""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

from app.services.geo import nearest_cities, nearest_city

MODEL_PATH = Path(__file__).resolve().parent.parent / "ml" / "heat_model.json"

# City key in heat_cities.json -> model feature name
CITY_FEATURES = {"v": "ndvi", "b": "built_up", "e": "elevation", "t": "lst"}


@lru_cache(maxsize=1)
def model() -> dict:
    return json.loads(MODEL_PATH.read_text(encoding="utf-8"))


def predict(features: dict) -> float:
    m = model()
    x = [float(features[f]) for f in m["features"]]
    total = m["init"]
    lr = m["learning_rate"]
    for t in m["trees"]:
        left, right, feat, thr, val = t["left"], t["right"], t["feature"], t["threshold"], t["value"]
        node = 0
        while left[node] != -1:
            node = left[node] if x[feat[node]] <= thr[node] else right[node]
        total += lr * val[node]
    return total


def risk_level(uhi: float) -> dict:
    if uhi < 1:
        return {"level": "Low", "color": "green", "advice": "The city is only slightly warmer than its surroundings."}
    if uhi < 2.5:
        return {"level": "Moderate", "color": "yellow", "advice": "Noticeably warmer than the countryside, especially at night."}
    if uhi < 4:
        return {"level": "High", "color": "orange", "advice": "Strong heat island: shade, trees and cool roofs make a real difference."}
    return {"level": "Very high", "color": "red", "advice": "Extreme heat island: heat-action plans and cooling spaces are important."}


def clamp(value: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, value))


def heat_for_location(lat: float, lon: float, built_up: float | None = None, ndvi: float | None = None) -> dict:
    city = nearest_city(lat, lon)
    base = {name: city[key] for key, name in CITY_FEATURES.items()}
    base.update({"latitude": lat, "longitude": lon})

    baseline = predict(base)
    result = {
        "uhi_c": round(baseline, 2),
        **risk_level(baseline),
        "reference_city": {
            "name": city["c"],
            "country": city["n"],
            "distance_km": city["distance_km"],
            "measured_uhi_c": city["u"],
        },
        "features": {k: round(v, 3) for k, v in base.items()},
        "confidence": "good" if city["distance_km"] <= 50 else "fair" if city["distance_km"] <= 250 else "low",
        "nearby_cities": [
            {"name": c["c"], "country": c["n"], "measured_uhi_c": c["u"], "distance_km": c["distance_km"]}
            for c in nearest_cities(lat, lon, 6)
        ],
        "model": model_summary(),
    }

    if built_up is not None or ndvi is not None:
        ranges = model()["feature_ranges"]
        scenario = dict(base)
        if built_up is not None:
            scenario["built_up"] = clamp(built_up, 0, 100)
        if ndvi is not None:
            scenario["ndvi"] = clamp(ndvi, -0.1, 0.9)
        predicted = predict(scenario)
        outside = [
            f for f in ("built_up", "ndvi")
            if not ranges[f]["min"] <= scenario[f] <= ranges[f]["max"]
        ]
        result["scenario"] = {
            "features": {k: round(scenario[k], 3) for k in ("built_up", "ndvi")},
            "uhi_c": round(predicted, 2),
            "change_c": round(predicted - baseline, 2),
            **risk_level(predicted),
            "outside_training_range": outside,
        }
    return result


def model_summary() -> dict:
    m = model()
    return {
        "version": m["version"],
        "metrics": m["metrics"],
        "feature_importance": m["feature_importance"],
        "feature_labels": m["feature_labels"],
        "feature_ranges": m["feature_ranges"],
    }
