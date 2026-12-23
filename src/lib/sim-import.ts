import { SUITE, missionById, simCodeOf, simMissionName } from "@/lib/sim-suite";
import {
  isAirframe,
  type Evidence,
  type HubState,
  type Issue,
  type RunResult,
  type SoftwareBuild,
  type TestCase,
  type TestRun,
} from "@/lib/types";

export const SIM_STORE_KEY = "sim-flight-testing-store-v1";
export const SIM_CACHE_KEY = "tective-ftod-sim-live-v1";
export const SIM_EXPORT_CHANNEL = "tective-sim-export";

/** Gitea SIM Flight Testing app on this computer (desktop icon / npm run open). */
export const SIM_APP_URL = "http://127.0.0.1:43147";

type SimStatus = "passed" | "failed" | "blocked" | "not_tested" | "not_applicable";

export type SimArtifact = {
  id?: string;
  packageName: string;
  filename: string;
};

export type SimRun = {
  id: string;
  number?: number;
  name: string;
  skyCommandVersion?: string;
  droneVersion?: string;
  tester?: string;
  startedAt: string;
  completedAt?: string;
  notes?: string;
  artifacts?: SimArtifact[];
};

export type SimLogHit = {
  drone?: string;
  service?: string;
  filename: string;
  rel?: string;
  startedAt?: string;
  size?: number;
  snippet?: string;
};

export type SimCatalogEntry = {
  id: string;
  name?: string;
  code?: string;
  category?: string;
};

export type SimResult = {
  id: string;
  testRunId: string;
  testCaseId: string;
  status: SimStatus;
  notes?: string;
  executedAt?: string;
  tester?: string;
  name?: string;
  code?: string;
  logs?: SimLogHit[];
};

export type SimStore = {
  artifacts?: SimArtifact[];
  catalog?: SimCatalogEntry[];
  runs: SimRun[];
  results: SimResult[];
};

const ISSUE_PREFIX = "ISS-SIM-";
const RUN_PREFIX = "simrun-";
const EVIDENCE_PREFIX = "ev-sim-";
const REPORT_ID = "rep-sim-latest";

const CATALOG_DEFAULT_MARK = "b9c924f";
const JENKINS_PACKAGE_NAMES = [
  "mission-planner",
  "skycommand-db",
  "tective-simulator",
  "web-ground-control",
] as const;

function textOf(raw: unknown) {
  return String(raw ?? "").trim();
}

function asCatalogEntry(raw: unknown): SimCatalogEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const id = textOf(item.id ?? item.testCaseId ?? item.missionId);
  if (!id) return null;
  const name = textOf(item.name ?? item.title ?? item.missionName ?? item.testName);
  const code = textOf(item.code ?? item.testCode);
  const category = textOf(item.category ?? item.missionType);
  return {
    id,
    name: name || undefined,
    code: code || undefined,
    category: category || undefined,
  };
}

function parseCatalog(raw: unknown): SimCatalogEntry[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const entries: SimCatalogEntry[] = [];
  for (const item of raw) {
    const entry = asCatalogEntry(item);
    if (!entry || seen.has(entry.id)) continue;
    seen.add(entry.id);
    entries.push(entry);
  }
  return entries;
}

function asSimResult(raw: unknown): SimResult | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const testCaseId = textOf(item.testCaseId ?? item.missionId ?? item.test_case_id ?? item.caseId);
  if (!testCaseId) return null;
  const name = textOf(item.name ?? item.title ?? item.missionName ?? item.testName);
  const code = textOf(item.code ?? item.testCode);
  return {
    id: textOf(item.id) || testCaseId,
    testRunId: textOf(item.testRunId),
    testCaseId,
    status: asStatus(item.status),
    notes: textOf(item.notes),
    executedAt: textOf(item.executedAt),
    tester: textOf(item.tester),
    name: name || undefined,
    code: code || undefined,
    logs: parseLogs(item.logs),
  };
}

function asArtifact(raw: unknown): SimArtifact | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Partial<SimArtifact>;
  const filename = String(item.filename ?? "").trim();
  if (!filename) return null;
  const packageName =
    String(item.packageName ?? "").trim() || filename.replace(/_.*$/, "").replace(/\.deb$/i, "");
  if (!packageName) return null;
  return { id: String(item.id ?? packageName), packageName, filename };
}

function parseArtifacts(raw: unknown): SimArtifact[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(asArtifact).filter((item): item is SimArtifact => item !== null);
}

function asLog(raw: unknown): SimLogHit | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Partial<SimLogHit>;
  const filename = String(item.filename ?? "").trim();
  if (!filename) return null;
  return {
    drone: String(item.drone ?? "").trim(),
    service: String(item.service ?? "").trim(),
    filename,
    rel: String(item.rel ?? "").trim(),
    startedAt: String(item.startedAt ?? "").trim(),
    size: Number(item.size) || 0,
    snippet: String(item.snippet ?? ""),
  };
}

function parseLogs(raw: unknown): SimLogHit[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(asLog).filter((item): item is SimLogHit => item !== null);
}

export function simLogRelFromNotes(notes: string): string {
  return (
    notes
      .split("\n")
      .find((line) => line.startsWith("path: "))
      ?.slice(6)
      .trim() || ""
  );
}

export function simLogFileUrl(rel: string) {
  const query = `rel=${encodeURIComponent(rel)}`;
  if (typeof window !== "undefined" && window.location.protocol === "http:") {
    return `${window.location.origin}/api/sim-local/sim-logs/file/?${query}`;
  }
  return `${SIM_APP_URL}/api/sim-logs/file?${query}`;
}

export async function downloadSimLog(rel: string, filename: string) {
  const response = await fetch(simLogFileUrl(rel));
  if (!response.ok) {
    throw new Error(`Could not download ${filename || "log"}`);
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename || "sim.log";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

export function isCatalogDefaultArtifacts(arts: SimArtifact[]): boolean {
  return arts.length > 0 && arts.every((item) => item.filename.includes(CATALOG_DEFAULT_MARK));
}

export function isJenkinsArtifacts(arts: SimArtifact[]): boolean {
  if (arts.length !== JENKINS_PACKAGE_NAMES.length) return false;
  const names = new Set(arts.map((item) => item.packageName));
  return JENKINS_PACKAGE_NAMES.every((name) => names.has(name));
}

function artifactListScore(arts: SimArtifact[]): number {
  if (!arts.length) return 0;
  const updatedFiles = arts.filter((item) => !item.filename.includes(CATALOG_DEFAULT_MARK)).length;
  if (isJenkinsArtifacts(arts)) return 10000 + updatedFiles * 100;
  return updatedFiles * 10 + arts.length;
}

function artifactFingerprint(arts: SimArtifact[]): string {
  return arts
    .map((item) => `${item.packageName}:${item.filename}`)
    .sort()
    .join("|");
}

function runArtifactFingerprint(run: SimRun | null | undefined) {
  return artifactFingerprint(parseArtifacts(run?.artifacts));
}

function matchesOlderRun(store: SimStore, fingerprint: string, exceptRunId?: string) {
  if (!fingerprint) return false;
  return store.runs.some(
    (run) => run.id !== exceptRunId && runArtifactFingerprint(run) === fingerprint
  );
}

export function liveArtifacts(store: SimStore): SimArtifact[] {
  const current = parseArtifacts(store.artifacts);
  const run = latestSimRun(store);
  const runArts = parseArtifacts(run?.artifacts);
  if (isJenkinsArtifacts(current)) return current;
  if (isJenkinsArtifacts(runArts)) return runArts;
  if (current.length && runArts.length) {
    const currentFp = artifactFingerprint(current);
    const runFp = artifactFingerprint(runArts);
    if (currentFp !== runFp && matchesOlderRun(store, currentFp, run?.id)) {
      return runArts;
    }
    return current;
  }
  if (current.length) return current;
  return runArts;
}

export function liveArtifactsKey(store: SimStore | null): string {
  return store ? artifactFingerprint(liveArtifacts(store)) : "";
}

export function storedArtifactsKey(store: SimStore | null): string {
  return store ? artifactFingerprint(parseArtifacts(store.artifacts)) : "";
}

function preferArtifactList(left: SimStore, right: SimStore): SimArtifact[] {
  const liveA = liveArtifacts(left);
  const liveB = liveArtifacts(right);
  if (!liveA.length) return liveB;
  if (!liveB.length) return liveA;
  if (isJenkinsArtifacts(liveA) !== isJenkinsArtifacts(liveB)) {
    return isJenkinsArtifacts(liveA) ? liveA : liveB;
  }

  const leftRun = latestSimRun(left);
  const rightRun = latestSimRun(right);
  const leftTime = Date.parse(leftRun?.startedAt || "") || 0;
  const rightTime = Date.parse(rightRun?.startedAt || "") || 0;
  if (leftTime !== rightTime) return leftTime > rightTime ? liveA : liveB;

  const scoreA = artifactListScore(liveA);
  const scoreB = artifactListScore(liveB);
  if (scoreA !== scoreB) return scoreA > scoreB ? liveA : liveB;

  const leftStale = matchesOlderRun(left, artifactFingerprint(liveA), leftRun?.id);
  const rightStale = matchesOlderRun(right, artifactFingerprint(liveB), rightRun?.id);
  if (leftStale !== rightStale) return leftStale ? liveB : liveA;
  return liveA;
}

export function withSimAppArtifacts(base: SimStore | null, simApp: SimStore | null): SimStore | null {
  if (!simApp) return base;
  const arts = liveArtifacts(simApp);
  if (!arts.length) return base ?? simApp;
  if (!base) return { ...simApp, artifacts: arts };
  return { ...base, artifacts: arts };
}

export function asStore(raw: unknown): SimStore | null {
  if (!raw || typeof raw !== "object") return null;
  const runs = (raw as { runs?: unknown }).runs;
  const results = (raw as { results?: unknown }).results;
  if (!Array.isArray(runs) || !Array.isArray(results)) return null;
  const data = raw as Record<string, unknown>;
  const artifacts = parseArtifacts(data.artifacts);
  const catalog = parseCatalog(data.catalog ?? data.missions ?? data.testCases ?? data.suite);
  return {
    artifacts,
    catalog: catalog.length ? catalog : undefined,
    runs: (runs as unknown[]).map((run) => {
      if (!run || typeof run !== "object") return run as SimRun;
      const item = run as SimRun;
      return { ...item, artifacts: parseArtifacts(item.artifacts) };
    }),
    results: results.map(asSimResult).filter((result): result is SimResult => result !== null),
  };
}

export function slimSimStore(store: SimStore | null): SimStore | null {
  if (!store) return null;
  const artifacts = liveArtifacts(store);
  return {
    artifacts,
    catalog: store.catalog?.length ? store.catalog.map((item) => ({ ...item })) : undefined,
    runs: store.runs.map((run) => ({
      id: run.id,
      number: run.number,
      name: run.name,
      skyCommandVersion: run.skyCommandVersion,
      droneVersion: run.droneVersion,
      tester: run.tester,
      startedAt: run.startedAt,
      completedAt: run.completedAt,
      notes: run.notes,
      artifacts: (run.artifacts ?? []).map((item) => ({
        id: item.id,
        packageName: item.packageName,
        filename: item.filename,
      })),
    })),
    results: store.results.map((result) => ({
      id: result.id,
      testRunId: result.testRunId,
      testCaseId: result.testCaseId,
      status: result.status,
      notes: result.notes,
      executedAt: result.executedAt,
      tester: result.tester,
      name: result.name,
      code: result.code,
      logs: parseLogs(result.logs),
    })),
  };
}

export function readSimStore(): SimStore | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SIM_STORE_KEY);
    if (!raw) return null;
    const rewritten = raw
      .replaceAll("geofence-violation", "no-fly-zone-violation")
      .replaceAll("Geofence violation", "No fly zone violation")
      .replaceAll("Geofence", "No fly zone")
      .replaceAll("geofence", "no fly zone");
    return asStore(JSON.parse(rewritten));
  } catch {
    return null;
  }
}

export function cacheSimStore(store: SimStore | null) {
  if (typeof window === "undefined") return;
  const slim = slimSimStore(store);
  if (!slim) return;
  try {
    window.localStorage.setItem(SIM_CACHE_KEY, JSON.stringify(slim));
  } catch {
    /* quota */
  }
}

export function readCachedSimStore(): SimStore | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SIM_CACHE_KEY);
    if (!raw) return null;
    return slimSimStore(asStore(JSON.parse(raw)));
  } catch {
    return null;
  }
}

export function artifactKey(store: SimStore | null): string {
  if (!store) return "";
  return liveArtifacts(store)
    .map((item) => `${item.packageName}=${item.filename}`)
    .sort()
    .join("|");
}

function storeFromSimPayload(raw: unknown): SimStore | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as { sim?: unknown; store?: unknown };
  return asStore(data.sim) ?? asStore(data.store) ?? asStore(raw);
}

function localSimUrls() {
  const urls: string[] = [];
  if (typeof window !== "undefined" && window.location.protocol === "http:") {
    urls.push(`${window.location.origin}/api/sim-local/hub-snapshot/`, `${window.location.origin}/api/sim-local/data/`);
    urls.push(`${SIM_APP_URL}/api/hub-snapshot`, `${SIM_APP_URL}/api/data`);
  }
  return urls;
}

/** Live results from the Gitea SIM app running on this computer. */
export async function fetchLocalSimStore(): Promise<SimStore | null> {
  if (typeof window === "undefined") return null;
  const stamp = Date.now();
  for (const url of localSimUrls()) {
    try {
      const target = `${url}${url.includes("?") ? "&" : "?"}t=${stamp}`;
      const response = await fetch(target, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) continue;
      const store = slimSimStore(storeFromSimPayload(await response.json()));
      if (store) return store;
    } catch {
      // Sim app is not running on this computer, or this page is HTTPS.
    }
  }
  return null;
}

function asStatus(raw: unknown): SimStatus {
  const value = String(raw ?? "")
    .trim()
    .toLowerCase()
    .replaceAll(" ", "_");
  if (value === "pass") return "passed";
  if (value === "fail") return "failed";
  if (value === "block") return "blocked";
  if (value === "passed" || value === "failed" || value === "blocked" || value === "not_tested" || value === "not_applicable") {
    return value;
  }
  return "not_tested";
}

function hubResult(status: SimStatus | string): RunResult | null {
  if (status === "passed") return "Pass";
  if (status === "failed") return "Fail";
  if (status === "blocked") return "Blocked";
  return null;
}

function scoredResults(store: SimStore, runId: string | undefined) {
  if (!runId) return [];
  return store.results.filter((result) => result.testRunId === runId && hubResult(result.status) !== null);
}

export function scoredByMission(store: SimStore): SimResult[] {
  const runs = [...store.runs].sort((a, b) => (b.startedAt || "").localeCompare(a.startedAt || ""));
  const runRank = new Map(runs.map((run, index) => [run.id, index]));
  const latest = new Map<string, SimResult>();
  for (const result of store.results) {
    if (hubResult(result.status) === null) continue;
    const previous = latest.get(result.testCaseId);
    if (!previous) {
      latest.set(result.testCaseId, result);
      continue;
    }
    const previousTime = previous.executedAt || "";
    const nextTime = result.executedAt || "";
    if (nextTime !== previousTime) {
      if (nextTime > previousTime) latest.set(result.testCaseId, result);
      continue;
    }
    const previousRank = runRank.get(previous.testRunId) ?? Number.MAX_SAFE_INTEGER;
    const nextRank = runRank.get(result.testRunId) ?? Number.MAX_SAFE_INTEGER;
    if (nextRank <= previousRank) latest.set(result.testCaseId, result);
  }
  const extras: string[] = [];
  for (const result of store.results) {
    if (!latest.has(result.testCaseId)) continue;
    if (SUITE.some((item) => item.id === result.testCaseId) || extras.includes(result.testCaseId)) continue;
    extras.push(result.testCaseId);
  }
  const ordered: SimResult[] = [];
  for (const mission of SUITE) {
    const hit = latest.get(mission.id);
    if (hit) ordered.push(hit);
  }
  for (const id of extras) {
    const hit = latest.get(id);
    if (hit) ordered.push(hit);
  }
  for (const result of latest.values()) {
    if (!ordered.includes(result)) ordered.push(result);
  }
  return ordered;
}

function statusMark(store: SimStore, runId: string | undefined) {
  return scoredResults(store, runId)
    .map((result) => `${result.testCaseId}:${result.status}:${result.notes ?? ""}`)
    .sort()
    .join("|");
}


export function latestSimRun(store: SimStore): SimRun | null {
  if (!store.runs.length) return null;
  return [...store.runs].sort((a, b) => (b.startedAt || "").localeCompare(a.startedAt || ""))[0];
}

export function latestScoredSimRun(store: SimStore): SimRun | null {
  const ranked = [...store.runs].sort((a, b) => (b.startedAt || "").localeCompare(a.startedAt || ""));
  return ranked.find((run) => scoredResults(store, run.id).length > 0) ?? null;
}

export function simKey(store: SimStore | null): string {
  if (!store) return "";
  const run = latestScoredSimRun(store) ?? latestSimRun(store);
  const scored = scoredResults(store, run?.id);
  const artifacts = liveArtifacts(store)
    .map((item) => item.filename)
    .join("|");
  const logs = scored
    .flatMap((result) => result.logs ?? [])
    .map((item) => item.filename)
    .join("|");
  return `${run?.startedAt ?? ""}|${run?.id ?? ""}|${scored.length}|${statusMark(store, run?.id)}|${artifacts}|${logs}`;
}

function resultRank(status: string | undefined) {
  if (hubResult(status ?? "")) return 2;
  if (status === "not_applicable") return 1;
  return 0;
}

function mergeResults(left: SimResult[], right: SimResult[]): SimResult[] {
  const map = new Map<string, SimResult>();
  for (const result of [...right, ...left]) {
    const key = `${result.testRunId}:${result.testCaseId}`;
    const previous = map.get(key);
    if (!previous) {
      map.set(key, result);
      continue;
    }
    const nextRank = resultRank(result.status);
    const prevRank = resultRank(previous.status);
    const logs = parseLogs(result.logs).length ? result.logs : previous.logs;
    if (nextRank > prevRank) {
      map.set(key, { ...result, logs });
      continue;
    }
    if (nextRank === prevRank && (result.executedAt || "") > (previous.executedAt || "")) {
      map.set(key, { ...result, logs });
      continue;
    }
    map.set(key, { ...previous, logs });
  }
  return [...map.values()];
}

function mergeRuns(left: SimRun[], right: SimRun[]): SimRun[] {
  const map = new Map<string, SimRun>();
  for (const run of [...right, ...left]) {
    const previous = map.get(run.id);
    if (!previous) {
      map.set(run.id, run);
      continue;
    }
    map.set(run.id, {
      ...previous,
      ...run,
      completedAt: run.completedAt || previous.completedAt,
      artifacts: (run.artifacts?.length ? run.artifacts : previous.artifacts) ?? [],
    });
  }
  return [...map.values()].sort((a, b) => (b.startedAt || "").localeCompare(a.startedAt || ""));
}

function mergeStores(left: SimStore, right: SimStore): SimStore {
  const artifacts = preferArtifactList(left, right);
  return {
    artifacts: artifacts.length ? artifacts : liveArtifacts(left),
    runs: mergeRuns(left.runs, right.runs),
    results: mergeResults(left.results, right.results),
  };
}

/** First argument is the live SIM save (API or just-written store). Its .deb list wins. */
export function preferSim(live: SimStore | null, fallback: SimStore | null): SimStore | null {
  const left = slimSimStore(live);
  const right = slimSimStore(fallback);
  if (!left) return right;
  if (!right) return left;
  return mergeStores(left, right);
}

export function artifactsOf(store: SimStore, run: SimRun | null): SimArtifact[] {
  const live = liveArtifacts(store);
  if (live.length) return live;
  return parseArtifacts(run?.artifacts);
}

export type SimRunSummary = {
  name: string;
  startedAt: string;
  tester: string;
  passed: number;
  failed: number;
  blocked: number;
  scored: number;
  artifacts: SimArtifact[];
  openRunName: string;
};

export function summarizeSim(store: SimStore | null): SimRunSummary | null {
  if (!store) return null;
  const scoredRun = latestScoredSimRun(store);
  const latest = latestSimRun(store);
  const run = scoredRun ?? latest;
  const artifacts = artifactsOf(store, run);
  if (!run) {
    if (!artifacts.length) return null;
    return {
      name: "Last successful artifacts",
      startedAt: "",
      tester: "",
      passed: 0,
      failed: 0,
      blocked: 0,
      scored: 0,
      artifacts,
      openRunName: "",
    };
  }
  const scored = scoredResults(store, run.id);
  const openRunName = latest && scoredRun && latest.id !== scoredRun.id ? latest.name : "";
  return {
    name: run.name,
    startedAt: run.startedAt,
    tester: run.tester || "",
    passed: scored.filter((result) => result.status === "passed").length,
    failed: scored.filter((result) => result.status === "failed").length,
    blocked: scored.filter((result) => result.status === "blocked").length,
    scored: scored.length,
    artifacts,
    openRunName,
  };
}

function fileFor(artifacts: SimArtifact[], packageName: string) {
  return artifacts.find((item) => item.packageName === packageName)?.filename ?? "";
}

export function buildFromSim(store: SimStore, run: SimRun | null): SoftwareBuild | null {
  const artifacts = artifactsOf(store, run);
  const skyCommand = fileFor(artifacts, "web-ground-control");
  const gcs = fileFor(artifacts, "mission-planner");
  const autonomyNode = fileFor(artifacts, "tective-simulator") || fileFor(artifacts, "autonomy-node");
  const skyHive = fileFor(artifacts, "skycommand-db");
  if (!skyCommand && !gcs && !autonomyNode && !skyHive) return null;
  const stamp = [skyCommand, gcs, autonomyNode, skyHive].filter(Boolean).join(" ").replaceAll(/[^a-z0-9]+/gi, "-").slice(0, 56);
  return {
    id: `sim-${stamp || "packages"}`,
    label: "SIM Flight Testing packages",
    jenkins: "",
    px4: "",
    skyCommand,
    skyHive,
    gcs,
    autonomyNode,
    notes: run
      ? [`From ${run.name}.`, run.skyCommandVersion ? `SkyCommand ${run.skyCommandVersion}.` : "", run.droneVersion ? `Drone ${run.droneVersion}.` : ""]
          .filter(Boolean)
          .join(" ")
      : "From SIM Flight Testing.",
  };
}

function missionOf(id: string) {
  return missionById(id);
}

function catalogName(store: SimStore, id: string) {
  const hit = store.catalog?.find((item) => item.id === id);
  return hit?.name?.trim() || hit?.code?.trim() || "";
}

function extraSimIds(store: SimStore, scored: SimResult[]) {
  const ids: string[] = [];
  const add = (id: string) => {
    if (!id || SUITE.some((item) => item.id === id) || ids.includes(id)) return;
    ids.push(id);
  };
  for (const entry of store.catalog ?? []) add(entry.id);
  for (const result of scored) add(result.testCaseId);
  return ids;
}

function simCasesFromRun(hub: HubState, store: SimStore, scored: SimResult[]): TestCase[] {
  const byId = new Map(hub.testCases.map((item) => [item.id, item]));
  const extras = extraSimIds(store, scored);
  for (const [index, id] of extras.entries()) {
    const existing = byId.get(id);
    const result = scored.find((item) => item.testCaseId === id);
    const entry = store.catalog?.find((item) => item.id === id);
    const code = result?.code || entry?.code || simCodeOf(id, SUITE.length + index + 1);
    const name =
      result?.name ||
      entry?.name ||
      catalogName(store, id) ||
      simMissionName(id) ||
      code ||
      "SIM mission";
    const mission = missionOf(id);
    byId.set(id, {
      id,
      code,
      name,
      missionType: existing?.missionType || entry?.category || mission?.category || "Simulator",
      environment: "Simulator",
      steps: existing?.steps.length
        ? existing.steps
        : (mission?.steps.map((step) => `${step.label}: ${step.instruction}`) ?? []),
      expected: existing?.expected || mission?.expectedBehavior || "",
    });
  }
  return [...byId.values()];
}

export function applySimLastRun(hub: HubState, store: SimStore | null): HubState {
  if (!store) return hub;
  const run = latestScoredSimRun(store);
  const build = buildFromSim(store, run ?? latestSimRun(store));
  let next = hub;
  if (build) {
    next = {
      ...next,
      builds: [build, ...next.builds.filter((item) => !item.id.startsWith("sim-"))],
      drones: next.drones.map((drone) =>
        isAirframe(drone) && (!drone.buildId || drone.buildId.startsWith("sim-"))
          ? { ...drone, buildId: build.id }
          : drone
      ),
    };
  }
  const scored = scoredByMission(store);
  if (!run && !scored.length) return next;
  const sourceRun = run ?? latestSimRun(store);
  if (!sourceRun) return next;
  const buildId = build?.id ?? next.builds.find((item) => item.id.startsWith("sim-"))?.id ?? "";

  next = { ...next, testCases: simCasesFromRun(next, store, scored) };
  const problems = scored.filter(
    (result) => result.status === "failed" || result.status === "blocked"
  );

  const incomingEvidence: Evidence[] = problems.flatMap((result) =>
    (result.logs ?? []).map((log, index) => ({
      id: `${EVIDENCE_PREFIX}${result.testCaseId}-${index}`,
      kind: "SIM log" as const,
      filename: log.filename,
      droneId: null,
      testRunId: `${RUN_PREFIX}${result.testRunId}-${result.testCaseId}`,
      issueId: `${ISSUE_PREFIX}${result.testCaseId}`,
      buildId,
      notes: [
        log.rel ? `path: ${log.rel}` : "",
        [log.drone, log.service].filter(Boolean).join(" · "),
        log.snippet?.trim() || "",
      ]
        .filter(Boolean)
        .join("\n"),
    })),
  );
  const sameRun = next.runs.some((item) => item.id.startsWith(`${RUN_PREFIX}${sourceRun.id}-`));
  const simEvidence = incomingEvidence.length
    ? incomingEvidence
    : sameRun
      ? next.evidence.filter((item) => item.id.startsWith(EVIDENCE_PREFIX))
      : [];

  const simRuns: TestRun[] = scored.map((result) => {
    const fromRun = store.runs.find((item) => item.id === result.testRunId) ?? sourceRun;
    const evidenceIds = simEvidence
      .filter((item) => item.testRunId === `${RUN_PREFIX}${result.testRunId}-${result.testCaseId}`)
      .map((item) => item.id);
    return {
      id: `${RUN_PREFIX}${result.testRunId}-${result.testCaseId}`,
      testCaseId: result.testCaseId,
      droneId: "",
      buildId,
      startedAt: result.executedAt || fromRun.startedAt,
      environment: "Simulator",
      result: hubResult(result.status) ?? "Not run",
      duration: "—",
      notes: [
        `SIM Flight Testing · ${fromRun.name}`,
        fromRun.tester ? `Tester ${fromRun.tester}` : "",
        fromRun.skyCommandVersion ? `SkyCommand ${fromRun.skyCommandVersion}` : "",
        fromRun.droneVersion ? `Drone ${fromRun.droneVersion}` : "",
        result.notes?.trim() || "",
      ]
        .filter(Boolean)
        .join(". "),
      measurements: "",
      issueIds:
        result.status === "failed" || result.status === "blocked"
          ? [`${ISSUE_PREFIX}${result.testCaseId}`]
          : [],
      evidenceIds,
      reportId: REPORT_ID,
    };
  });

  const simIssues: Issue[] = problems.map((result) => {
    const testCase = next.testCases.find((item) => item.id === result.testCaseId);
    const mission = missionOf(result.testCaseId);
    const failed = result.status === "failed";
    const previous = next.issues.find((issue) => issue.id === `${ISSUE_PREFIX}${result.testCaseId}`);
    return {
      id: `${ISSUE_PREFIX}${result.testCaseId}`,
      title: `${testCase?.code ?? result.testCaseId} ${testCase?.name ?? mission?.name ?? result.testCaseId}`,
      severity: failed ? "HIGH" : "MEDIUM",
      status: previous?.status && previous.status !== "RESOLVED" ? previous.status : "OPEN",
      droneId: null,
      buildId,
      testRunId: `${RUN_PREFIX}${result.testRunId}-${result.testCaseId}`,
      missionType: testCase?.missionType || mission?.category || "Simulator",
      environment: "Simulator",
      stepsToReproduce: (testCase?.steps || mission?.steps.map((step) => `${step.label}: ${step.instruction}`) || [
        mission?.procedure ?? "Fly the mission in SkyCommand, then record the result in SIM Flight Testing.",
      ]).join("\n"),
      expected: testCase?.expected || mission?.expectedBehavior || "",
      actual: [
        result.notes?.trim() ||
          (failed
            ? "FAIL in the last SIM Flight Testing run. No notes were written."
            : "BLOCKED in the last SIM Flight Testing run. No notes were written."),
        (result.logs ?? []).length
          ? `Matched SIM log: ${(result.logs ?? []).map((item) => item.filename).join(", ")}.`
          : "",
      ]
        .filter(Boolean)
        .join(" "),
      assignee: result.tester || sourceRun.tester || next.operator,
      retestResult: failed
        ? `Retest ${testCase?.name ?? result.testCaseId} on the next SIM run.`
        : "Blocked in SIM. Clear the blocker, then retest.",
      createdAt: result.executedAt || sourceRun.startedAt,
    };
  });

  const passed = scored.filter((result) => result.status === "passed").length;
  const failed = problems.filter((result) => result.status === "failed").length;
  const blocked = problems.filter((result) => result.status === "blocked").length;
  const overall: RunResult =
    failed > 0 ? "Fail" : blocked > 0 ? "Blocked" : passed > 0 ? "Pass" : "Not run";

  const report = {
    id: REPORT_ID,
    title: `SIM Flight Testing — ${sourceRun.name}`,
    date: (sourceRun.startedAt || "").slice(0, 10),
    droneIds: [] as string[],
    runIds: simRuns.map((item) => item.id),
    summary: [
      `${sourceRun.name}. Tester ${sourceRun.tester || "not set"}.`,
      sourceRun.skyCommandVersion ? `SkyCommand ${sourceRun.skyCommandVersion}.` : "",
      sourceRun.droneVersion ? `Drone software ${sourceRun.droneVersion}.` : "",
      build?.skyCommand ? `${build.skyCommand}.` : "",
      `${passed} pass, ${failed} fail, ${blocked} blocked of ${scored.length} scored missions.`,
    ]
      .filter(Boolean)
      .join(" "),
    overall,
  };

  return {
    ...next,
    testCases: next.testCases,
    runs: [...simRuns, ...next.runs.filter((item) => !item.id.startsWith(RUN_PREFIX))],
    issues: [...simIssues, ...next.issues.filter((item) => !item.id.startsWith(ISSUE_PREFIX))],
    reports: [report, ...next.reports.filter((item) => item.id !== REPORT_ID)],
    evidence: [...simEvidence, ...next.evidence.filter((item) => !item.id.startsWith(EVIDENCE_PREFIX))],
  };
}
