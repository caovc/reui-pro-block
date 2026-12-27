import { validPlanningCount, type PlanningResult } from "./grid-advanced-planning-common.ts";

export type StockLot = {
  id: string;
  sku: string;
  name: string;
  category: string;
  supplier: string;
  location: string;
  bin: string;
  onHand: number;
  allocated: number;
  inbound: number;
  outbound: number;
  point: number;
  pack: number;
  costCents: number;
  leadDays: number;
  updated: string;
  discontinued?: boolean;
  dailyDemand?: number;
  expected?: number;
};

export type Movement = {
  lotId: string;
  label: string;
  units: number;
  balance: number;
  day: string;
};

export type OrderLine = { lotId: string; units: number; costCents: number };
export type Draft = {
  reference: string;
  supplier: string;
  location: string;
  lines: OrderLine[];
};

export type StockBook = { lots: StockLot[]; movements: Movement[]; drafts: Draft[] };

export function available(lot: StockLot) {
  return Math.max(0, lot.onHand - lot.allocated);
}

export function stockLevel(lot: StockLot) {
  if (lot.discontinued) return "Discontinued";
  if (lot.allocated > lot.onHand) return "Backordered";
  const units = available(lot);
  return units === 0 ? "Out of stock" : units <= lot.point ? "Low stock" : "In stock";
}

export function reorderLine(lot: StockLot, drafts: Draft[]) {
  const deficit = Math.max(0, lot.point - available(lot));
  const pending = drafts.reduce(
    (sum, draft) =>
      sum +
      draft.lines.reduce((count, line) => (line.lotId === lot.id ? count + line.units : count), 0),
    0,
  );
  const refill = Math.max(0, 2 * lot.point - available(lot) - pending);
  const onOrder = !!(lot.expected || pending);
  const suggested = deficit > 0 ? Math.ceil(refill / lot.pack) * lot.pack : 0;
  return {
    deficit,
    pending,
    suggested,
    riskCents: Math.max(0, deficit - pending - (lot.expected ?? 0)) * lot.costCents,
    urgency: onOrder ? "On order" : available(lot) === 0 ? "Out of stock" : "Low stock",
    cover: Math.floor(available(lot) / (lot.dailyDemand ?? 1)),
  };
}

export function draftCost(order: Draft) {
  return order.lines.reduce((sum, line) => sum + line.units * line.costCents, 0);
}

export function draftOrders(
  book: StockBook,
  requests: { lotId: string; units: number }[],
): PlanningResult<StockBook> {
  if (!requests.length) return { ok: false, error: "Select at least one SKU." };
  const added: Draft[] = [];
  const seen = new Set<string>();
  for (const { lotId, units } of requests) {
    const lot = book.lots.find((row) => row.id === lotId);
    if (!lot || seen.has(lotId)) return { ok: false, error: "Choose each stock row exactly once." };
    if (lot.discontinued) return { ok: false, error: "Discontinued items cannot be reordered." };
    seen.add(lotId);
    if (!validPlanningCount(units) || !units)
      return { ok: false, error: "Enter a positive whole number of units." };
    const { pending } = reorderLine(lot, book.drafts);
    if (!validPlanningCount(units + pending + lot.onHand))
      return { ok: false, error: "This delivery would exceed the warehouse capacity." };
    let order = added.find(
      (item) => item.supplier === lot.supplier && item.location === lot.location,
    );
    if (!order) {
      order = {
        reference: "PO-" + (8401 + book.drafts.length + added.length),
        supplier: lot.supplier,
        location: lot.location,
        lines: [],
      };
      added.push(order);
    }
    order.lines.push({ lotId, units, costCents: lot.costCents });
  }
  return { ok: true, value: { ...book, drafts: [...added, ...book.drafts] } };
}

type StockChange =
  | { kind: "add" | "remove"; units: number; reason: string }
  | { kind: "transfer"; units: number; destination: string };

// A bulk edit either updates every selected lot and its history, or none of them.
// Transfers preserve allocated units and record both sides of the move.
export function changeStock(
  book: StockBook,
  ids: string[],
  action: StockChange,
  day: string,
): PlanningResult<StockBook> {
  if (!ids.length || new Set(ids).size !== ids.length)
    return { ok: false, error: "Choose each stock row exactly once." };
  if (!validPlanningCount(action.units) || !action.units)
    return { ok: false, error: "Enter a positive whole number of units." };
  if (action.kind === "transfer") {
    if (!book.lots.some((lot) => lot.location === action.destination))
      return { ok: false, error: "Choose a destination warehouse." };
    if (book.lots.some((lot) => ids.includes(lot.id) && lot.location === action.destination))
      return { ok: false, error: "Choose a different destination warehouse." };
  } else if (!action.reason.trim()) return { ok: false, error: "Choose an adjustment reason." };

  const lots = new Map(book.lots.map((lot) => [lot.id, lot]));
  const history: Movement[] = [];
  function apply(lot: StockLot, delta: number, label: string) {
    const balance = lot.onHand + delta;
    if (!validPlanningCount(balance) || (delta < 0 && balance < lot.allocated)) return false;
    lots.set(lot.id, {
      ...lot,
      onHand: balance,
      inbound: lot.inbound + Math.max(0, delta),
      outbound: lot.outbound + Math.max(0, -delta),
      updated: day,
    });
    history.push({ lotId: lot.id, label, units: delta, balance, day });
    return true;
  }

  for (const id of ids) {
    const lot = lots.get(id);
    if (!lot) return { ok: false, error: "A selected SKU is no longer in the ledger." };
    const delta = action.kind === "add" ? action.units : -action.units;
    if (
      !apply(
        lot,
        delta,
        action.kind === "transfer" ? "Transfer to " + action.destination : action.reason.trim(),
      )
    )
      return {
        ok: false,
        error:
          delta < 0
            ? lot.sku +
              " has only " +
              available(lot) +
              " available units. Allocated units must stay in place."
            : "This adjustment would exceed the warehouse capacity.",
      };
    if (action.kind !== "transfer") continue;
    const destination = Array.from(lots.values()).find(
      (row) => row.sku === lot.sku && row.location === action.destination,
    ) ?? {
      ...lot,
      id: lot.sku + "@" + action.destination,
      location: action.destination,
      bin: "Receiving",
      onHand: 0,
      allocated: 0,
      inbound: 0,
      outbound: 0,
      expected: 0,
    };
    if (!apply(destination, action.units, "Transfer from " + lot.location))
      return { ok: false, error: "The destination warehouse has insufficient capacity." };
  }
  return {
    ok: true,
    value: { ...book, lots: Array.from(lots.values()), movements: [...history, ...book.movements] },
  };
}

export function revisePoint(book: StockBook, id: string, point: number): PlanningResult<StockBook> {
  if (!book.lots.some((lot) => lot.id === id))
    return { ok: false, error: "Choose an existing product." };
  if (!validPlanningCount(point) || point === 0 || point > 100_000)
    return { ok: false, error: "Enter a reorder point from 1 to 100,000." };
  return {
    ok: true,
    value: { ...book, lots: book.lots.map((lot) => (lot.id === id ? { ...lot, point } : lot)) },
  };
}

export function archiveProduct(book: StockBook, id: string): PlanningResult<StockBook> {
  if (!book.lots.some((lot) => lot.id === id))
    return { ok: false, error: "Choose an existing product." };
  if (book.drafts.some((order) => order.lines.some((line) => line.lotId === id)))
    return {
      ok: false,
      error: "This product is in a purchase draft. Undo the draft before archiving it.",
    };
  return { ok: true, value: { ...book, lots: book.lots.filter((lot) => lot.id !== id) } };
}
