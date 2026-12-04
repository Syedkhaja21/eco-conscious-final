import { useEffect, useMemo, useRef, useState } from "react";
import { Building2, Info, RotateCcw, Sparkles, Sprout, Thermometer } from "lucide-react";

import { predictHeat, uhiColor, type HeatPrediction } from "@/lib/api";

/**
 * "What if?" urban heat island simulator.
 * Moves the built-up area and vegetation of a place and asks the ML model
 * (backend /api/heat/predict) how the heat island would change.
 */
export function WhatIfSimulator({
  latitude,
  longitude,
  baseline,
  placeLabel,
}: {
  latitude: number;
  longitude: number;
  baseline: HeatPrediction;
  placeLabel?: string;
}) {
  const baseBuilt = baseline.features["built_up"] ?? 20;
  const baseNdvi = baseline.features["ndvi"] ?? 0.35;
  const [builtUp, setBuiltUp] = useState(baseBuilt);
  const [ndvi, setNdvi] = useState(baseNdvi);
  const [result, setResult] = useState<HeatPrediction | null>(null);
  const [error, setError] = useState("");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setBuiltUp(baseBuilt);
    setNdvi(baseNdvi);
    setResult(null);
  }, [latitude, longitude, baseBuilt, baseNdvi]);

  const changed = Math.abs(builtUp - baseBuilt) > 0.4 || Math.abs(ndvi - baseNdvi) > 0.004;

  useEffect(() => {
    if (!changed) {
      setResult(null);
      return;
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      predictHeat(latitude, longitude, builtUp, ndvi)
        .then((r) => {
          setResult(r);
          setError("");
        })
        .catch((e: Error) => setError(e.message));
    }, 250);
    return () => window.clearTimeout(timer.current);
  }, [builtUp, ndvi, latitude, longitude, changed]);

  const scenario = result?.scenario;
  const shown = scenario?.uhi_c ?? baseline.uhi_c;
  const change = scenario?.change_c ?? 0;
  const metrics = baseline.model.metrics;

  const importance = useMemo(
    () =>
      Object.entries(baseline.model.feature_importance).map(([key, value]) => ({
        key,
        label: baseline.model.feature_labels[key] ?? key,
        value,
      })),
    [baseline],
  );

  return (
    <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-orange-600 dark:text-orange-400">
          <Sparkles className="size-4" /> What-if simulator (ML)
        </div>
        <h3 className="mt-2 text-xl font-extrabold">
          What if {placeLabel ? placeLabel.split(",")[0] : "this place"} changed?
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Drag the sliders. The model predicts the new urban heat island (how much hotter the city
          is than its surroundings).
        </p>

        <div className="mt-5 grid grid-cols-[auto_1fr] items-center gap-5 rounded-2xl bg-secondary/60 p-4">
          <div
            className="grid size-24 place-items-center rounded-full border-[6px] bg-card text-center"
            style={{ borderColor: uhiColor(shown) }}
          >
            <div>
              <div className="text-2xl font-extrabold">
                {shown >= 0 ? "+" : ""}
                {shown.toFixed(1)}°
              </div>
              <div className="text-[10px] font-semibold uppercase text-muted-foreground">UHI</div>
            </div>
          </div>
          <div>
            <div className="text-sm font-bold">{scenario?.level ?? baseline.level} heat island</div>
            {changed ? (
              <div
                className={`mt-1 text-sm font-semibold ${change > 0 ? "text-red-600 dark:text-red-400" : "text-emerald-700 dark:text-emerald-300"}`}
              >
                {change > 0 ? "▲" : change < 0 ? "▼" : "■"} {change >= 0 ? "+" : ""}
                {change.toFixed(2)} °C compared to today
              </div>
            ) : (
              <div className="mt-1 text-sm text-muted-foreground">
                Today's prediction: {baseline.uhi_c.toFixed(2)} °C
              </div>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              {scenario?.advice ?? baseline.advice}
            </p>
          </div>
        </div>

        <Slider
          icon={<Building2 className="size-4" />}
          label="Built-up area"
          value={builtUp}
          display={`${builtUp.toFixed(0)} %`}
          min={0}
          max={70}
          step={1}
          baseLabel={`today ${baseBuilt.toFixed(0)} %`}
          onChange={setBuiltUp}
        />
        <Slider
          icon={<Sprout className="size-4" />}
          label="Vegetation around the city (NDVI)"
          value={ndvi}
          display={ndvi.toFixed(2)}
          min={0.05}
          max={0.8}
          step={0.01}
          baseLabel={`today ${baseNdvi.toFixed(2)}`}
          onChange={setNdvi}
        />

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setBuiltUp(baseBuilt);
              setNdvi(baseNdvi);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-secondary"
          >
            <RotateCcw className="size-3.5" /> Reset
          </button>
          {scenario && scenario.outside_training_range.length > 0 && (
            <span className="text-xs text-amber-700 dark:text-amber-300">
              Outside the range the model was trained on – treat with caution.
            </span>
          )}
          {error && <span className="text-xs text-red-600 dark:text-red-400">{error}</span>}
        </div>

        <p className="mt-4 flex gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 p-3 text-xs leading-5 text-amber-900 dark:text-amber-200">
          <Info className="mt-0.5 size-4 shrink-0" />
          <span>
            More concrete makes the heat island stronger. Greener <em>surroundings</em> also make it
            stronger, because the city stands out more against cool countryside – this does not mean
            trees heat cities. Inside the city, trees, shade and cool roofs lower temperatures.
          </span>
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
          <Thermometer className="size-4" /> About the model
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <Stat label="Trained on" value={`${metrics.n_cities.toLocaleString()} cities`} />
          <Stat label="Accuracy (R²)" value={metrics.r2_cv.toFixed(2)} />
          <Stat label="Average error" value={`±${metrics.mae_cv.toFixed(2)} °C`} />
          <Stat
            label="Reference city"
            value={`${baseline.reference_city.name} (${baseline.reference_city.distance_km} km)`}
          />
        </dl>
        <p className="mt-3 text-xs text-muted-foreground">
          Gradient boosting model, checked with 5-fold cross-validation. Guessing the average would
          be off by ±{metrics.baseline_mae.toFixed(2)} °C. Land data comes from the nearest city in
          the dataset
          {baseline.confidence !== "good" && (
            <strong> – that city is far away, so confidence is {baseline.confidence}.</strong>
          )}
        </p>
        <h4 className="mt-4 text-sm font-bold">What the model looks at most</h4>
        <ul className="mt-2 space-y-2">
          {importance.map((f) => (
            <li
              key={f.key}
              className="grid grid-cols-[minmax(0,1fr)_90px_40px] items-center gap-2 text-xs"
            >
              <span className="truncate">{f.label}</span>
              <span className="h-2 overflow-hidden rounded-full bg-secondary">
                <span
                  className="block h-full rounded-full bg-orange-500"
                  style={{ width: `${f.value * 100 * 2.5}%` }}
                />
              </span>
              <span className="text-right font-semibold">{Math.round(f.value * 100)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Slider({
  icon,
  label,
  value,
  display,
  min,
  max,
  step,
  baseLabel,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  baseLabel: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="mt-4 block">
      <span className="flex items-center justify-between gap-2 text-sm font-semibold">
        <span className="flex items-center gap-2">
          {icon}
          {label}
        </span>
        <span className="tabular-nums">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full accent-orange-500"
      />
      <span className="text-[11px] text-muted-foreground">{baseLabel}</span>
    </label>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-secondary/60 p-3">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-bold">{value}</dd>
    </div>
  );
}
