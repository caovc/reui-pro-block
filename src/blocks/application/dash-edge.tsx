import { useMemo, useRef, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BlockMeta } from "@/data/types";
import { DashboardPath } from "./dash-shared";
import { exportDashboard } from "./dash-shared-csv";
import ReportRangePicker from "./dash-shared-range";
import { defaultReport } from "./dash-shared-range-model";
import {
  ActiveLanes,
  ClusterLoad,
  NetworkPanel,
  SignalCards,
  ThreatVectors,
} from "./dash-edge-charts";
import { edgeReport, networkFlow } from "./dash-edge-model";

function goTo(node: HTMLElement | null) {
  node?.focus({ preventScroll: true });
  node?.scrollIntoView({ block: "start" });
}

export default function EdgeDashboard({ block }: { block: BlockMeta }) {
  const [range, setRange] = useState(defaultReport);
  const flow = useMemo(() => networkFlow(range), [range]);
  const home = useRef<HTMLElement>(null);
  const security = useRef<HTMLDivElement>(null);
  return (
    <section
      ref={home}
      tabIndex={-1}
      aria-label={block.name}
      className="reui-reference mx-auto flex min-w-0 max-w-[83rem] flex-col gap-4 p-3 outline-none sm:p-6"
    >
      <h1 className="sr-only">{block.name}</h1>
      <header className="mb-1 flex min-w-0 items-center justify-between gap-2 sm:h-8">
        <DashboardPath
          current="Telemetry"
          links={[
            { name: "Home", go: () => goTo(home.current) },
            { name: "Security", go: () => goTo(security.current) },
          ]}
        />
        <div className="flex shrink-0 items-center gap-2">
          <ReportRangePicker value={range} onChange={setRange} />
          <Button
            size="sm"
            aria-label="Export report"
            onClick={() => exportDashboard("edge-network-flow", edgeReport(flow.rows))}
          >
            <Download />
            <span className="hidden sm:inline">Export</span>
          </Button>
        </div>
      </header>
      <SignalCards />
      <div
        ref={security}
        tabIndex={-1}
        role="group"
        aria-label="Security charts"
        className="grid min-w-0 grid-cols-1 gap-4 outline-none md:grid-cols-2"
      >
        <ThreatVectors />
        <NetworkPanel flow={flow} />
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ClusterLoad />
        <ActiveLanes />
      </div>
    </section>
  );
}
