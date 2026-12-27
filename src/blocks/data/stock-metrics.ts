import { planningCsv } from "./grid-advanced-planning-common.ts";
import {
  available,
  reorderLine,
  stockLevel,
  type StockBook,
  type StockLot,
} from "./stock-model.ts";
import type { StockView } from "./stock-seed.ts";

export type StockRow = ReturnType<typeof stockRows>[number];
export type StockFilters = {
  search?: string;
  category?: string;
  supplier?: string;
  location?: string;
  status?: string;
  urgency?: string;
  from?: string;
  to?: string;
};

export function stockRows(book: StockBook) {
  return book.lots.map((lot) => ({
    ...lot,
    available: available(lot),
    status: stockLevel(lot),
    delta: lot.inbound - lot.outbound,
    ...reorderLine(lot, book.drafts),
  }));
}

export function displayedRows(rows: StockRow[], filters: StockFilters) {
  const query = filters.search?.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (!query ||
        [row.sku, row.name, row.bin].some((value) => value.toLowerCase().includes(query))) &&
      (!filters.category || filters.category === row.category) &&
      (!filters.supplier || filters.supplier === row.supplier) &&
      (!filters.location || filters.location === row.location) &&
      (!filters.status || filters.status === row.status) &&
      (!filters.urgency || filters.urgency === row.urgency) &&
      (!filters.from || row.updated >= filters.from) &&
      (!filters.to || row.updated <= filters.to),
  );
}

// A single SKU can occupy two bins after a transfer. Count it once in the
// headline, and keep location-level reservations in the ledger itself.
export function stockMetrics(rows: StockRow[], reorder = false) {
  const skus = new Map<string, StockLot>();
  for (const row of rows) {
    const existing = skus.get(row.sku);
    skus.set(
      row.sku,
      existing
        ? {
            ...existing,
            onHand: existing.onHand + row.onHand,
            allocated: existing.allocated + row.allocated,
          }
        : row,
    );
  }
  const count = reorder ? rows.length : skus.size;
  const value = rows.reduce(
    (sum, row) => sum + (reorder ? row.riskCents : row.onHand * row.costCents),
    0,
  );
  if (reorder) {
    const below = rows.filter((row) => row.urgency === "Low stock").length;
    const out = rows.filter((row) => row.urgency === "Out of stock").length;
    return { count, value, parts: [below, out, count - below - out] };
  }
  const items = Array.from(skus.values());
  const out = items.filter((item) => available(item) === 0).length;
  const low = items.filter((item) => stockLevel(item) === "Low stock").length;
  return { count, value, parts: [count - out - low, low, out] };
}

export function fillRate(rows: StockRow[]) {
  const demand = rows.reduce((sum, row) => sum + row.allocated, 0);
  const covered = rows.reduce((sum, row) => sum + Math.min(row.allocated, row.onHand), 0);
  return demand === 0 ? 100 : (covered * 100) / demand;
}

export function stockCsv(rows: StockRow[], view: StockView) {
  return planningCsv(
    rows.map((row): Record<string, string | number> => {
      const identity = { SKU: row.sku, Product: row.name };
      if (view === "reorder")
        return {
          ...identity,
          Available: row.available,
          "Reorder point": row.point,
          Deficit: row.deficit,
          "Suggested PO": row.suggested,
          Supplier: row.supplier,
          "Days of cover": row.cover,
          Urgency: row.urgency,
          "Pending units": row.pending + (row.expected ?? 0),
        };
      if (view === "health")
        return {
          ...identity,
          "On hand": row.onHand,
          Inbound: row.inbound,
          Outbound: row.outbound,
          Delta: row.delta,
          Price: (row.costCents / 100).toFixed(2),
          Category: row.category,
          Supplier: row.supplier,
          Updated: row.updated,
        };
      return {
        ...identity,
        Location: row.location,
        Bin: row.bin,
        "On hand": row.onHand,
        Allocated: row.allocated,
        Available: row.available,
        "Reorder point": row.point,
        Status: row.status,
      };
    }),
  );
}
