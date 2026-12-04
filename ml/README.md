# ML – Urban Heat dataset

`data/processed/heat_dataset_v4.csv` (≈6,000 cities) is the processed dataset prepared
for the Heat Risk model. Columns:

| column | meaning |
| --- | --- |
| `city_id`, `city`, `country`, `latitude`, `longitude` | location |
| `uhi` | urban heat island intensity (°C) – the target |
| `ndvi` | vegetation index |
| `built_up` | built-up area (%) |
| `elevation` | elevation (m) |
| `lst` | land surface temperature (°C) |

Install the Python packages with `pip install -r requirements.txt`.

> Note: no training script or saved model was present in the original project.
> The Heat Risk page currently uses mock data from `frontend/src/data/heatRisk.ts`.
