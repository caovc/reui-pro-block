import {
  merchantReceiptLabels,
  type MerchantInventoryBook,
  type MerchantReceiptChannel,
} from "./merchant-inventory-model";

export const merchantReceiptSources = Object.keys(
  merchantReceiptLabels,
) as MerchantReceiptChannel[];

export function merchantCompact(value: number) {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function merchantMoney(cents: number) {
  return `$${merchantCompact(cents / 100)}`;
}

export function readMerchantCategories(book: MerchantInventoryBook) {
  const groups = new Map<string, { name: string; revenue: number; units: number; prior: number }>();
  for (const sku of book.skus) {
    const row = groups.get(sku.category) ?? { name: sku.category, revenue: 0, units: 0, prior: 0 };
    row.revenue += sku.salesUnits28 * sku.unitPriceCents;
    row.units += sku.salesUnits28;
    row.prior += sku.salesUnitsPrior28 * sku.unitPriceCents;
    groups.set(sku.category, row);
  }
  return [...groups.values()].map((row) => ({
    ...row,
    change: row.prior ? ((row.revenue - row.prior) / row.prior) * 100 : null,
  }));
}

export function merchantCategoryKey(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function readMerchantReceipts(
  book: MerchantInventoryBook,
  month: string,
  sources: readonly MerchantReceiptChannel[],
  now: string,
) {
  const [year, monthNumber] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const today = now.slice(0, 7) === month ? Number(now.slice(8, 10)) : daysInMonth;
  const monthReceipts = book.receipts.filter((receipt) => {
    const date = receipt.status === "received" ? receipt.receivedAt : receipt.expectedAt;
    return date?.startsWith(month) && sources.includes(receipt.channel);
  });
  const days = Array.from({ length: daysInMonth }, (_, index) => ({
    day: index + 1,
    received: 0,
    expected: 0,
    prior: 0,
    sources: Object.fromEntries(sources.map((source) => [source, 0])) as Record<string, number>,
  }));
  const sourceRows = sources.map((name) => ({ name, received: 0, expected: 0, prior: 0 }));
  const previousMonth = new Date(Date.UTC(year, monthNumber - 2, 1)).toISOString().slice(0, 7);
  for (const receipt of monthReceipts) {
    const date = receipt.status === "received" ? receipt.receivedAt : receipt.expectedAt;
    const day = days[Number(date?.slice(8, 10)) - 1];
    if (!day) continue;
    const value = receipt.units * receipt.unitCostCents;
    const source = sourceRows.find((row) => row.name === receipt.channel);
    if (receipt.status === "received") {
      day.received += value;
      if (source) source.received += value;
    } else {
      day.expected += value;
      if (source) source.expected += value;
    }
    day.sources[receipt.channel] = (day.sources[receipt.channel] ?? 0) + value;
  }
  for (const receipt of book.receipts) {
    if (receipt.status !== "received" || !receipt.receivedAt?.startsWith(previousMonth)) continue;
    const source = sourceRows.find((row) => row.name === receipt.channel);
    if (source) {
      const value = receipt.units * receipt.unitCostCents;
      source.prior += value;
      const day = days[Number(receipt.receivedAt.slice(8, 10)) - 1];
      if (day) day.prior += value;
    }
  }
  const received = days.reduce((total, day) => total + day.received, 0);
  const expected = days.reduce((total, day) => total + day.expected, 0);
  const allPrior = book.receipts
    .filter(
      (receipt) => receipt.status === "received" && receipt.receivedAt?.startsWith(previousMonth),
    )
    .reduce((total, receipt) => total + receipt.units * receipt.unitCostCents, 0);
  const selectedPrior = sourceRows.reduce((total, source) => total + source.prior, 0);
  const allMonth = book.receipts
    .filter((receipt) => (receipt.receivedAt ?? receipt.expectedAt).startsWith(month))
    .reduce((total, receipt) => total + receipt.units * receipt.unitCostCents, 0);
  const channelFraction = allPrior
    ? selectedPrior / allPrior
    : allMonth
      ? (received + expected) / allMonth
      : sources.length === merchantReceiptSources.length
        ? 1
        : 0;
  const dailyCost =
    book.skus.reduce((total, sku) => total + sku.dailyDemand * sku.unitCostCents, 0) *
    channelFraction;
  // A replenishment budget follows the shared SKU demand, rather than an unrelated fixture.
  const target = Math.round(dailyCost * daysInMonth);
  const elapsed = Math.max(1, today);
  const pace = Math.round((target * elapsed) / daysInMonth);
  const forecast = Math.round((received / elapsed) * daysInMonth + expected);
  const remainingDays = Math.max(0, daysInMonth - today);
  const neededPerDay = remainingDays
    ? Math.max(0, target - received - expected) / remainingDays
    : 0;
  return {
    days,
    sourceRows,
    received,
    expected,
    target,
    pace,
    forecast,
    today,
    daysInMonth,
    neededPerDay,
    dailyAverage: received / elapsed,
    previousMonth,
    receipts: monthReceipts,
  };
}
