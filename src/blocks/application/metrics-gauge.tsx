// ReUI c-progress-8 independent color tracks, as in the deployment stage meter.
// https://reui.io/r/radix-nova/c-progress-8.json, MIT (c) Keenthemes.
// The free examples have no discrete gauge. Each segment uses the installed
// Progress implementation, with one accessible reading for the complete row.
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { fill, type Measure } from "./metrics-gauge-model";

const styles = {
  checks: { count: 30, gap: "gap-1", height: "h-4 flex-1" },
  leads: { count: 30, gap: "gap-0.5", height: "h-2.5 flex-1" },
  portfolio: { count: 40, gap: "", height: "h-6 w-1" },
  capacity: { count: 40, gap: "gap-[3px]", height: "h-5 flex-1" },
} as const;

export function MetricGauge({
  label,
  measure,
  kind,
  color = "text-foreground",
}: {
  label: string;
  measure: Measure;
  kind: keyof typeof styles;
  color?: string;
}) {
  const { count, gap, height } = styles[kind];
  const filled = fill(measure, count);
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={fill(measure)}
      aria-valuetext={fill(measure) + "%"}
      className={cn("flex w-full min-w-0 justify-between", color, gap)}
    >
      {Array.from({ length: count }, (_, index) => (
        <Progress
          key={index}
          aria-hidden
          value={index < filled ? 100 : 0}
          className={cn(
            "**:data-[slot=progress-indicator]:bg-current motion-reduce:**:data-[slot=progress-indicator]:transition-none",
            height,
          )}
        />
      ))}
    </div>
  );
}
