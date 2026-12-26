import { endOfMonth, format, startOfMonth, startOfYear, subDays, subMonths } from "date-fns";

export const reportEnd = new Date(2026, 5, 10);
export const reportStart = new Date(2025, 0, 1);
export type ReportRange = { from: Date; to: Date };
export const defaultReport = { from: subDays(reportEnd, 29), to: reportEnd };

export function rangeText({ from, to }: ReportRange) {
  return format(from, "MMM d, yyyy") + " - " + format(to, "MMM d, yyyy");
}

export function rangePresets(end: Date): [string, ReportRange][] {
  const yesterday = subDays(end, 1);
  const lastMonth = subMonths(end, 1);
  return [
    ["Today", { from: end, to: end }],
    ["Yesterday", { from: yesterday, to: yesterday }],
    ["Last 7 days", { from: subDays(end, 6), to: end }],
    ["Last 30 days", { from: subDays(end, 29), to: end }],
    ["Month to date", { from: startOfMonth(end), to: end }],
    ["Last month", { from: startOfMonth(lastMonth), to: endOfMonth(lastMonth) }],
    ["Year to date", { from: startOfYear(end), to: end }],
    [
      "Last year",
      { from: startOfYear(subDays(startOfYear(end), 1)), to: subDays(startOfYear(end), 1) },
    ],
  ];
}
