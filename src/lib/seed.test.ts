import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cloneSeed, hydrateHubState, seedState } from "./seed";

describe("hydrateHubState", () => {
  it("returns seed when stored JSON is missing required collections", () => {
    const hydrated = hydrateHubState({ site: "broken" });
    assert.equal(hydrated.testCases.length, seedState.testCases.length);
    assert.equal(hydrated.plan.length, seedState.plan.length);
  });

  it("keeps a valid empty issues list instead of replacing it with seed issues", () => {
    const hydrated = hydrateHubState({
      ...cloneSeed(),
      issues: [],
    });
    assert.deepEqual(hydrated.issues, []);
  });

  it("does not accept an unknown GO decision", () => {
    const hydrated = hydrateHubState({
      ...cloneSeed(),
      decision: "MAYBE",
      decisionReason: "wind",
    });
    assert.equal(hydrated.decision, seedState.decision);
    assert.equal(hydrated.decisionReason, "wind");
  });
});
