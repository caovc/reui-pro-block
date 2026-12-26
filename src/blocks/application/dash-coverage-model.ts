import { addDays, format, isWithinInterval, startOfDay } from "date-fns";
import type { ReportRange } from "./dash-shared-range-model";

const start = new Date(2026, 5, 22);
const span = (from: number, to: number): ReportRange => ({
  from: addDays(start, from),
  to: addDays(start, to),
});
export const coverageRange = span(0, 20);
export const coveragePresets = [
  ["Week of Jun 22", span(0, 6)],
  ["Week of Jun 29", span(7, 13)],
  ["Week of Jul 6", span(14, 20)],
  ["First 2 weeks", span(0, 13)],
  ["All 3 weeks", coverageRange],
] as const;

export const shortCoverageDate = ({ from, to }: ReportRange) =>
  format(from, "MMM d") + " - " + format(to, "MMM d");
export const coverageDate = (range: ReportRange) =>
  shortCoverageDate(range) + ", " + format(range.to, "yyyy");

const shifts = [
  [119, 19, 137],
  [128, 24, 146],
  [110, 18, 125],
  [143, 28, 154],
  [135, 22, 157],
  [124, 17, 138],
  [108, 16, 120],
  [121, 24, 132],
  [137, 29, 152],
  [132, 25, 150],
  [115, 18, 130],
  [127, 24, 142],
  [120, 25, 139],
  [104, 14, 124],
  [116, 20, 130],
  [136, 27, 149],
  [146, 32, 157],
  [133, 22, 140],
  [119, 22, 135],
  [114, 16, 124],
  [111, 15, 120],
];
const scheduledDays = shifts.map(([scheduled, standby, forecast], i) => {
  const day = addDays(start, i);
  return { day, label: format(day, "MMM d"), scheduled, standby, forecast };
});

export function demandFor(range: ReportRange) {
  const days = scheduledDays.filter(({ day }) =>
    isWithinInterval(day, { start: startOfDay(range.from), end: startOfDay(range.to) }),
  );
  const forecast = days.reduce((sum, d) => sum + d.forecast, 0);
  const supply = days.reduce((sum, d) => sum + d.scheduled + d.standby, 0);
  const gap = supply - forecast;
  return {
    days,
    supply,
    forecast,
    gap,
    average: days.length ? Math.round(forecast / days.length) : 0,
    fill: forecast ? (supply / forecast) * 100 : 0,
    delta: forecast ? (gap / forecast) * 100 : 0,
  };
}

export const crews = [
  {
    name: "Alex Dunn",
    role: "Floor lead",
    district: "North",
    coverage: 95,
    note: "One closer added",
    relief: 6,
    handoffs: 2,
    status: "Stable",
  },
  {
    name: "Mika Ellis",
    role: "Stock lead",
    district: "North",
    coverage: 92,
    note: "Backup confirmed",
    relief: 7,
    handoffs: 1,
    status: "Stable",
  },
  {
    name: "Joel Rivera",
    role: "Dispatch lead",
    district: "Midtown",
    coverage: 80,
    note: "Late handoff",
    relief: 3,
    handoffs: 4,
    status: "Watch",
  },
  {
    name: "Lina Reed",
    role: "Ramp lead",
    district: "Midtown",
    coverage: 88,
    note: "New starter",
    relief: 5,
    handoffs: 3,
    status: "Stable",
  },
  {
    name: "Iris Bell",
    role: "Inventory lead",
    district: "Old Town",
    coverage: 71,
    note: "Stocktake due",
    relief: 2,
    handoffs: 6,
    status: "Critical",
  },
  {
    name: "Sam Imani",
    role: "Route floater",
    district: "Old Town",
    coverage: 79,
    note: "Shift offered",
    relief: 4,
    handoffs: 5,
    status: "Pending",
  },
] as const;

export const actions = [
  { id: "swaps", title: "4 swap approvals", note: "before 3 PM", cta: "Approve" },
  { id: "invites", title: "7 standby invites", note: "North route", cta: "Invite" },
  { id: "lead", title: "1 lead missing", note: "Old Town close", cta: "Assign" },
  { id: "sync", title: "Timecard sync", note: "before payroll", cta: "Sync" },
  { id: "routes", title: "3 route gaps", note: "Midtown noon", cta: "Fill" },
  { id: "audit", title: "Break audit", note: "three sites", cta: "Check" },
] as const;
export type ShiftAction = (typeof actions)[number]["id"];
export type Decision = ShiftAction | "resolve" | "reopen";
export function updateQueue(done: ShiftAction[], decision: Decision): ShiftAction[] {
  if (decision === "resolve") return actions.map(({ id }) => id);
  if (decision === "reopen") return [];
  return done.includes(decision) ? done.filter((id) => id !== decision) : [...done, decision];
}
