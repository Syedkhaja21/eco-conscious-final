"""
Train the Eco Conscious urban-heat-island (UHI) model.

Input : ml/data/processed/heat_dataset_v4.csv  (~6,000 cities)
Target: uhi  - urban heat island intensity in °C (city minus surroundings)
Model : scikit-learn GradientBoostingRegressor

Outputs
  backend/app/ml/heat_model.json      model as plain JSON (the backend runs it
                                       in pure Python, no scikit-learn needed)
  frontend/public/data/heat-cities.json  compact city list for the globe / map
  backend/app/ml/heat_cities.json         same list, used to find the nearest city
  ml/reports/metrics.json             cross-validated accuracy + importances

Run from the project root:
    pip install -r ml/requirements.txt
    python ml/train_heat_model.py
"""

import json
from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import KFold, cross_val_predict

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "ml" / "data" / "processed" / "heat_dataset_v4.csv"
MODEL_OUT = ROOT / "backend" / "app" / "ml" / "heat_model.json"
CITIES_OUT = ROOT / "frontend" / "public" / "data" / "heat-cities.json"
CITIES_BACKEND = ROOT / "backend" / "app" / "ml" / "heat_cities.json"
REPORT_OUT = ROOT / "ml" / "reports" / "metrics.json"

FEATURES = ["ndvi", "built_up", "elevation", "lst", "latitude", "longitude"]
TARGET = "uhi"
PARAMS = dict(n_estimators=400, max_depth=4, learning_rate=0.04, subsample=0.8, random_state=0)

# A few dataset names are run together or carry municipal suffixes.
CITY_NAME_FIXES = {
    "HYDERABADMCORP": "Hyderabad",
    "DELHIMUNICIPALCORPORATION": "Delhi",
    "MEXICOCITY": "Mexico City",
    "YANGONCITY": "Yangon",
    "CITYOFTHEDALLES": "The Dalles",
    "RAJAPALAIYAMCITY": "Rajapalaiyam",
    "ABUROAD": "Abu Road",
}

FEATURE_LABELS = {
    "ndvi": "Vegetation around the city (NDVI)",
    "built_up": "Built-up area (%)",
    "elevation": "Elevation (m)",
    "lst": "Land surface temperature (°C)",
    "latitude": "Latitude",
    "longitude": "Longitude",
}


def export_tree(tree) -> dict:
    t = tree.tree_
    return {
        "left": t.children_left.tolist(),
        "right": t.children_right.tolist(),
        "feature": t.feature.tolist(),
        "threshold": [round(float(x), 6) for x in t.threshold],
        "value": [round(float(v[0][0]), 6) for v in t.value],
    }


def main() -> None:
    df = pd.read_csv(DATA).dropna(subset=FEATURES + [TARGET])
    X, y = df[FEATURES], df[TARGET]

    # Honest accuracy: 5-fold cross-validation (each city predicted by a model
    # that never saw it).
    cv = KFold(n_splits=5, shuffle=True, random_state=0)
    cv_pred = cross_val_predict(GradientBoostingRegressor(**PARAMS), X, y, cv=cv)
    r2 = r2_score(y, cv_pred)
    mae = mean_absolute_error(y, cv_pred)
    baseline_mae = mean_absolute_error(y, np.full(len(y), y.mean()))

    model = GradientBoostingRegressor(**PARAMS).fit(X, y)

    importances = {
        f: round(float(v), 4) for f, v in sorted(zip(FEATURES, model.feature_importances_), key=lambda p: -p[1])
    }
    model_json = {
        "name": "Eco Conscious UHI model",
        "version": f"gbr-{date.today().isoformat()}",
        "features": FEATURES,
        "feature_labels": FEATURE_LABELS,
        "init": round(float(model.init_.constant_.ravel()[0]), 6),
        "learning_rate": PARAMS["learning_rate"],
        "trees": [export_tree(est[0]) for est in model.estimators_],
        "metrics": {
            "r2_cv": round(float(r2), 3),
            "mae_cv": round(float(mae), 3),
            "baseline_mae": round(float(baseline_mae), 3),
            "n_cities": int(len(df)),
        },
        "feature_importance": importances,
        "feature_ranges": {
            f: {"min": round(float(df[f].quantile(0.02)), 3), "max": round(float(df[f].quantile(0.98)), 3)}
            for f in FEATURES
        },
    }

    # Quick self-check: the JSON trees must reproduce scikit-learn exactly.
    sample = X.sample(50, random_state=1)
    ours = [predict_json(model_json, row) for row in sample.to_dict("records")]
    assert np.allclose(ours, model.predict(sample), atol=1e-4), "JSON export mismatch"

    MODEL_OUT.parent.mkdir(parents=True, exist_ok=True)
    MODEL_OUT.write_text(json.dumps(model_json, separators=(",", ":")))

    cities = [
        {
            "c": CITY_NAME_FIXES.get(str(r.city).upper(), str(r.city).title()),
            "n": r.country,
            "la": round(float(r.latitude), 3),
            "lo": round(float(r.longitude), 3),
            "u": round(float(r.uhi), 2),
            "v": round(float(r.ndvi), 3),
            "b": round(float(r.built_up), 1),
            "e": round(float(r.elevation)),
            "t": round(float(r.lst), 1),
        }
        for r in df.itertuples()
    ]
    CITIES_OUT.parent.mkdir(parents=True, exist_ok=True)
    CITIES_OUT.write_text(json.dumps(cities, separators=(",", ":"), ensure_ascii=False))
    CITIES_BACKEND.write_text(CITIES_OUT.read_text())

    REPORT_OUT.parent.mkdir(parents=True, exist_ok=True)
    REPORT_OUT.write_text(json.dumps({**model_json["metrics"], "feature_importance": importances}, indent=2))

    print(f"✅ Trained on {len(df):,} cities")
    print(f"   Cross-validated R² = {r2:.3f}, MAE = {mae:.2f} °C (guessing the average: {baseline_mae:.2f} °C)")
    print(f"   Model  -> {MODEL_OUT.relative_to(ROOT)}")
    print(f"   Cities -> {CITIES_OUT.relative_to(ROOT)}")


def predict_json(m: dict, row: dict) -> float:
    """Same algorithm the backend uses (backend/app/services/heat_model.py)."""
    x = [row[f] for f in m["features"]]
    total = m["init"]
    for t in m["trees"]:
        node = 0
        while t["left"][node] != -1:
            node = t["left"][node] if x[t["feature"][node]] <= t["threshold"][node] else t["right"][node]
        total += m["learning_rate"] * t["value"][node]
    return total


if __name__ == "__main__":
    main()
