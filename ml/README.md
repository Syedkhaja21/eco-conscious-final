# ML – Urban heat island model

`data/processed/heat_dataset_v4.csv` (6,021 cities) is the training data.

| column | meaning |
| --- | --- |
| `city_id`, `city`, `country`, `latitude`, `longitude` | location |
| `uhi` | urban heat island intensity (°C) – **the target** |
| `ndvi` | vegetation index around the city |
| `built_up` | built-up area (%) |
| `elevation` | elevation (m) |
| `lst` | land surface temperature (°C) |

## Train / re-train

```bash
pip install -r ml/requirements.txt
python ml/train_heat_model.py
```

This trains a scikit-learn `GradientBoostingRegressor` (400 trees, depth 4), checks it with 5-fold
cross-validation and writes:

* `backend/app/ml/heat_model.json` – the model as plain JSON (the backend runs it without scikit-learn)
* `backend/app/ml/heat_cities.json` and `frontend/public/data/heat-cities.json` – city list for the map/globe
* `ml/reports/metrics.json` – accuracy and feature importance

Current result: **R² = 0.38, mean absolute error = 1.09 °C** (predicting the average would give 1.40 °C).

### What the model learned
* More built-up area → stronger heat island.
* Greener surroundings (higher NDVI) → also a stronger heat island, because UHI is the *difference* between
  the city and its (cool, green) countryside. It does not mean trees heat cities.
* Location (latitude/longitude) and land surface temperature carry a lot of the signal – climate matters.
