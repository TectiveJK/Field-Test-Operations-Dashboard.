import snapshot from "@/lib/networking-snapshot.json";

export type NetworkingFamily = "IBB" | "Skyfence" | "Agri";

export const NETWORKING_FAMILIES = ["IBB", "Skyfence", "Agri"] as const;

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

export function isNetworkingFamily(value: string): value is NetworkingFamily {
  return (NETWORKING_FAMILIES as readonly string[]).includes(value);
}

export function networkingInFamily<T extends { family: NetworkingFamily }>(
  items: readonly T[],
  family: NetworkingFamily
) {
  return items.filter((item) => item.family === family);
}

export function networkingFamilyCounts(family: NetworkingFamily) {
  return {
    reflies: networkingInFamily(NETWORKING_REFLIES, family).length,
    skyhives: networkingInFamily(NETWORKING_SKYHIVES, family).length,
    antennas: networkingInFamily(NETWORKING_ANTENNAS, family).length,
  };
}

export function ipOrDash(value: string | undefined) {
  const text = (value ?? "").trim();
  return text || "—";
}

function haystack(parts: string[]) {
  return parts.join(" ").toLowerCase();
}

function matchesQuery<T>(items: readonly T[], query: string, parts: (item: T) => string[]) {
  const q = query.trim().toLowerCase();
  if (!q) return [...items];
  return items.filter((item) => haystack(parts(item)).includes(q));
}

export function filterReflies(query: string, family: NetworkingFamily) {
  return matchesQuery(networkingInFamily(NETWORKING_REFLIES, family), query, (item) => [
    item.family,
    item.name,
    item.jetson,
    item.gimbal,
    item.silvus,
    item.radio,
  ]);
}

export function filterSkyhives(query: string, family: NetworkingFamily) {
  return matchesQuery(networkingInFamily(NETWORKING_SKYHIVES, family), query, (item) => [
    item.family,
    item.name,
    item.boardcom,
    item.spoiler,
    item.silvus,
    item.genset,
    item.doodleLabs,
  ]);
}

export function filterAntennas(query: string, family: NetworkingFamily) {
  return matchesQuery(networkingInFamily(NETWORKING_ANTENNAS, family), query, (item) => [
    item.family,
    item.name,
    item.skyhive,
    item.retrack,
    item.silvus,
    item.spoilerSilvus,
  ]);
}
