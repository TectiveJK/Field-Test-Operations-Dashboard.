import { extractDocxText } from "@/lib/docx";
import { todayIso } from "@/lib/format";
import {
  asReporterStore,
  isEmptyReporterDraft,
  type ReporterFlight,
  type ReporterResult,
  type ReporterStore,
} from "@/lib/reporter-import";

const RESULTS = ["Pass with observations", "Pass", "Fail", "Aborted", "Pending"] as const;
const RESULT_PATTERN = RESULTS.map((item) => item.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
const FLIGHT_HEADING = new RegExp(
  `(?:^|\\n)\\s*Flight\\s+(\\d+)\\s*[\\u2014\\u2013-]\\s*(${RESULT_PATTERN})\\b`,
  "gi"
);

const FIELD_LABELS = [
  "Car / Van plate No.",
  "Test Objective Type",
  "Location",
  "Responsible",
  "Robotics & Software",
  "Robotics",
  "UAV / Aircraft Category",
  "UAV Category",
  "Equipment",
  "Weather",
  "Flight Date & Time",
  "Date / Time",
  "Flight Date",
  "Date",
  "Flight Duration",
  "Duration",
  "Flight Modes",
  "Flight log",
  "Flight Log",
  "Wireshark capture",
  "Wireshark",
  "Attachments",
];

function grab(block: string, label: string) {
  const escaped = label.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const others = FIELD_LABELS.filter((item) => item.toLowerCase() !== label.toLowerCase())
    .map((item) => item.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  const match = block.match(
    new RegExp(`${escaped}:\\s*([\\s\\S]*?)(?=\\s*(?:${others}):|\\n\\s*Flight\\s+\\d+|\\n\\n|$)`, "i")
  );
  return (match?.[1] || "").replace(/\s+/g, " ").trim();
}

function section(block: string, heading: string) {
  const escaped = heading.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = block.match(
    new RegExp(
      `${escaped}\\s*(?:\\n|:)?\\s*([\\s\\S]*?)(?=\\s*(?:Mission|Anomal|Immediate|Evidence|Conclusion|Flight\\s+\\d+)|$)`,
      "i"
    )
  );
  return (match?.[1] || "").trim();
}

function asResult(raw: string) {
  const value = raw.replace(/\s+/g, " ").trim();
  return (
    RESULTS.find((item) => value.toLowerCase().startsWith(item.toLowerCase())) ?? "Pending"
  );
}

function equipmentOf(raw: string) {
  if (!raw || raw === "N/A") return [];
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item && item !== "N/A");
}

function modesOf(raw: string) {
  if (!raw || raw === "N/A") return [];
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item && item !== "N/A");
}

function clean(value: string) {
  const text = value.replace(/\r/g, "").replace(/\s+/g, " ").trim();
  if (!text || /^(N\/A|None|None reported)$/i.test(text)) return "";
  return text;
}

function fileBase(value: string) {
  if (!value || value === "None") return "";
  return value.split(/[/\\]/).pop()?.replace(/^evidence\//, "") || value;
}

function cleanBlock(value: string) {
  const text = value.replace(/\r/g, "").trim();
  if (!text || /^(N\/A|None|None reported)$/i.test(text)) return "";
  return text;
}

function parseJsonStore(text: string): ReporterStore | null {
  try {
    return asReporterStore(JSON.parse(text));
  } catch {
    return null;
  }
}

function normalizeExport(text: string) {
  return text
    .replace(/\r/g, "")
    .replace(/\u2014/g, "—")
    .replace(/\u2013/g, "—")
    .replace(/\s+Flight\s+(\d+)\s+—/g, "\nFlight $1 —")
    .replace(/\s+Conclusion\s+/g, "\nConclusion\n")
    .replace(/\s+Mission\s+/g, "\nMission\n")
    .replace(/\s+Evidence\s+/g, "\nEvidence\n")
    .replace(/\s+Anomalies \/ Bugs\/Immediate Action\s+/g, "\nAnomalies / Bugs/Immediate Action\n");
}

function parsePreview(text: string): ReporterStore | null {
  const normalized = normalizeExport(text);
  if (!/Drone Flight Test Report/i.test(normalized) && !/Flight\s+\d+\s+—/i.test(normalized)) {
    return null;
  }
  const flightStarts = [...normalized.matchAll(new RegExp(FLIGHT_HEADING.source, "gi"))];
  if (!flightStarts.length) return null;
  const header = normalized.slice(0, flightStarts[0].index);
  const conclusionMatch = normalized.split(/^Conclusion\s*$/im).at(-1) || "";
  const conclusion = cleanBlock(
    conclusionMatch
      .replace(/Overall Result:.*$/gim, "")
      .replace(/Overall test result:\s*/i, "")
      .trim()
  );
  const types = grab(header, "Test Objective Type");
  const [objectiveType, objectiveType2] = types
    .split("/")
    .map((item) => item.trim())
    .filter((item) => item && item !== "N/A");
  const shared = {
    vehiclePlate: clean(grab(header, "Car / Van plate No.")),
    objectiveType: objectiveType || "",
    objectiveType2: objectiveType2 || "",
    objective: cleanBlock(
      header.match(
        /Test Objective(?!\s*Type)\s*(?:\n|:)\s*([\s\S]*?)(?=\s*(?:Location|Responsible|Car \/ Van|Test Objective Type|Flight\s+\d+)|$)/i
      )?.[1] || ""
    ),
    location: clean(grab(header, "Location")),
    operator: clean(grab(header, "Responsible")),
    observer: clean(grab(header, "Robotics & Software").replace(/^Robotics:\s*/i, "")),
    category: clean(
      grab(header, "UAV Category").replace(/^UAV \/ Aircraft Category:\s*/i, "") ||
        grab(header, "UAV / Aircraft Category")
    ),
    weather: clean(grab(header, "Weather")),
  };
  const flights: ReporterFlight[] = flightStarts.map((match, index) => {
    const start = match.index ?? 0;
    const end = flightStarts[index + 1]?.index ?? normalized.search(/^Conclusion\s*$/im);
    const block = normalized.slice(start, end < 0 ? undefined : end);
    const result = asResult(match[2] || "");
    const duration = clean(grab(block, "Duration").replace(/^Flight Duration:\s*/i, ""));
    const date =
      grab(block, "Flight Date & Time") ||
      grab(block, "Date / Time") ||
      grab(block, "Date") ||
      grab(block, "Flight Date");
    const dateTime = date.replace(/\s+Duration:.*$/, "").trim();
    const anomalies = cleanBlock(
      section(block, "Anomalies / Bugs/Immediate Action") || section(block, "Anomaly / Bug")
    );
    const action = cleanBlock(section(block, "Immediate Action"));
    const log = fileBase(
      clean(grab(block, "Flight log").replace(/^Flight Log:\s*/i, "").replace(/\(attached\)$/i, ""))
    );
    const pcap = fileBase(
      clean(
        (grab(block, "Wireshark capture") || grab(block, "Wireshark"))
          .replace(/^Wireshark capture:\s*/i, "")
          .replace(/\(attached\)$/i, "")
      )
    );
    const attachments = equipmentOf(clean(grab(block, "Attachments")));
    const stamp =
      dateTime && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(dateTime)
        ? dateTime.slice(0, 16)
        : `${todayIso()}T12:${String(index).padStart(2, "0")}`;
    return {
      number: Number(match[1]) || index + 1,
      ...shared,
      equipment: equipmentOf(grab(header, "Equipment") || grab(block, "Equipment")),
      dateTime: stamp,
      duration: duration === "N/A" ? "" : duration,
      modes: modesOf(grab(block, "Flight Modes")),
      mission: cleanBlock(section(block, "Mission")),
      anomalies:
        action && anomalies && !anomalies.includes(action) ? `${anomalies}\n\n${action}` : anomalies || action,
      action: "",
      result,
      logName: log,
      captureName: pcap,
      attachments,
    };
  });
  const store = { conclusion, flights };
  return isEmptyReporterDraft(store) ? null : store;
}

function headerLine(text: string, label: string) {
  const escaped = label.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.match(new RegExp(`(?:^|\\n)\\s*${escaped}\\s*:\\s*([^\\n]+)`, "i"))?.[1]?.trim() ?? "";
}

function narrativeDate(text: string) {
  const iso = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (iso) return iso[1];
  const loose = text.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+(20\d{2})\b/i
  );
  if (loose) {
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
    const month = months[loose[2].toLowerCase()];
    if (month) return `${loose[3]}-${month}-${loose[1].padStart(2, "0")}`;
  }
  const dmy = text.match(/\bDate\s*:?\s*(\d{1,2})[./-](\d{1,2})[./-](\d{2}|\d{4})\b/i);
  if (!dmy) return todayIso();
  let year = Number(dmy[3]);
  if (year < 100) year += 2000;
  const day = Number(dmy[1]);
  const month = Number(dmy[2]);
  if (year < 2020 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) return todayIso();
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function narrativeWeather(text: string) {
  const block = text.match(
    /Weather and wind conditions[^\n]*\n([\s\S]*?)(?=\n\s*Test Planning|\n\s*\d+\.\s)/i
  );
  if (block?.[1]) return block[1].replace(/\s+/g, " ").trim();
  return ["temperature", "wind", "Clouds"]
    .map((label) => {
      const value = text.match(new RegExp(`${label}\\s*:\\s*([^\\n]+)`, "i"))?.[1]?.trim();
      return value ? `${label} : ${value}` : "";
    })
    .filter(Boolean)
    .join(" ");
}

function narrativeEquipment(text: string) {
  const items: string[] = [];
  const add = (name: string) => {
    if (!items.some((item) => item.toLowerCase() === name.toLowerCase())) items.push(name);
  };
  for (const match of text.matchAll(/\bReFly[\s-]*(\d{3})\b/gi)) add(`ReFly-${match[1]}`);
  for (const match of text.matchAll(/\bHive[\s-]*(\d{3})\b/gi)) add(`Hive-${match[1]}`);
  for (const match of text.matchAll(/\bGCS[\s-]*(\d{3})\b/gi)) add(`GCS-${match[1]}`);
  if (/\b4 Batteries\b/i.test(text)) add("4 Batteries");
  if (/\bAPRILTAG\b/i.test(text)) add("AprilTag");
  return items;
}

function narrativeConclusion(text: string) {
  const match = text.match(
    /\n\s*Conclusion\s*\n([\s\S]*?)(?=\n\s*-\s+when enabling|\n\s*issues with running|$)/i
  );
  return cleanBlock(match?.[1] || "");
}

function narrativeResult(block: string): ReporterResult {
  if (/\b(?:fail|failed|crash)\b/i.test(block) && !/successfully/i.test(block)) return "Fail";
  if (/\baborted\b/i.test(block) && !/successfully/i.test(block)) return "Aborted";
  if (/pass with observations|however|off-centre|did not land precisely/i.test(block)) {
    return "Pass with observations";
  }
  return "Pass";
}

function narrativeMission(block: string) {
  return cleanBlock(
    block
      .replace(/^\s*(?:\d{1,2}:\d{2}\s*[\u2013\u2014-]\s*)?Flight\s+\d+[^\n]*/i, "")
      .replace(
        /^\s*(?:Drone|Flight Mode|Mission Altitude|Flight Duration|Mission Complexity)\s*:[^\n]*/gim,
        ""
      )
  );
}

function parseNarrativeFieldReport(text: string): ReporterStore | null {
  if (!/(?:field\s+test\s+report|test report)/i.test(text)) return null;
  const starts = [
    ...text.matchAll(/(?:^|\n)\s*(?:(\d{1,2}:\d{2})\s*[\u2013\u2014-]\s*)?Flight\s+(\d+)\b/gi),
  ];
  if (!starts.length) return null;
  const header = text.slice(0, starts[0].index ?? 0);
  const date = narrativeDate(header) || narrativeDate(text);
  const location =
    headerLine(header, "Location") ||
    text.match(/\b(?:UV\s+)?Field\s+\d+\b/i)?.[0] ||
    "";
  const operator = headerLine(header, "Responsible") || headerLine(header, "Operator");
  const observer = headerLine(header, "System developer") || headerLine(header, "Robotics");
  const objectiveType = headerLine(header, "Type test") || headerLine(header, "Test Objective Type");
  const objective =
    headerLine(header, "Purpose") || headerLine(header, "Test Objective") || headerLine(header, "Test Planning");
  const weather = narrativeWeather(text);
  const equipment = narrativeEquipment(text);
  const conclusion = narrativeConclusion(text);
  const flights: ReporterFlight[] = starts.map((match, index) => {
    const start = match.index ?? 0;
    const end = starts[index + 1]?.index ?? text.length;
    const block = text.slice(start, end);
    const clock = match[1] ? match[1].padStart(5, "0") : "";
    const drone = headerLine(block, "Drone");
    const mode = headerLine(block, "Flight Mode");
    const duration = headerLine(block, "Flight Duration") || headerLine(block, "Duration");
    const altitude = headerLine(block, "Mission Altitude");
    const flightEquipment = drone && !equipment.includes(drone) ? [drone, ...equipment] : equipment;
    return {
      number: Number(match[2]) || index + 1,
      vehiclePlate: "",
      objectiveType,
      objectiveType2: "",
      objective,
      location,
      operator,
      observer,
      category: "",
      weather,
      equipment: flightEquipment,
      dateTime: clock ? `${date}T${clock}:00` : `${date}T12:${String(index).padStart(2, "0")}:00`,
      duration,
      modes: mode ? [mode] : [],
      mission: [altitude ? `Mission altitude ${altitude}.` : "", narrativeMission(block)]
        .filter(Boolean)
        .join(" "),
      anomalies: "",
      action: "",
      result: narrativeResult(block),
      logName: "",
      captureName: "",
      attachments: [],
    };
  });
  const store = { conclusion, flights };
  return isEmptyReporterDraft(store) ? null : store;
}

export function parseReporterExport(text: string): ReporterStore | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  return parseJsonStore(trimmed) ?? parsePreview(trimmed) ?? parseNarrativeFieldReport(trimmed);
}

function pdfUnescape(raw: string) {
  return raw
    .replaceAll("\\n", "\n")
    .replaceAll("\\r", "\r")
    .replaceAll("\\t", "\t")
    .replaceAll("\\(", "(")
    .replaceAll("\\)", ")")
    .replaceAll("\\\\", "\\");
}

function latin1Bytes(text: string) {
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i) & 0xff;
  return bytes;
}

function stringsFromPdfStream(body: string) {
  const chunks: string[] = [];
  for (const match of body.matchAll(/\((?:\\.|[^\\)])*\)/g)) {
    chunks.push(pdfUnescape(match[0].slice(1, -1)));
  }
  for (const match of body.matchAll(/<([0-9A-Fa-f\s]+)>/g)) {
    const hex = match[1].replace(/\s+/g, "");
    if (hex.length % 2) continue;
    let text = "";
    for (let i = 0; i < hex.length; i += 2) {
      text += String.fromCharCode(Number.parseInt(hex.slice(i, i + 2), 16));
    }
    if (/[\x20-\x7e]/.test(text)) chunks.push(text);
  }
  return chunks.join(" ");
}

async function inflate(bytes: Uint8Array) {
  if (typeof DecompressionStream !== "function") {
    throw new Error("deflate");
  }
  let lastError: unknown;
  for (const format of ["deflate", "deflate-raw"] as const) {
    try {
      const copy = new Uint8Array(bytes);
      const stream = new Blob([copy.buffer]).stream().pipeThrough(new DecompressionStream(format));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError ?? new Error("deflate");
}

async function extractPdfTextNaive(bytes: Uint8Array): Promise<string> {
  const latin = new TextDecoder("latin1").decode(bytes);
  const parts: string[] = [];
  const streamRe = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamRe.exec(latin))) {
    const header = latin.slice(Math.max(0, match.index - 220), match.index);
    let body = match[1];
    if (/\/FlateDecode/.test(header)) {
      try {
        body = new TextDecoder("latin1").decode(await inflate(latin1Bytes(match[1])));
      } catch {
        continue;
      }
    }
    const text = stringsFromPdfStream(body).trim();
    if (text) parts.push(text);
  }
  const joined = parts.join("\n").replace(/[ \t]+/g, " ").trim();
  return joined || latin;
}

async function extractPdfTextPdfJs(bytes: Uint8Array): Promise<string> {
  const pdfjs = await import("pdfjs-dist/build/pdf.mjs");
  const data = new Uint8Array(bytes);
  if (typeof window !== "undefined") {
    pdfjs.GlobalWorkerOptions.workerSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pdf.worker.min.mjs`;
  } else {
    const path = await import("node:path");
    const url = await import("node:url");
    const worker = path.join(process.cwd(), "node_modules/pdfjs-dist/build/pdf.worker.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = url.pathToFileURL(worker).href;
  }
  const doc = await pdfjs.getDocument({ data, isEvalSupported: false }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const line: string[] = [];
    for (const item of content.items) {
      if (!("str" in item)) continue;
      line.push(item.str);
      if ("hasEOL" in item && item.hasEOL) line.push("\n");
      else line.push(" ");
    }
    pages.push(line.join("").replace(/[ \t]+\n/g, "\n").replace(/[ \t]{2,}/g, " ").trim());
  }
  return pages.filter(Boolean).join("\n");
}

export async function extractPdfText(bytes: Uint8Array): Promise<string> {
  try {
    const fromPdfJs = await extractPdfTextPdfJs(bytes);
    if (fromPdfJs && /Flight\s+\d+/i.test(fromPdfJs)) return fromPdfJs;
    const naive = await extractPdfTextNaive(bytes);
    return /Flight\s+\d+/i.test(naive) ? naive : fromPdfJs || naive;
  } catch {
    return extractPdfTextNaive(bytes);
  }
}

export async function reporterStoreFromFile(file: File): Promise<ReporterStore | null> {
  const buffer = new Uint8Array(await file.arrayBuffer());
  const asText = new TextDecoder("utf-8", { fatal: false }).decode(buffer);
  const name = file.name.toLowerCase();
  if (name.endsWith(".docx") || asText.startsWith("PK")) {
    try {
      return parseReporterExport(await extractDocxText(buffer));
    } catch {
      if (!name.endsWith(".pdf") && !asText.startsWith("%PDF")) return parseReporterExport(asText);
    }
  }
  if (name.endsWith(".pdf") || asText.startsWith("%PDF")) {
    return parseReporterExport(await extractPdfText(buffer));
  }
  return parseReporterExport(asText);
}
