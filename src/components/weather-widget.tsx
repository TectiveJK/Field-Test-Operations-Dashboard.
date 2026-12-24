"use client";

import { useEffect, useState } from "react";
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Sun,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  fetchWeather,
  formatMs,
  formatTemp,
  formatWeatherClock,
  isWeatherStale,
  readWeatherCache,
  weatherIconKind,
  weatherLine,
  WEATHER_MORE_URL,
  type WeatherReading,
} from "@/lib/weather";

function MoreWeatherButton() {
  return (
    <a
      href={WEATHER_MORE_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="More weather on KNMI"
      className={cn(buttonVariants({ variant: "outline", size: "xs" }), "bg-white")}
    >
      More
    </a>
  );
}

function ConditionIcon({ code }: { code: number }) {
  const kind = weatherIconKind(code);
  const className = "size-5 shrink-0 text-[var(--ops-navy)] sm:size-6";
  switch (kind) {
    case "sun":
      return <Sun className={className} />;
    case "sun-cloud":
      return <CloudSun className={className} />;
    case "fog":
      return <CloudFog className={className} />;
    case "drizzle":
      return <CloudDrizzle className={className} />;
    case "rain":
      return <CloudRain className={className} />;
    case "snow":
      return <CloudSnow className={className} />;
    case "storm":
      return <CloudLightning className={className} />;
    default:
      return <Cloud className={className} />;
  }
}

export function WeatherWidget() {
  const [reading, setReading] = useState<WeatherReading | null>(() => readWeatherCache());
  const [status, setStatus] = useState<"loading" | "live" | "cached" | "empty">(() =>
    readWeatherCache() ? "cached" : "loading"
  );

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const next = await fetchWeather();
        if (cancelled) return;
        setReading(next);
        setStatus("live");
      } catch {
        if (cancelled) return;
        const cached = readWeatherCache();
        if (cached) {
          setReading(cached);
          setStatus("cached");
        } else {
          setStatus("empty");
        }
      }
    }

    void load();
    const timer = window.setInterval(() => void load(), 10 * 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  if (status === "loading" && !reading) {
    return (
      <div className="flex items-center justify-end gap-2">
        <p className="text-xs font-medium text-[var(--ops-navy)]/60">Weather…</p>
        <MoreWeatherButton />
      </div>
    );
  }
  if (!reading) {
    return (
      <div className="flex items-center justify-end gap-2">
        <p className="text-xs font-medium text-[var(--ops-navy)]/60">Weather unavailable</p>
        <MoreWeatherButton />
      </div>
    );
  }

  const stale = status === "cached" || isWeatherStale(reading);
  const stamp = formatWeatherClock(reading);
  return (
    <div className="flex items-start justify-end gap-2">
      <div
        className="leading-tight text-slate-900"
        title={`${reading.place}${stale ? " · last reading" : " · live"} · ${weatherLine(reading)}${stamp ? ` · ${stamp} Europe/Amsterdam` : ""}`}
      >
        <p className="flex items-center justify-end gap-1.5 text-sm font-semibold sm:text-base">
          <ConditionIcon code={reading.code} />
          <span>{reading.condition}</span>
          <span className="font-mono tabular-nums">{formatTemp(reading.temperatureC)}</span>
        </p>
        <p className="mt-0.5 font-mono text-xs font-medium text-[var(--ops-navy)]/80 sm:text-sm">
          wind {formatMs(reading.windMs)}
          <span className="text-[var(--ops-navy)]/45"> · </span>
          gust {formatMs(reading.gustMs)}
        </p>
        <p className={`mt-0.5 text-[11px] font-medium ${stale ? "text-amber-800" : "text-slate-500"}`}>
          {stale ? "Last reading" : "Updated"}
          {stamp ? ` ${stamp}` : ""}
          {` · ${reading.place}`}
        </p>
      </div>
      <MoreWeatherButton />
    </div>
  );
}
