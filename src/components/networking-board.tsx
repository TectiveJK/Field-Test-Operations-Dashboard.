"use client";

import { useMemo, useState } from "react";
import { ExportPdfButton } from "@/components/export-pdf-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  filterAntennas,
  filterReflies,
  filterSkyhives,
  ipOrDash,
  NETWORKING_FAMILIES,
  networkingFamilyCounts,
  NETWORKING_SOURCE,
  type NetworkingFamily,
} from "@/lib/networking";
import { cn } from "@/lib/utils";

export function NetworkingBoard() {
  const [family, setFamily] = useState<NetworkingFamily>("IBB");
  const [query, setQuery] = useState("");
  const counts = networkingFamilyCounts(family);
  const reflies = useMemo(() => filterReflies(query, family), [query, family]);
  const skyhives = useMemo(() => filterSkyhives(query, family), [query, family]);
  const antennas = useMemo(() => filterAntennas(query, family), [query, family]);
  const none = reflies.length + skyhives.length + antennas.length === 0;
  const radioLabel = family === "Agri" ? "DoodleLabs IP" : "Silvus IP";

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold tracking-tight">Networking</h2>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            Pick IBB, Skyfence or Agri the same way as the sheets in {NETWORKING_SOURCE}. Each tab
            shows only that family&apos;s ReFlies, SkyHives and tracking antennas. Blank cells in
            that workbook are shown as unknown, not zero.
          </p>
        </div>
        <ExportPdfButton page="networking" networkingFamily={family} />
      </div>

      <div
        role="tablist"
        aria-label="Networking family"
        className="flex w-full overflow-x-auto overflow-y-hidden border-b border-slate-200 bg-[#f3f3f3]"
      >
        {NETWORKING_FAMILIES.map((item) => {
          const selected = family === item;
          const itemCounts = networkingFamilyCounts(item);
          return (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => {
                setFamily(item);
                setQuery("");
              }}
              className={cn(
                "-mb-px flex shrink-0 items-center gap-2 border border-b-0 px-4 py-2 text-sm whitespace-nowrap",
                selected
                  ? "border-slate-200 border-b-white bg-white font-semibold text-[#364052]"
                  : "border-transparent bg-transparent font-normal text-slate-700 hover:bg-white/70 hover:text-slate-900"
              )}
            >
              {item}
              <span className={cn("text-[11px] font-normal", selected ? "text-[#c47a0a]" : "text-slate-500")}>
                {itemCounts.reflies}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-sm text-slate-600">
        {family}: {counts.reflies} ReFl{counts.reflies === 1 ? "y" : "ies"}
        {counts.skyhives ? ` · ${counts.skyhives} SkyHive${counts.skyhives === 1 ? "" : "s"}` : ""}
        {counts.antennas
          ? ` · ${counts.antennas} tracking antenna${counts.antennas === 1 ? "" : "s"}`
          : ""}
      </p>

      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={`Search ${family} name or IP…`}
        className="bg-white"
      />

      {none ? (
        <Card className="bg-white">
          <CardContent className="py-10 text-center text-sm text-slate-600">
            No {family} networking records match that search.
          </CardContent>
        </Card>
      ) : null}

      {reflies.length ? (
        <Card className="bg-white">
          <CardHeader>
            <CardTitle>{family} ReFlies</CardTitle>
            <CardDescription>
              {reflies.length} of {counts.reflies} · Jetson, gimbal and {radioLabel.replace(" IP", "")}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0 sm:px-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Jetson IP</TableHead>
                  <TableHead>Gimbal IP</TableHead>
                  <TableHead>{radioLabel}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reflies.map((item) => (
                  <TableRow key={`${item.family}-${item.name}`}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell className="font-mono text-xs">{ipOrDash(item.jetson)}</TableCell>
                    <TableCell className="font-mono text-xs">{ipOrDash(item.gimbal)}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {ipOrDash(item.silvus)}
                      {item.radio === "DoodleLabs" && item.silvus ? (
                        <span className="ml-1 text-[11px] text-slate-500">DoodleLabs</span>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      {skyhives.length ? (
        <Card className="bg-white">
          <CardHeader>
            <CardTitle>{family} SkyHives</CardTitle>
            <CardDescription>
              {skyhives.length} of {counts.skyhives} · Boardcom, spoiler, Silvus, genset
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0 sm:px-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Boardcom IP</TableHead>
                  <TableHead>Spoiler IP</TableHead>
                  <TableHead>Silvus IP</TableHead>
                  <TableHead>Genset IP</TableHead>
                  <TableHead>DoodleLabs</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {skyhives.map((item) => (
                  <TableRow key={`${item.family}-${item.name}`}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell className="font-mono text-xs">{ipOrDash(item.boardcom)}</TableCell>
                    <TableCell className="font-mono text-xs">{ipOrDash(item.spoiler)}</TableCell>
                    <TableCell className="font-mono text-xs">{ipOrDash(item.silvus)}</TableCell>
                    <TableCell className="font-mono text-xs">{ipOrDash(item.genset)}</TableCell>
                    <TableCell className="font-mono text-xs">{ipOrDash(item.doodleLabs)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      {antennas.length ? (
        <Card className="bg-white">
          <CardHeader>
            <CardTitle>{family} tracking antennas</CardTitle>
            <CardDescription>
              {antennas.length} of {counts.antennas} · Retrack and Silvus from the workbook
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0 sm:px-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>SkyHive</TableHead>
                  <TableHead>Retrack IP</TableHead>
                  <TableHead>Silvus IP</TableHead>
                  <TableHead>Spoiler Silvus IP</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {antennas.map((item) => (
                  <TableRow key={`${item.family}-${item.name}-${item.skyhive}-${item.retrack}`}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>{item.skyhive || "—"}</TableCell>
                    <TableCell className="font-mono text-xs">{ipOrDash(item.retrack)}</TableCell>
                    <TableCell className="font-mono text-xs">{ipOrDash(item.silvus)}</TableCell>
                    <TableCell className="font-mono text-xs">{ipOrDash(item.spoilerSilvus)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
