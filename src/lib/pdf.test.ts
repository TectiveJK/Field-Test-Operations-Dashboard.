import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildPdf } from "./pdf";

describe("buildPdf", () => {
  it("encodes WinAnsi bytes so degree signs do not break xref offsets", () => {
    const bytes = buildPdf({
      title: "Today",
      subtitle: "Field Test Operations Dashboard",
      generated: "24 Dec 2026 12:00",
      version: "0.2.57",
      sections: [
        {
          heading: "Weather",
          rows: [{ label: "Delft", value: "Overcast  7°C  wind 3.2 m/s  gust 5.1 m/s" }],
        },
      ],
    });
    const text = Buffer.from(bytes).toString("latin1");
    assert.match(text, /^%PDF-1.4/);
    assert.match(text, /%%EOF\n$/);
    assert.doesNotMatch(text, /\u00c2\u00b0/);
    assert.match(text, /7\u00b0C/);
    assert.match(text, /Page 1 of 1/);
  });

  it("wraps long lines instead of overflowing the page", () => {
    const long =
      "ReFly-007 GNSS-denied precision landing at UV Field 8 with Hive-004 GCS-004 AprilTag and an extended-duration mission at 90 m without manual intervention";
    const bytes = buildPdf({
      title: "Reports",
      subtitle: "Field Test Operations Dashboard",
      generated: "24 Dec 2026 12:00",
      version: "0.2.57",
      sections: [{ heading: "Conclusion", intro: long.repeat(8) }],
    });
    const text = Buffer.from(bytes).toString("latin1");
    assert.match(text, /Page \d+ of \d+/);
    assert.ok(bytes.length > 800);
  });
});
