import type { BlockMeta } from "@/data/types";

const entries = {
  "stats-1": "metrics-overview",
  "stats-2": "metrics-overview",
  "stats-3": "metrics-renewals",
  "stats-4": "metrics-leads",
  "stats-5": "metrics-wallet",
  "stats-6": "metrics-reps",
  "stats-7": "metrics-churn",
  "stats-8": "metrics-analytics",
  "stats-9": "metrics-tasks",
  "stats-10": "metrics-revenue",
  "stats-11": "metrics-quota",
  "stats-12": "metrics-support",
  "stats-13": "metrics-checks",
  "stats-14": "metrics-adoption",
  "stats-15": "metrics-callouts",
  "stats-17": "metrics-portfolio",
  "stats-18": "metrics-capacity",
} as const;
export type MetricModule = (typeof entries)[keyof typeof entries];

export function metricsModule({ id }: BlockMeta) {
  return Object.hasOwn(entries, id) ? entries[id as keyof typeof entries] : undefined;
}
