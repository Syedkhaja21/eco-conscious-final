import { ArrowLeft, ArrowRight, Leaf, Shirt, UserRound } from "lucide-react";

import denim from "@/assets/images/microfiber/denim-macro.jpg";
import { HERO } from "./data";

export function Hero({ onBack }: { onBack?: (() => void) | undefined }) {
  return (
    <header className="overflow-hidden rounded-2xl border border-mf-line bg-mf-panel">
      <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="flex size-11 items-center justify-center rounded-xl text-mf-ink transition-colors hover:bg-mf-tint focus-visible:ring-2 focus-visible:ring-mf-blue focus-visible:outline-none"
            >
              <ArrowLeft className="size-5" aria-hidden />
            </button>
          )}
          <span className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
            <Leaf className="size-6 text-mf-teal" aria-hidden />
            <span className="text-mf-ink">Microfiber</span>
            <span className="text-mf-teal">Awareness</span>
          </span>
        </div>
        <span className="flex size-11 items-center justify-center rounded-full bg-mf-tint text-mf-blue">
          <UserRound className="size-5" aria-hidden />
        </span>
      </div>

      <div className="relative isolate">
        <img
          src={denim}
          alt="Close-up of dark denim fabric with loose fibers lifting from the surface"
          width={1600}
          height={704}
          className="absolute inset-0 size-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-mf-page via-mf-page/95 to-mf-page/10 md:to-transparent"
          aria-hidden
        />
        <div className="relative px-5 py-8 sm:px-8 sm:py-10 md:max-w-2xl">
          <p className="flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-mf-ink uppercase">
            <Shirt className="size-4 text-mf-blue" aria-hidden />
            {HERO.eyebrow}
          </p>
          <h1 className="mt-3 text-4xl leading-[1.05] font-extrabold tracking-tight text-mf-ink sm:text-5xl">
            {HERO.title}
          </h1>
          <p className="mt-2 text-xl font-bold text-mf-blue">{HERO.subtitle}</p>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-mf-body sm:text-base">
            {HERO.intro}
          </p>
          <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-mf-ink">
            <ArrowRight className="size-4" aria-hidden />
            <span className="italic">{HERO.badge}</span>
          </p>
        </div>
      </div>
    </header>
  );
}
