import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatTemp,
  isWeatherStale,
  WEATHER_STALE_MS,
  type WeatherReading,
} from "./weather";

function reading(fetchedAt: string): WeatherReading {
  return {
    condition: "Overcast",
    code: 3,
    temperatureC: 7.2,
    windMs: 3.2,
    gustMs: 5.1,
    fetchedAt,
    place: "Delft",
  };
}

describe("weather freshness", () => {
  it("treats missing timestamps and old cache as last reading, not live", () => {
    const now = Date.parse("2026-12-24T12:00:00+01:00");
    assert.equal(isWeatherStale(reading("not-a-date"), now), true);
    assert.equal(isWeatherStale(reading(new Date(now - WEATHER_STALE_MS - 1).toISOString()), now), true);
    assert.equal(isWeatherStale(reading(new Date(now - 60_000).toISOString()), now), false);
  });

  it("keeps Celsius from the Open-Meteo reading", () => {
    assert.equal(formatTemp(7.2), "7°C");
    assert.equal(formatTemp(-0.4), "0°C");
  });
});
