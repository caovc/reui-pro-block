import type { BlockMeta } from "@/data/types";

const entries = {
  "dashboard-1": "dash-fulfillment",
  "dashboard-2": "dash-modules",
  "dashboard-3": "dash-worklog",
  "dashboard-4": "dash-voice",
  "dashboard-5": "dash-edge",
  "dashboard-6": "dash-coverage",
  "dashboard-7": "dash-retail",
  "dashboard-8": "dash-royalty",
} as const;
export type DashboardModule = (typeof entries)[keyof typeof entries];

export function dashboardsModule({ id }: BlockMeta) {
  return Object.hasOwn(entries, id) ? entries[id as keyof typeof entries] : undefined;
}
