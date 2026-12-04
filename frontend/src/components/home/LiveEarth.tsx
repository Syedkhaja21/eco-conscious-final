import { useEffect, useMemo, useRef, useState } from "react";
import { Flame, Globe2, Map as MapIcon, Radar } from "lucide-react";

import { LocationSearch } from "@/components/location/LocationSearch";

type City = { c: string; n: string; la: number; lo: number; u: number };

/**
 * Futuristic "Live Earth" section: a rotating WebGL globe (cobe) with the
 * strongest urban heat islands of the 6,021-city ML dataset glowing on it.
 */
export function LiveEarth() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cities, setCities] = useState<City[]>([]);
  const pointer = useRef<{ x: number; phi: number } | null>(null);
  const phiRef = useRef(4.6); // start over India

  useEffect(() => {
    fetch("/data/heat-cities.json")
      .then((r) => r.json())
      .then(setCities)
      .catch(() => setCities([]));
  }, []);

  const hottest = useMemo(() => [...cities].sort((a, b) => b.u - a.u), [cities]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let frame = 0;
    let destroyed = false;
    let globe: { update: (s: Record<string, unknown>) => void; destroy: () => void } | null = null;

    void import("cobe").then(({ default: createGlobe }) => {
      if (destroyed || !canvasRef.current) return;
      const size = canvas.offsetWidth || 520;
      try {
        globe = createGlobe(canvas, {
          devicePixelRatio: 2,
          width: size * 2,
          height: size * 2,
          phi: phiRef.current,
          theta: 0.32,
          dark: 1,
          diffuse: 1.4,
          mapSamples: 16000,
          mapBrightness: 5,
          baseColor: [0.12, 0.3, 0.27],
          markerColor: [1, 0.45, 0.15],
          glowColor: [0.2, 0.75, 0.6],
          markers: hottest.slice(0, 350).map((c) => ({
            location: [c.la, c.lo] as [number, number],
            size: Math.min(0.045, 0.008 + Math.max(0, c.u) * 0.0045),
          })),
        });
      } catch {
        return; // WebGL not available – the section still shows text
      }
      const tick = () => {
        if (!pointer.current) phiRef.current += 0.0035;
        globe?.update({
          phi: phiRef.current,
          width: canvas.offsetWidth * 2,
          height: canvas.offsetWidth * 2,
        });
        frame = requestAnimationFrame(tick);
      };
      tick();
    });

    return () => {
      destroyed = true;
      cancelAnimationFrame(frame);
      globe?.destroy();
    };
  }, [hottest]);

  return (
    <section className="relative overflow-hidden bg-[#04130f] py-20 text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_40%,rgba(16,185,129,0.22),transparent_55%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:48px_48px]" />

      <div className="site-shell relative grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-emerald-300">
            <Globe2 className="size-4" /> Live Earth
          </p>
          <h2 className="mt-3 font-display text-4xl font-extrabold leading-tight !text-white md:text-5xl">
            See your planet. <span className="text-emerald-300">Check your place.</span>
          </h2>
          <p className="mt-4 max-w-lg text-sm leading-7 text-white/75">
            Every glowing point is one of the world's strongest urban heat islands from our
            machine-learning dataset of {cities.length ? cities.length.toLocaleString() : "6,021"}{" "}
            cities. Type a pincode, coordinates or use your location to get a live Eco Report for
            exactly where you are.
          </p>

          <div className="mt-6 max-w-xl">
            <LocationSearch
              dark
              onSelect={(sel) => {
                const params = sel.q
                  ? `q=${encodeURIComponent(sel.q)}`
                  : `lat=${sel.lat}&lon=${sel.lon}`;
                window.location.href = `/report?${params}`;
              }}
            />
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="/map"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-400 px-5 py-2.5 text-sm font-bold text-emerald-950 hover:bg-emerald-300"
            >
              <MapIcon className="size-4" /> Open live map
            </a>
            <a
              href="/report"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              <Radar className="size-4" /> Eco Report Card
            </a>
          </div>

          {hottest.length > 0 && (
            <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-orange-300">
                <Flame className="size-4" /> Strongest heat islands in the dataset
              </p>
              <ol className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
                {hottest.slice(0, 6).map((c, i) => (
                  <li
                    key={`${c.c}-${c.n}`}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white/5 px-3 py-1.5"
                  >
                    <span className="truncate">
                      <span className="mr-2 text-white/40">{i + 1}</span>
                      {c.c}, {c.n}
                    </span>
                    <span className="font-bold text-orange-300">+{c.u.toFixed(1)}°</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        <div className="relative mx-auto aspect-square w-full max-w-[560px]">
          <div className="absolute inset-[8%] rounded-full bg-emerald-500/10 blur-3xl" />
          <canvas
            ref={canvasRef}
            className="relative size-full cursor-grab active:cursor-grabbing"
            style={{ contain: "layout paint size" }}
            onPointerDown={(e) => {
              pointer.current = { x: e.clientX, phi: phiRef.current };
              (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (pointer.current)
                phiRef.current = pointer.current.phi + (e.clientX - pointer.current.x) / 200;
            }}
            onPointerUp={() => (pointer.current = null)}
            onPointerCancel={() => (pointer.current = null)}
            aria-label="Rotating globe showing urban heat islands"
          />
        </div>
      </div>
    </section>
  );
}
