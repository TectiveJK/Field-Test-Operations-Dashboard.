import snapshot from "@/lib/gnss-log-snapshot.json";
import { extractPdfText, parseReporterExport } from "@/lib/reporter-parse";
import type { ReporterFlight, ReporterStore } from "@/lib/reporter-import";
import { todayIso } from "@/lib/format";

export const GNSS_IMPORTS_KEY = "tective-ftod-gnss-imports-v1";

export type GnssFlight = {
  id: string;
  date: string;
  drone: string;
  time: string;
  flights: number;
  minutes: number | null;
  notes: string;
  source: string;
  imported?: boolean;
};

export type GnssExclusion = {
  date: string;
  decision: string;
};

export type GnssSnapshot = {
  source: string;
  caveat: string;
  flights: GnssFlight[];
  exclusions: GnssExclusion[];
};

export const GNSS_SNAPSHOT: GnssSnapshot = {
  source: snapshot.source,
  caveat: snapshot.caveat,
  flights: snapshot.flights.map((item) => ({ ...item })),
  exclusions: snapshot.exclusions.map((item) => ({ ...item })),
};

export type GnssTotals = {
  flights: number;
  minutes: number;
  hours: number;
  withoutDuration: number;
};

export const GNSS_HOUR_TARGET = 100;

export function gnssHourProgress(hours: number) {
  const flown = Number.isFinite(hours) ? Math.max(0, hours) : 0;
  const remaining = Math.max(0, GNSS_HOUR_TARGET - flown);
  const value = Math.min(flown, GNSS_HOUR_TARGET);
  const percent = (value / GNSS_HOUR_TARGET) * 100;
  return { flown, remaining, value, percent, target: GNSS_HOUR_TARGET };
}

export function flightKey(item: GnssFlight) {
  return `${item.date}|${item.drone}|${item.time}|${item.source}|${item.notes}`;
}

export function asGnssFlight(raw: unknown): GnssFlight | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Partial<GnssFlight>;
  const date = String(item.date ?? "").trim();
  const source = String(item.source ?? "").trim();
  if (!date && !source) return null;
  const minutesRaw = item.minutes == null ? Number.NaN : Number(item.minutes);
  const parsedMinutes = Number.isFinite(minutesRaw) ? minutesRaw : null;
  const drone = String(item.drone ?? "Unspecified").trim() || "Unspecified";
  const time = String(item.time ?? "").trim();
  const notes = String(item.notes ?? "").trim();
  const flights = Math.max(1, Math.round(Number(item.flights) || 1));
  return {
    id: String(item.id ?? `${date}|${drone}|${time}|${source}|${notes}`),
    date,
    drone,
    time,
    flights,
    minutes: parsedMinutes,
    notes: String(item.notes ?? "").trim(),
    source,
    imported: Boolean(item.imported),
  };
}

export function slimGnssImports(items: GnssFlight[] | null | undefined): GnssFlight[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const next: GnssFlight[] = [];
  for (const raw of items) {
    const item = asGnssFlight(raw);
    if (!item?.imported) continue;
    const key = flightKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    next.push(item);
  }
  return next;
}

export function mergeGnssFlights(base: GnssFlight[], extra: GnssFlight[]) {
  const seen = new Set(base.map(flightKey));
  const merged = [...base];
  for (const item of extra) {
    const parsed = asGnssFlight(item);
    if (!parsed) continue;
    const key = flightKey(parsed);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(parsed);
  }
  return merged.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
}

export function gnssTotals(flights: GnssFlight[]): GnssTotals {
  let counted = 0;
  let minutes = 0;
  let withoutDuration = 0;
  for (const item of flights) {
    counted += item.flights;
    if (item.minutes == null) withoutDuration += item.flights;
    else minutes += item.minutes;
  }
  return {
    flights: counted,
    minutes,
    hours: minutes / 60,
    withoutDuration,
  };
}

export function formatHours(hours: number) {
  if (!Number.isFinite(hours) || hours <= 0) return "0.00 h";
  const whole = Math.floor(hours + 1e-9);
  const minutes = Math.round((hours - whole) * 60);
  if (minutes === 60) return `${(whole + 1).toFixed(2)} h (${whole + 1} h 0 min)`;
  return `${hours.toFixed(2)} h (${whole} h ${minutes} min)`;
}

export function droneSummaries(flights: GnssFlight[]) {
  const map = new Map<string, GnssTotals & { drone: string }>();
  for (const item of flights) {
    const current = map.get(item.drone) ?? {
      drone: item.drone,
      flights: 0,
      minutes: 0,
      hours: 0,
      withoutDuration: 0,
    };
    current.flights += item.flights;
    if (item.minutes == null) current.withoutDuration += item.flights;
    else current.minutes += item.minutes;
    map.set(item.drone, current);
  }
  return [...map.values()]
    .map((item) => ({ ...item, hours: item.minutes / 60 }))
    .sort((a, b) => a.drone.localeCompare(b.drone));
}

export function readGnssImports(): GnssFlight[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(GNSS_IMPORTS_KEY);
    if (!raw) return [];
    return slimGnssImports(JSON.parse(raw) as GnssFlight[]);
  } catch {
    return [];
  }
}

export function cacheGnssImports(items: GnssFlight[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GNSS_IMPORTS_KEY, JSON.stringify(slimGnssImports(items)));
  } catch {
    /* quota */
  }
}

export function liveGnssFlights(extra: GnssFlight[] = []) {
  return mergeGnssFlights(GNSS_SNAPSHOT.flights, extra);
}

export function gnssImportKey(items: GnssFlight[] | null | undefined) {
  return slimGnssImports(items)
    .map((item) => `${flightKey(item)}|${item.minutes ?? ""}`)
    .sort()
    .join(";");
}

const GNSS_HINT =
  /gnss[\s-]*denied|gps[\s-]*denied|denied\s+(?:mode|gnss|gps)|without\s+gnss|no[\s-]*gnss|gnss\s+involvement|gnss\s+test|gnss\s+mission|gnss\s+landing|gnss\s+precision/i;

export function durationMinutes(raw: string): number | null {
  const text = String(raw ?? "").trim();
  if (!text) return null;
  if (/^(n\/a|none|unknown|not recorded)$/i.test(text)) return null;
  if (/not recorded/i.test(text) && !/\d/.test(text.replace(/not recorded/gi, ""))) return null;
  const minAndSec = text.match(
    /(\d+(?:\.\d+)?)\s*min(?:ute)?s?\s*(?:and\s+)?(\d+(?:\.\d+)?)\s*sec(?:ond)?s?/i
  );
  if (minAndSec) return Number(minAndSec[1]) + Number(minAndSec[2]) / 60;
  const hm = text.match(/(\d+)\s*h(?:ours?)?\s*(\d+(?:\.\d+)?)\s*m(?:in(?:ute)?s?)?/i);
  if (hm) return Number(hm[1]) * 60 + Number(hm[2]);
  const clockOnly = text.match(/^(?:approx(?:imately)?\s+)?(\d{1,2}):(\d{2})(?::(\d{2}))?\s*$/i);
  if (clockOnly) {
    const hours = Number(clockOnly[1]);
    const minutes = Number(clockOnly[2]);
    const seconds = Number(clockOnly[3] || 0);
    if (hours < 24 && minutes < 60 && seconds < 60 && (hours > 0 || minutes > 0 || seconds > 0)) {
      return hours * 60 + minutes + seconds / 60;
    }
  }
  const minutes = text.match(/(\d+(?:\.\d+)?)\s*min(?:ute)?s?\b/i);
  if (minutes) return Number(minutes[1]);
  const hoursOnly = text.match(/(\d+(?:\.\d+)?)\s*h(?:ours?)?\b/i);
  if (hoursOnly) return Number(hoursOnly[1]) * 60;
  const plain = Number(text);
  if (Number.isFinite(plain) && plain > 0 && plain < 24 * 60) return plain;
  return null;
}

function looksGnss(text: string) {
  return GNSS_HINT.test(text);
}

function stampDate(iso: string) {
  if (/^\d{4}-\d{2}-\d{2}/.test(iso)) return iso.slice(0, 10);
  return todayIso();
}

function stampTime(iso: string, fallback: string) {
  const match = iso.match(/T(\d{2}:\d{2})/);
  if (match) return match[1];
  const clock = fallback.match(/\b(\d{1,2}:\d{2})\b/);
  return clock ? clock[1].padStart(5, "0") : "";
}

function droneFromText(text: string) {
  const match = text.match(/\b(?:ReFly|Refly)[\s-]*(?:IBB[\s-]*)?(\d{3})\b/i);
  if (match) return `ReFly-${match[1]}`;
  const short = text.match(/\b(?:ReFly|Refly|drone)[\s-]*(\d{1,3})\b/i);
  if (short) return `ReFly-${short[1].padStart(3, "0")}`;
  const sky = text.match(/\bSkyHive[\s-]*SF[\s-]*(\d{3})\b/i);
  if (sky) return `SkyHive-SF-${sky[1]}`;
  return "Unspecified";
}

function parseDmy(text: string) {
  const match = text.match(/\b(?:Date\s*:?\s*)?(\d{1,2})[./-](\d{1,2})[./-](\d{2}|\d{4})\b/i);
  if (!match) return "";
  let year = Number(match[3]);
  if (year < 100) year += 2000;
  const day = Number(match[1]);
  const month = Number(match[2]);
  if (year < 2020 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) return "";
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function reportDate(text: string, source: string) {
  const iso = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (iso) return iso[1];
  return parseLooseDate(text) || parseLooseDate(source) || parseDmy(text) || todayIso();
}

function labeledLine(block: string, label: string) {
  const escaped = label.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return block.match(new RegExp(`(?:^|\\n)\\s*${escaped}\\s*:\\s*([^\\n]+)`, "i"))?.[1]?.trim() ?? "";
}

function flightsFromNarrative(text: string, source: string, reportGnss: boolean): GnssFlight[] {
  const starts = [
    ...text.matchAll(/(?:^|\n)\s*(?:(\d{1,2}:\d{2})\s*[\u2013\u2014-]\s*)?Flight\s+(\d+)\b/gi),
  ];
  if (!starts.length) return [];
  const date = reportDate(text, source);
  const fallbackDrone = droneFromText(text);
  const rows: GnssFlight[] = [];
  for (let index = 0; index < starts.length; index++) {
    const match = starts[index];
    const start = match.index ?? 0;
    const end = starts[index + 1]?.index ?? text.length;
    const block = text.slice(start, end);
    const mode = labeledLine(block, "Flight Mode");
    if (!reportGnss && !looksGnss(block) && !looksGnss(mode)) continue;
    const durationRaw = labeledLine(block, "Flight Duration") || labeledLine(block, "Duration");
    const minutes = durationMinutes(durationRaw);
    const number = match[2] || String(index + 1);
    const clock = match[1] || "";
    const drone = droneFromText(block) === "Unspecified" ? fallbackDrone : droneFromText(block);
    rows.push({
      id: `imp-${source}-f${number}`,
      date,
      drone,
      time: clock ? clock.padStart(5, "0") : "",
      flights: 1,
      minutes,
      notes: [mode ? `Modes ${mode}` : "GNSS-denied from imported field report", minutes == null ? "Duration not stated" : ""]
        .filter(Boolean)
        .join(". "),
      source,
      imported: true,
    });
  }
  return rows;
}

function flightsFromReporter(store: ReporterStore, source: string, wholeReportGnss: boolean): GnssFlight[] {
  const rows: GnssFlight[] = [];
  for (const flight of store.flights) {
    const blob = [
      flight.modes.join(" "),
      flight.mission,
      flight.anomalies,
      flight.objective,
      flight.objectiveType,
      flight.objectiveType2,
      flight.result,
    ].join("\n");
    const gnss = wholeReportGnss || looksGnss(blob) || flight.modes.some((mode) => looksGnss(mode));
    if (!gnss) continue;
    const minutes = durationMinutes(flight.duration);
    rows.push({
      id: `imp-${source}-${flight.number}-${stampDate(flight.dateTime)}-${stampTime(flight.dateTime, "")}`,
      date: stampDate(flight.dateTime),
      drone: droneFromText([flight.equipment.join(" "), flight.vehiclePlate, blob].join(" ")),
      time: stampTime(flight.dateTime, flight.duration),
      flights: 1,
      minutes,
      notes: gnssNote(flight, minutes),
      source,
      imported: true,
    });
  }
  return rows;
}

function gnssNote(flight: ReporterFlight, minutes: number | null) {
  const modes = flight.modes.filter(Boolean).join(", ");
  const bits = [
    modes ? `Modes ${modes}` : "GNSS-denied from imported field report",
    minutes == null ? "Duration not stated" : "",
    flight.mission ? flight.mission.slice(0, 140) : "",
  ].filter(Boolean);
  return bits.join(". ");
}

function flightsFromText(text: string, source: string): GnssFlight[] {
  if (!looksGnss(text) && !/flight\s+\d+/i.test(text) && !/field test report/i.test(text)) return [];
  const reportGnss = looksGnss(text);
  const reporter = parseReporterExport(text);
  if (reporter?.flights.length) {
    const fromStore = flightsFromReporter(reporter, source, reportGnss);
    if (fromStore.length) return fromStore;
    if (reportGnss) return flightsFromReporter(reporter, source, true);
  }
  const narrative = flightsFromNarrative(text, source, reportGnss);
  if (narrative.length) return narrative;
  if (!reportGnss) return [];
  const date = reportDate(text, source);
  const drone = droneFromText(text);
  const minutes = sumDurationMentions(text);
  if (minutes == null) return [];
  return [
    {
      id: `imp-${source}-all`,
      date,
      drone,
      time: "",
      flights: Math.max(1, (text.match(/\bFlight\s+\d+\b/gi) || []).length || 1),
      minutes,
      notes: "GNSS-denied duration taken from the imported field report",
      source,
      imported: true,
    },
  ];
}

function sumDurationMentions(text: string) {
  const hits = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(?:min(?:ute)?s?)\b/gi)];
  if (!hits.length) return null;
  const total = hits.reduce((sum, match) => sum + Number(match[1]), 0);
  return Number.isFinite(total) && total > 0 ? total : null;
}

function parseLooseDate(text: string) {
  const match = text.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+(20\d{2})\b/i
  );
  if (!match) return "";
  const months: Record<string, string> = {
    jan: "01",
    january: "01",
    feb: "02",
    february: "02",
    mar: "03",
    march: "03",
    apr: "04",
    april: "04",
    may: "05",
    jun: "06",
    june: "06",
    jul: "07",
    july: "07",
    aug: "08",
    august: "08",
    sep: "09",
    sept: "09",
    september: "09",
    oct: "10",
    october: "10",
    nov: "11",
    november: "11",
    dec: "12",
    december: "12",
  };
  const month = months[match[2].toLowerCase()];
  if (!month) return "";
  return `${match[3]}-${month}-${match[1].padStart(2, "0")}`;
}

function readU16(view: DataView, offset: number) {
  return view.getUint16(offset, true);
}

function readU32(view: DataView, offset: number) {
  return view.getUint32(offset, true);
}

async function inflateZip(bytes: Uint8Array) {
  if (typeof DecompressionStream !== "function") throw new Error("deflate");
  const copy = new Uint8Array(bytes);
  const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function findEocd(view: DataView, length: number) {
  const min = Math.max(0, length - 22 - 65535);
  for (let i = length - 22; i >= min; i--) {
    if (readU32(view, i) === 0x06054b50) return i;
  }
  return -1;
}

async function zipPayload(bytes: Uint8Array, method: number, start: number, compressed: number) {
  const payload = bytes.subarray(start, start + compressed);
  if (method === 0) return payload;
  if (method === 8) return inflateZip(payload);
  throw new Error("zip");
}

async function zipFile(bytes: Uint8Array, name: string) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const latin = new TextDecoder("latin1");
  const eocd = findEocd(view, bytes.length);
  if (eocd >= 0) {
    const entries = readU16(view, eocd + 10);
    let offset = readU32(view, eocd + 16);
    for (let i = 0; i < entries && offset + 46 <= bytes.length; i++) {
      if (readU32(view, offset) !== 0x02014b50) break;
      const method = readU16(view, offset + 10);
      const compressed = readU32(view, offset + 20);
      const nameLen = readU16(view, offset + 28);
      const extraLen = readU16(view, offset + 30);
      const commentLen = readU16(view, offset + 32);
      const localOffset = readU32(view, offset + 42);
      const fileName = latin.decode(bytes.subarray(offset + 46, offset + 46 + nameLen));
      if (fileName === name && localOffset + 30 <= bytes.length) {
        const nameLenL = readU16(view, localOffset + 26);
        const extraLenL = readU16(view, localOffset + 28);
        const start = localOffset + 30 + nameLenL + extraLenL;
        return zipPayload(bytes, method, start, compressed);
      }
      offset += 46 + nameLen + extraLen + commentLen;
    }
  }
  let offset = 0;
  while (offset + 30 < bytes.length) {
    if (readU32(view, offset) !== 0x04034b50) break;
    const flags = readU16(view, offset + 6);
    const method = readU16(view, offset + 8);
    const compressed = readU32(view, offset + 18);
    const nameLen = readU16(view, offset + 26);
    const extraLen = readU16(view, offset + 28);
    const fileName = latin.decode(bytes.subarray(offset + 30, offset + 30 + nameLen));
    const start = offset + 30 + nameLen + extraLen;
    if (!(flags & 0x8) && fileName === name) {
      return zipPayload(bytes, method, start, compressed);
    }
    if (flags & 0x8) break;
    offset = start + compressed;
  }
  return null;
}

function xmlToText(xml: string) {
  return xml
    .replace(/<w:tab\b[^>]*\/>/g, "\t")
    .replace(/<w:br\b[^>]*\/>/g, "\n")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/[ \t]+\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export async function extractDocxText(bytes: Uint8Array): Promise<string> {
  const xml = await zipFile(bytes, "word/document.xml");
  if (!xml) throw new Error("That Word file has no document.xml.");
  return xmlToText(new TextDecoder("utf-8", { fatal: false }).decode(xml));
}

export async function gnssFlightsFromFile(file: File): Promise<GnssFlight[]> {
  const buffer = new Uint8Array(await file.arrayBuffer());
  const name = file.name.trim() || "imported-report";
  const asText = new TextDecoder("utf-8", { fatal: false }).decode(buffer);
  let text = "";
  if (name.toLowerCase().endsWith(".docx") || asText.startsWith("PK")) {
    try {
      text = await extractDocxText(buffer);
    } catch (error) {
      if (name.toLowerCase().endsWith(".docx")) throw error;
      if (name.toLowerCase().endsWith(".pdf") || asText.startsWith("%PDF")) {
        text = await extractPdfText(buffer);
      } else {
        text = asText;
      }
    }
  }
  if (!text && (name.toLowerCase().endsWith(".pdf") || asText.startsWith("%PDF"))) {
    text = await extractPdfText(buffer);
  }
  if (!text) text = asText;
  return flightsFromText(text, name);
}
