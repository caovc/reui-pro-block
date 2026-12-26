import { Download } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";
import { DashboardPath } from "./dash-shared";
import { exportDashboard } from "./dash-shared-csv";
import ReportRangePicker from "./dash-shared-range";
import { defaultReport, rangeText } from "./dash-shared-range-model";
import { reportFor } from "./dash-fulfillment-model";
import { AllocationPanel, DecisionPanel, Metrics } from "./dash-fulfillment-panels";
import ShiftPerformance from "./dash-fulfillment-shift";
import ExceptionQueue from "./dash-fulfillment-queue";

export default function FulfillmentDashboard({ block }: { block: BlockMeta }) {
  const [range, setRange] = useState(defaultReport);
  const overview = useRef<HTMLElement>(null);
  const operations = useRef<HTMLElement>(null);
  function exportReport() {
    const { current, previous } = reportFor(range);
    const fields = (period: string, report: typeof current) => ({
      Period: period,
      "Ready volume": report.orders,
      "Service level (%)": report.service,
      "Blocked SKUs": report.blocked,
      "Auto resolved (%)": report.automatic,
    });
    exportDashboard("fulfillment-report", [
      fields(rangeText(range), current),
      fields("Previous period", previous),
    ]);
  }
  return (
    <TooltipProvider>
      <section
        aria-label={block.name}
        className="reui-reference mx-auto grid w-full max-w-[83rem] min-w-0 grid-cols-1 gap-2 px-3 py-4 text-sm sm:p-6"
      >
        <h1 className="sr-only">Fulfillment Command</h1>
        <header className="mb-1.5 flex min-w-0 items-center gap-2">
          <DashboardPath
            current="Fulfillment"
            links={[
              { name: "Home", go: () => overview.current?.focus() },
              { name: "Operations", go: () => operations.current?.focus() },
            ]}
            className="me-auto"
          />
          <ReportRangePicker value={range} onChange={setRange} />
          <Button size="sm" aria-label="Export" onClick={exportReport}>
            <Download />
            <span className="hidden sm:inline">Export</span>
          </Button>
        </header>
        <section aria-label="Fulfillment metrics" tabIndex={-1} ref={overview}>
          <Metrics range={range} />
        </section>
        <section
          aria-label="Operations"
          tabIndex={-1}
          ref={operations}
          className="grid min-w-0 gap-3 lg:grid-cols-2"
        >
          <ShiftPerformance />
          <div className="grid min-w-0 gap-3 md:grid-rows-2">
            <AllocationPanel />
            <DecisionPanel />
          </div>
        </section>
        <ExceptionQueue />
      </section>
    </TooltipProvider>
  );
}
