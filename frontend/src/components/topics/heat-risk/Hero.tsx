import heroImage from "@/assets/images/heat-risk/heat-city-hero.jpg";

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <img
        src={heroImage}
        alt="Hazy city skyline at sunset representing urban heat"
        width={1920}
        height={720}
        className="absolute inset-0 size-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-heat-overlay/85 via-heat-overlay/45 to-heat-overlay/70" />

      <div className="relative mx-auto flex max-w-[1440px] flex-col gap-6 px-4 pt-12 pb-28 md:flex-row md:items-center md:px-8 md:pt-16 md:pb-32">
        <div className="max-w-2xl md:mx-auto md:text-left">
          <h1 className="text-4xl font-extrabold tracking-tight text-hero-ink md:text-6xl">
            Heat Risk
          </h1>
          <p className="mt-2 text-xl font-semibold text-hero-ink md:text-2xl">
            Hotter cities. Healthier solutions.
          </p>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-hero-ink/85 md:text-base">
            Explore how urban heat affects your city, understand the risks, and discover ways to
            build cooler, safer, and more resilient communities.
          </p>
          <p className="mt-4 text-xs text-hero-ink/70">
            Live weather from Open-Meteo and heat-island predictions from our ML model – a learning
            project, not official heat alerts.
          </p>
        </div>

        <p className="font-script text-2xl leading-tight text-hero-ink md:mr-4 md:w-48 md:text-3xl">
          &ldquo;Cooler Communities Brighter Tomorrows&rdquo;
        </p>
      </div>
    </section>
  );
}
