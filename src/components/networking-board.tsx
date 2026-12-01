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
  NETWORKING_ANTENNAS,
  NETWORKING_REFLIES,
  NETWORKING_SKYHIVES,
  NETWORKING_SOURCE,
} from "@/lib/networking";

export function NetworkingBoard() {
  const [query, setQuery] = useState("");
  const reflies = useMemo(() => filterReflies(query), [query]);
  const skyhives = useMemo(() => filterSkyhives(query), [query]);
  const antennas = useMemo(() => filterAntennas(query), [query]);
  const none = reflies.length + skyhives.length + antennas.length === 0;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold tracking-tight">Networking</h2>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            ReFly, SkyHive and tracking-antenna addresses from {NETWORKING_SOURCE} (IBB, Skyfence,
            Agri). Blank cells in that workbook are shown as unknown, not zero.
          </p>
        </div>
        <ExportPdfButton page="networking" />
      </div>

      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search name, family or IP…"
        className="bg-white"
      />

      {none ? (
        <Card className="bg-white">
          <CardContent className="py-10 text-center text-sm text-slate-600">
            No networking records match that search.
          </CardContent>
        </Card>
      ) : null}

      {reflies.length ? (
        <Card className="bg-white">
          <CardHeader>
            <CardTitle>ReFlies</CardTitle>
            <CardDescription>
              {reflies.length} of {NETWORKING_REFLIES.length} · Jetson, gimbal and Silvus (Agri uses
              DoodleLabs in the Silvus column)
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0 sm:px-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Family</TableHead>
                  <TableHead>Jetson IP</TableHead>
                  <TableHead>Gimbal IP</TableHead>
                  <TableHead>Silvus IP</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reflies.map((item) => (
                  <TableRow key={`${item.family}-${item.name}`}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>{item.family}</TableCell>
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
            <CardTitle>SkyHives</CardTitle>
            <CardDescription>
              {skyhives.length} of {NETWORKING_SKYHIVES.length} · Boardcom, spoiler, Silvus, genset
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0 sm:px-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Family</TableHead>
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
                    <TableCell>{item.family}</TableCell>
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
            <CardTitle>Tracking antennas</CardTitle>
            <CardDescription>
              {antennas.length} of {NETWORKING_ANTENNAS.length} · Retrack and Silvus from the
              workbook
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0 sm:px-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Family</TableHead>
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
                    <TableCell>{item.family}</TableCell>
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
