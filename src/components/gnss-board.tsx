"use client";

import { useMemo, useState } from "react";
import { ExportPdfButton } from "@/components/export-pdf-button";
import { Button } from "@/components/ui/button";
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
import { formatDate } from "@/lib/format";
import {
  droneSummaries,
  formatHours,
  gnssFlightsFromFile,
  gnssTotals,
  GNSS_SNAPSHOT,
  type GnssFlight,
} from "@/lib/gnss-log";
import { useHub } from "@/lib/store";

function TotalsWindow({ flights }: { flights: GnssFlight[] }) {
  const totals = gnssTotals(flights);
  const importedMinutes = gnssTotals(flights.filter((item) => item.imported)).minutes;
  return (
    <Card className="border-blue-200 bg-white">
      <CardHeader className="pb-2">
        <CardDescription>GNSS-denied totals</CardDescription>
        <CardTitle>Recorded GNSS-denied time</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-slate-500">FLIGHTS</p>
            <p className="mt-1 font-mono text-3xl font-semibold text-slate-900">{totals.flights}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-slate-500">MINUTES</p>
            <p className="mt-1 font-mono text-3xl font-semibold text-slate-900">
              {totals.minutes.toLocaleString("en-GB", { maximumFractionDigits: 1 })}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-slate-500">HOURS</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 sm:text-3xl">
              {totals.hours.toFixed(2)}
            </p>
            <p className="text-xs text-slate-600">{formatHours(totals.hours)}</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-600">
          From GNSS_Denied_Flight_Log.xlsx
          {importedMinutes > 0
            ? ` plus ${importedMinutes.toLocaleString("en-GB", { maximumFractionDigits: 1 })} min from imported field reports.`
            : ". Import a field-test PDF or Word file to add more minutes and hours."}
          {totals.withoutDuration
            ? ` ${totals.withoutDuration} counted flights have no duration.`
            : ""}
        </p>
      </CardContent>
    </Card>
  );
}

function ImportReportCard() {
  const { importGnssFlights } = useHub();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    setOk("");
    try {
      const rows = await gnssFlightsFromFile(file);
      if (!rows.length) {
        setError(
          `No GNSS-denied flights with a duration were found in ${file.name}. Use a field test report PDF or Word file that states GNSS-denied / GPS-denied flights and their minutes.`
        );
        return;
      }
      const added = importGnssFlights(rows);
      const totals = gnssTotals(added);
      if (!added.length) {
        setOk(`${file.name} is already in this log. Totals were not changed.`);
        return;
      }
      setOk(
        `Added ${totals.flights} GNSS-denied flight${totals.flights === 1 ? "" : "s"} from ${file.name}: ${totals.minutes.toLocaleString("en-GB", { maximumFractionDigits: 1 })} min (${totals.hours.toFixed(2)} h).`
      );
    } catch {
      setError(`Could not read ${file.name}. Upload a PDF or a .docx field test report.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="bg-white">
      <CardHeader>
        <CardTitle>Import field test report</CardTitle>
        <CardDescription>
          Upload a field-test PDF or Word file. GNSS-denied flights and their durations are
          added to the totals window above. Reports already in the Excel log are not counted twice.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <label className="grid min-w-0 gap-1 text-sm font-medium">
          PDF or Word
          <Input
            type="file"
            accept=".pdf,.docx,.doc,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              void onFile(file);
              event.target.value = "";
            }}
          />
        </label>
        {busy ? <p className="text-sm text-slate-600">Reading report…</p> : null}
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        {ok ? <p className="text-sm text-emerald-800">{ok}</p> : null}
      </CardContent>
    </Card>
  );
}

export function GnssBoard() {
  const { gnssFlights } = useHub();
  const drones = useMemo(() => droneSummaries(gnssFlights), [gnssFlights]);
  const totals = gnssTotals(gnssFlights);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold tracking-tight">GNSS denied logs</h2>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            Team GNSS-denied flights from GNSS_Denied_Flight_Log.xlsx. Counts are the minimum
            report-supported flights. Blank duration is unknown, not zero.
          </p>
        </div>
        <ExportPdfButton page="gnss" />
      </div>

      <TotalsWindow flights={gnssFlights} />
      <ImportReportCard />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {drones.map((item) => (
          <Card key={item.drone} className="bg-white">
            <CardHeader className="pb-2">
              <CardDescription>By airframe</CardDescription>
              <CardTitle className="text-base">{item.drone}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-700">
              <p>
                {item.flights} flights · {item.minutes.toLocaleString("en-GB", { maximumFractionDigits: 1 })}{" "}
                min · {item.hours.toFixed(2)} h
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="bg-white">
        <CardHeader>
          <CardTitle>Flight log</CardTitle>
          <CardDescription>
            {gnssFlights.length} rows · {totals.flights} counted flights · {GNSS_SNAPSHOT.source}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0 sm:px-6">
          {gnssFlights.length === 0 ? (
            <p className="px-6 text-sm text-slate-600">No GNSS-denied flights in this hub yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Drone</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead className="text-right">Flights</TableHead>
                  <TableHead className="text-right">Minutes</TableHead>
                  <TableHead className="text-right">Hours</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead>Source</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {gnssFlights.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.date ? formatDate(item.date) : "—"}</TableCell>
                    <TableCell>{item.drone}</TableCell>
                    <TableCell className="font-mono text-xs">{item.time || "—"}</TableCell>
                    <TableCell className="text-right font-mono">{item.flights}</TableCell>
                    <TableCell className="text-right font-mono">
                      {item.minutes == null ? "—" : item.minutes}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {item.minutes == null ? "—" : (item.minutes / 60).toFixed(2)}
                    </TableCell>
                    <TableCell className="max-w-[16rem] whitespace-normal text-xs text-slate-600">
                      {item.imported ? "Imported. " : ""}
                      {item.notes || "—"}
                    </TableCell>
                    <TableCell className="max-w-[14rem] whitespace-normal text-xs text-slate-500">
                      {item.source || "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card className="bg-white">
        <CardHeader>
          <CardTitle>Decisions / limitations</CardTitle>
          <CardDescription>{GNSS_SNAPSHOT.caveat}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm text-slate-700">
          {GNSS_SNAPSHOT.exclusions.map((item) => (
            <div key={item.date} className="rounded-lg border border-slate-200 px-3 py-2">
              <p className="text-xs font-semibold tracking-wide text-slate-500">{item.date}</p>
              <p>{item.decision}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
