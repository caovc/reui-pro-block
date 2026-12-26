import { downloadFile } from "@/lib/download";
import { merchCsv } from "../data/grid-advanced-merch-review-model";

// Keep the existing CSV quoting and formula protection for user-entered labels.
export function exportDashboard(name: string, rows: Record<string, string | number>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = merchCsv(
    headers,
    rows.map((record) => headers.map((field) => record[field])),
  );
  downloadFile(name + ".csv", csv, "text/csv;charset=utf-8");
}
