"use client";

import { FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { exportHubPdf, type ExportPage } from "@/lib/export-pdf";
import type { NetworkingFamily } from "@/lib/networking";
import { useHub } from "@/lib/store";

export function ExportPdfButton({
  page,
  networkingFamily,
}: {
  page: ExportPage;
  networkingFamily?: NetworkingFamily;
}) {
  const { state, lastSim, lastReporter, gnssFlights } = useHub();
  const allPages = page === "reports";

  return (
    <Button
      variant="outline"
      className="shrink-0 bg-white"
      title={
        allPages
          ? "Export every page as one PDF"
          : networkingFamily
            ? `Export ${networkingFamily} as PDF`
            : "Export this page as PDF"
      }
      onClick={() =>
        exportHubPdf(page, state, lastSim, lastReporter, gnssFlights, networkingFamily)
      }
    >
      <FileDown data-icon="inline-start" />
      Export PDF
    </Button>
  );
}
