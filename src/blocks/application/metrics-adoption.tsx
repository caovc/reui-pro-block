import { Progress } from "@/components/ui/progress";
import type { BlockProps } from "@/data/types";
import { fill } from "./metrics-gauge-model";
import { GaugeReport } from "./metrics-gauge-report";

// The weighted share of active accounts across the eight cohorts is 189/225.
// Six discrete steps show progress within each cohort, regardless of its size.
const cohorts = [
  { name: "Product", value: 60, total: 60 },
  { name: "Operations", value: 60, total: 60 },
  { name: "Sales", value: 25, total: 30 },
  { name: "Success", value: 25, total: 30 },
  { name: "Support", value: 8, total: 12 },
  { name: "Design", value: 8, total: 12 },
  { name: "Finance", value: 3, total: 6 },
  { name: "Partners", value: 0, total: 15 },
];
const tones = [
  "text-indigo-600",
  "text-indigo-500",
  "text-indigo-400",
  "text-indigo-300",
  "text-indigo-200",
  "text-indigo-100 dark:text-indigo-200",
];

export default function AdoptionRate({ block }: BlockProps) {
  return (
    <GaugeReport
      block={block}
      title="Feature Adoption"
      subtitle="Best adoption report"
      sample={cohorts}
      unit="active accounts"
      filename="feature-adoption"
    >
      {(measure, rows) => (
        <>
          <p className="text-5xl font-bold tabular-nums">{fill(measure)}%</p>
          <div className="mt-14 grid grid-cols-8 gap-2 py-0.5">
            {rows.map((row) => (
              <div
                key={row.name}
                role="meter"
                aria-label={row.name}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={fill(row)}
                aria-valuetext={row.value + " of " + row.total + " active"}
                title={row.name + " · " + row.value + "/" + row.total}
                className="space-y-1"
              >
                {tones.map((tone, index) => (
                  <Progress
                    key={tone}
                    aria-hidden
                    value={index < fill(row, tones.length) ? 100 : 0}
                    className={
                      "h-3 rounded-sm **:data-[slot=progress-indicator]:bg-current motion-reduce:**:data-[slot=progress-indicator]:transition-none " +
                      tone
                    }
                  />
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </GaugeReport>
  );
}
