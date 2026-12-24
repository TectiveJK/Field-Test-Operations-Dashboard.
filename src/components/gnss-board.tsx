"use client";

import { useMemo, useState } from "react";
import { ExportPdfButton } from "@/components/export-pdf-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress, ProgressLabel } from "@/components/ui/progress";
import {
  droneSummaries,
  fieldReportFromFile,
  formatHours,
  GNSS_HOUR_TARGET,
  gnssHourProgress,
  gnssTotals,
  type GnssFlight,
} from "@/lib/gnss-log";
import { formatDate } from "@/lib/format";
import { isEmptyReporterDraft, summarizeReporter } from "@/lib/reporter-import";
import { useHub } from "@/lib/store";

function TotalsWindow({ flights }: { flights: GnssFlight[] }) {
  const totals = gnssTotals(flights);
  const importedMinutes = gnssTotals(flights.filter((item) => item.imported)).minutes;
  const progress = gnssHourProgress(totals.hours);
  return (
    <Card className="border-[#364052]/20 bg-white">
      <CardHeader className="pb-2">
        <CardDescription>GNSS-denied totals</CardDescription>
        <CardTitle>Recorded GNSS-denied time</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2">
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
        </div>
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <Progress
            value={progress.value}
            max={progress.target}
            getAriaValueText={(formatted) =>
              `${formatted} of ${progress.target} GNSS-denied hours`
            }
            className="flex-col gap-1.5 [&_[data-slot=progress-indicator]]:bg-emerald-600 [&_[data-slot=progress-track]]:h-3 [&_[data-slot=progress-track]]:bg-emerald-100"
          >
            <div className="flex w-full items-end justify-between gap-3">
              <p className="font-mono text-xs font-medium text-slate-600">0 h</p>
              <ProgressLabel className="text-center text-[11px] font-semibold tracking-[0.18em] text-slate-500">
                Toward {GNSS_HOUR_TARGET} h
              </ProgressLabel>
              <p className="font-mono text-xs font-medium text-slate-600">{GNSS_HOUR_TARGET} h</p>
            </div>
          </Progress>
          <p className="mt-2 text-sm text-slate-700">
            {progress.remaining > 0
              ? `${progress.flown.toFixed(2)} / ${progress.target} h · ${progress.remaining.toFixed(2)} h still needed to reach ${progress.target} h`
              : `${progress.flown.toFixed(2)} h recorded · ${progress.target} h GNSS-denied target reached`}
          </p>
        </div>
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <p className="text-[11px] font-semibold tracking-[0.18em] text-slate-500">HOURS</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 sm:text-3xl">
            {totals.hours.toFixed(2)}
          </p>
          <p className="text-xs text-slate-600">{formatHours(totals.hours)}</p>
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
  const { importGnssFlights, importReporter } = useHub();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    setOk("");
    try {
      const parsed = await fieldReportFromFile(file);
      const reporter =
        parsed.reporter && !isEmptyReporterDraft(parsed.reporter) ? parsed.reporter : null;
      if (!parsed.gnss.length && !reporter) {
        setError(
          `No GNSS-denied flights with a duration were found in ${file.name}. Use a field test report PDF or Word file that states GNSS-denied / GPS-denied flights and their minutes.`
        );
        return;
      }
      const added = parsed.gnss.length ? importGnssFlights(parsed.gnss) : [];
      const totals = gnssTotals(added);
      const bits: string[] = [];
      if (added.length) {
        bits.push(
          `Added ${totals.flights} GNSS-denied flight${totals.flights === 1 ? "" : "s"} from ${file.name}: ${totals.minutes.toLocaleString("en-GB", { maximumFractionDigits: 1 })} min (${totals.hours.toFixed(2)} h).`
        );
      } else if (parsed.gnss.length) {
        bits.push(`${file.name} is already in the GNSS log.`);
      }
      if (reporter) {
        importReporter(reporter);
        const summary = summarizeReporter(reporter);
        bits.push(
          summary
            ? `Last field report on Today is now ${summary.location || "the field campaign"}${summary.date ? ` · ${formatDate(summary.date)}` : ""} · ${summary.passed} pass / ${summary.observations} observations / ${summary.failed} fail of ${summary.scored} scored.`
            : "Last field report on Today was updated from this file."
        );
      }
      setOk(bits.join(" "));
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
          added to the totals window above. The same file also becomes Last field report on
          Today, Tests, Issues and Reports. Rows already in the Excel log are not counted twice.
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
    </div>
  );
}
