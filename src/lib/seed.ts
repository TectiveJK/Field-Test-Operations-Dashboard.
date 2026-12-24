import { buildHubState } from "@/lib/from-apps";
import { GO_DECISIONS, type GoDecision, type HubState } from "@/lib/types";

export { EXISTING_APPS } from "@/lib/from-apps";

export const STORAGE_KEY = "tective-ftod-hub-v2";

export const seedState: HubState = buildHubState();

export function cloneSeed(): HubState {
  return structuredClone(seedState);
}

function asGoDecision(value: unknown): GoDecision | null {
  return GO_DECISIONS.includes(value as GoDecision) ? (value as GoDecision) : null;
}

function asArray<T>(value: unknown, fallback: T[]): T[] {
  return Array.isArray(value) ? (value as T[]) : fallback;
}

/** Rebuild hub state from localStorage without dropping valid arrays or inventing records. */
export function hydrateHubState(raw: unknown): HubState {
  const seed = cloneSeed();
  if (!raw || typeof raw !== "object") return seed;
  const parsed = raw as Partial<HubState>;
  if (!Array.isArray(parsed.testCases) || !Array.isArray(parsed.plan)) return seed;
  const decision = asGoDecision(parsed.decision) ?? seed.decision;
  return {
    site: typeof parsed.site === "string" && parsed.site.trim() ? parsed.site : seed.site,
    decision,
    decisionReason:
      typeof parsed.decisionReason === "string" ? parsed.decisionReason : seed.decisionReason,
    weather: typeof parsed.weather === "string" ? parsed.weather : seed.weather,
    operator: typeof parsed.operator === "string" ? parsed.operator : seed.operator,
    builds: asArray(parsed.builds, seed.builds),
    drones: asArray(parsed.drones, seed.drones),
    testCases: parsed.testCases,
    runs: asArray(parsed.runs, seed.runs),
    issues: asArray(parsed.issues, seed.issues),
    reports: asArray(parsed.reports, seed.reports),
    evidence: asArray(parsed.evidence, seed.evidence),
    plan: parsed.plan,
    checklist: asArray(parsed.checklist, seed.checklist),
    knowledge: asArray(parsed.knowledge, seed.knowledge),
  };
}
