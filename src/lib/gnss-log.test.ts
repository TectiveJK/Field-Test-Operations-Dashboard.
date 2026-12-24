import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  durationMinutes,
  formatHours,
  GNSS_SNAPSHOT,
  gnssTotals,
} from "./gnss-log";

describe("durationMinutes", () => {
  it("parses narrative field-report durations", () => {
    assert.equal(durationMinutes("2 minutes and 30 seconds"), 2.5);
    assert.equal(durationMinutes("3 minutes"), 3);
    assert.equal(durationMinutes("Approximately 4 minutes"), 4);
    assert.equal(durationMinutes("Not recorded"), null);
    assert.equal(durationMinutes("N/A"), null);
  });

  it("treats clock labels as flight duration, not wall-clock time", () => {
    assert.equal(durationMinutes("00:12:30"), 12.5);
    assert.equal(durationMinutes("00:12"), 12);
    assert.equal(durationMinutes("12:30"), 12.5);
    assert.equal(durationMinutes("1:30"), 90);
    assert.equal(durationMinutes("1:30:00"), 90);
  });
});

describe("gnssTotals", () => {
  it("sums snapshot flights and minutes without inventing duration", () => {
    const totals = gnssTotals(GNSS_SNAPSHOT.flights);
    const expectedFlights = GNSS_SNAPSHOT.flights.reduce((sum, item) => sum + item.flights, 0);
    const expectedMinutes = GNSS_SNAPSHOT.flights.reduce(
      (sum, item) => sum + (item.minutes ?? 0),
      0
    );
    const withoutDuration = GNSS_SNAPSHOT.flights.reduce(
      (sum, item) => sum + (item.minutes == null ? item.flights : 0),
      0
    );
    assert.equal(totals.flights, expectedFlights);
    assert.equal(totals.minutes, expectedMinutes);
    assert.equal(totals.hours, expectedMinutes / 60);
    assert.equal(totals.withoutDuration, withoutDuration);
    assert.equal(totals.flights, 65);
    assert.equal(totals.minutes, 641);
  });

  it("does not count unknown duration as zero", () => {
    const totals = gnssTotals([
      {
        id: "a",
        date: "2026-12-04",
        drone: "ReFly-007",
        time: "10:00",
        flights: 1,
        minutes: null,
        notes: "Duration not stated",
        source: "test",
      },
    ]);
    assert.equal(totals.flights, 1);
    assert.equal(totals.minutes, 0);
    assert.equal(totals.withoutDuration, 1);
  });
});

describe("formatHours", () => {
  it("formats whole hours and remaining minutes", () => {
    assert.equal(formatHours(0), "0.00 h");
    assert.match(formatHours(641 / 60), /10\.68 h/);
  });
});
