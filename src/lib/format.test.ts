import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { nextIssueId, todayIso } from "./format";

describe("nextIssueId", () => {
  it("picks the first unused ISS-n instead of a random colliding id", () => {
    assert.equal(nextIssueId([]), "ISS-1");
    assert.equal(nextIssueId(["ISS-1", "ISS-2", "ISS-REP-1"]), "ISS-3");
    assert.equal(nextIssueId(["ISS-SIM-4", "ISS-REP-9"]), "ISS-1");
  });
});

describe("todayIso", () => {
  it("uses the Europe/Amsterdam calendar date", () => {
    assert.match(todayIso(), /^\d{4}-\d{2}-\d{2}$/);
    const amsterdam = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam" }).format(
      new Date()
    );
    assert.equal(todayIso(), amsterdam);
  });
});
