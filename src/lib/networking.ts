import snapshot from "@/lib/networking-snapshot.json";

export type NetworkingFamily = "IBB" | "Skyfence" | "Agri";

export type NetworkingRefly = {
  family: NetworkingFamily;
  name: string;
  jetson: string;
  gimbal: string;
  silvus: string;
  radio: "Silvus" | "DoodleLabs";
};

export type NetworkingSkyhive = {
  family: NetworkingFamily;
  name: string;
  boardcom: string;
  spoiler: string;
  silvus: string;
  genset: string;
  doodleLabs: string;
};

export type NetworkingAntenna = {
  family: NetworkingFamily;
  name: string;
  skyhive: string;
  retrack: string;
  silvus: string;
  spoilerSilvus: string;
};

export const NETWORKING_SOURCE = snapshot.source;

export const NETWORKING_REFLIES = snapshot.reflies as NetworkingRefly[];
export const NETWORKING_SKYHIVES = snapshot.skyhives as NetworkingSkyhive[];
export const NETWORKING_ANTENNAS = snapshot.antennas as NetworkingAntenna[];

export function ipOrDash(value: string | undefined) {
  const text = (value ?? "").trim();
  return text || "—";
}

function haystack(parts: string[]) {
  return parts.join(" ").toLowerCase();
}

export function filterReflies(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return NETWORKING_REFLIES;
  return NETWORKING_REFLIES.filter((item) =>
    haystack([item.family, item.name, item.jetson, item.gimbal, item.silvus, item.radio]).includes(q)
  );
}

export function filterSkyhives(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return NETWORKING_SKYHIVES;
  return NETWORKING_SKYHIVES.filter((item) =>
    haystack([
      item.family,
      item.name,
      item.boardcom,
      item.spoiler,
      item.silvus,
      item.genset,
      item.doodleLabs,
    ]).includes(q)
  );
}

export function filterAntennas(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return NETWORKING_ANTENNAS;
  return NETWORKING_ANTENNAS.filter((item) =>
    haystack([item.family, item.name, item.skyhive, item.retrack, item.silvus, item.spoilerSilvus]).includes(
      q
    )
  );
}
