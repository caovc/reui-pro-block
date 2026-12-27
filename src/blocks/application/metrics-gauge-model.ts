export type Measure = { value: number; total: number };
export type ReportRow = Measure & { name: string };

export function fill({ value, total }: Measure, segments = 100) {
  if (!Number.isFinite(total) || !Number.isFinite(value) || total <= 0) return 0;
  return Math.round(segments * Math.min(1, Math.max(0, value / total)));
}

export function summarize(rows: readonly ReportRow[]): Measure {
  return rows.reduce(
    (sum, row) => ({ value: sum.value + row.value, total: sum.total + row.total }),
    { value: 0, total: 0 },
  );
}

export function manualCheck(rows: readonly ReportRow[]) {
  return rows.map((row) => ({
    ...row,
    value: Math.min(row.value + Math.ceil(row.total / 6), row.total),
  }));
}

export const compactUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
