import { ShieldCheck } from "lucide-react";
import type { BlockProps } from "@/data/types";
import { MetricGauge } from "./metrics-gauge";
import { fill } from "./metrics-gauge-model";
import { GaugeReport } from "./metrics-gauge-report";

const checks = [
  { name: "Access reviews", value: 5, total: 5 },
  { name: "Team ownership", value: 4, total: 5 },
  { name: "Data retention", value: 4, total: 5 },
  { name: "Billing approvals", value: 3, total: 5 },
  { name: "Change reviews", value: 2, total: 5 },
  { name: "Continuity plans", value: 2, total: 5 },
];

export default function ComplianceChecks({ block }: BlockProps) {
  return (
    <GaugeReport
      block={block}
      title="Compliance Checks"
      icon={ShieldCheck}
      sample={checks}
      unit="checks passing"
      filename="compliance-checks"
    >
      {(measure) => (
        <>
          <MetricGauge label="Checks passing" measure={measure} kind="checks" />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-1 text-xs">
            <span className="text-muted-foreground">
              {measure.value}/{measure.total} checks passing
            </span>
            <span className="font-semibold">{fill(measure)}% passing</span>
          </div>
        </>
      )}
    </GaugeReport>
  );
}
