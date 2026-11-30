import type { MerchantInventoryBook } from "./merchant-inventory-model";

export type AssortmentPeriod = "4w" | "prior4w";
export type AssortmentGuardrails = { weeklySalesCents: number; marginFloorBps: number };
export type AssortmentStatus = "On Track" | "At Risk" | "Off Track" | "No Sales";
export type MerchantMixLine = { skuId: string; units: number };

export function readAssortmentPeriod(value: string | null): AssortmentPeriod {
  return value === "prior4w" ? "prior4w" : "4w";
}

export function readAssortmentLines(
  book: MerchantInventoryBook,
  period: AssortmentPeriod,
  guardrails: AssortmentGuardrails,
) {
  return book.skus.map((sku) => {
    const units = period === "4w" ? sku.salesUnits28 : sku.salesUnitsPrior28;
    const latestRevenueCents = sku.salesUnits28 * sku.unitPriceCents;
    const priorRevenueCents = sku.salesUnitsPrior28 * sku.unitPriceCents;
    const revenueCents = units * sku.unitPriceCents;
    const profitCents = units * (sku.unitPriceCents - sku.unitCostCents);
    const marginBps = revenueCents > 0 ? Math.round((profitCents / revenueCents) * 10000) : null;
    const growthBps =
      period === "4w" && priorRevenueCents > 0
        ? Math.round(((revenueCents - priorRevenueCents) / priorRevenueCents) * 10000)
        : null;
    const checks = [
      { label: "Four-week sales target", passed: revenueCents >= guardrails.weeklySalesCents * 4 },
      {
        label: "Margin floor",
        passed: marginBps !== null && marginBps >= guardrails.marginFloorBps,
      },
      { label: "Current stock above reorder point", passed: sku.onHand > sku.reorderPoint },
    ];
    const met = checks.filter((check) => check.passed).length;
    const status: AssortmentStatus =
      units === 0 ? "No Sales" : met === 3 ? "On Track" : met === 2 ? "At Risk" : "Off Track";
    return {
      sku,
      units,
      revenueCents,
      profitCents,
      marginBps,
      growthBps,
      latestRevenueCents,
      priorRevenueCents,
      checks,
      met,
      status,
    };
  });
}

export type AssortmentLine = ReturnType<typeof readAssortmentLines>[number];
export type MerchantMixDraft = {
  categories: string[];
  plan: "demand" | "balanced";
  orderTo: "target" | "reorder";
  budgetCents: number;
  targets: Record<string, number>;
  tolerances: Record<string, number>;
  minimums: Record<string, number>;
  orderBudgets: Record<string, number>;
};

// Allocate whole basis points once. The remainder stays with the largest
// fractions so a genuine 100% plan never becomes 99.9% through row rounding.
export function merchantMixTargets(
  book: MerchantInventoryBook,
  categories: string[],
  balanced = false,
) {
  const values = categories.map((category) =>
    balanced
      ? 1
      : book.skus
          .filter((sku) => sku.category === category)
          .reduce((total, sku) => total + sku.salesUnits28 * sku.unitCostCents, 0),
  );
  const total = values.reduce((sum, value) => sum + value, 0);
  const weights = total > 0 ? values : values.map(() => 1);
  const denominator = weights.reduce((sum, value) => sum + value, 0);
  if (!denominator) return {};
  const rows = weights.map((weight, index) => ({
    index,
    raw: (weight / denominator) * 10000,
    value: Math.floor((weight / denominator) * 10000),
  }));
  const remainder = 10000 - rows.reduce((sum, row) => sum + row.value, 0);
  const ranked = rows.toSorted((a, b) => b.raw - b.value - (a.raw - a.value) || a.index - b.index);
  for (let index = 0; index < remainder; index++) ranked[index].value++;
  return Object.fromEntries(categories.map((category, index) => [category, rows[index].value]));
}

function expectedUnits(book: MerchantInventoryBook) {
  const units = new Map<string, number>();
  for (const receipt of book.receipts) {
    if (receipt.status === "expected")
      units.set(receipt.skuId, (units.get(receipt.skuId) ?? 0) + receipt.units);
  }
  return units;
}

export function createMerchantMixDraft(
  book: MerchantInventoryBook,
  categories: string[],
): MerchantMixDraft {
  const incoming = expectedUnits(book);
  const currentValue = book.skus
    .filter((sku) => categories.includes(sku.category))
    .reduce((sum, sku) => sum + (sku.onHand + (incoming.get(sku.id) ?? 0)) * sku.unitCostCents, 0);
  return {
    categories: [...categories],
    plan: "demand",
    orderTo: "target",
    // This is an editable working plan, with explicit 10% planning headroom.
    // It does not claim that a purchasing budget was recorded in inventory.
    budgetCents: Math.ceil((currentValue * 1.1) / 10000) * 10000,
    targets: merchantMixTargets(book, categories),
    tolerances: Object.fromEntries(categories.map((category) => [category, 200])),
    minimums: Object.fromEntries(categories.map((category) => [category, 100000])),
    orderBudgets: {},
  };
}

export function readMerchantMix(book: MerchantInventoryBook, draft: MerchantMixDraft) {
  const incoming = expectedUnits(book);
  const categories = draft.categories.map((name) => {
    const skus = book.skus.filter((sku) => sku.category === name);
    const stockCents = skus.reduce((sum, sku) => sum + sku.onHand * sku.unitCostCents, 0);
    const inboundCents = skus.reduce(
      (sum, sku) => sum + (incoming.get(sku.id) ?? 0) * sku.unitCostCents,
      0,
    );
    const units = skus.reduce((sum, sku) => sum + sku.onHand, 0);
    const averageCostCents =
      units > 0
        ? Math.round(stockCents / units)
        : skus.length
          ? Math.round(skus.reduce((sum, sku) => sum + sku.unitCostCents, 0) / skus.length)
          : null;
    const targetBps = draft.targets[name] ?? 0;
    const toleranceBps = draft.tolerances[name] ?? 200;
    const targetCents = Math.round((draft.budgetCents * targetBps) / 10000);
    const reorderCents = skus.reduce(
      (sum, sku) =>
        sum +
        Math.max(0, sku.reorderPoint - sku.onHand - (incoming.get(sku.id) ?? 0)) *
          sku.unitCostCents,
      0,
    );
    return {
      name,
      skus,
      stockCents,
      inboundCents,
      averageCostCents,
      targetBps,
      toleranceBps,
      targetCents,
      desiredCents:
        draft.orderTo === "reorder"
          ? reorderCents
          : Math.max(0, targetCents - stockCents - inboundCents),
    };
  });
  const stockCents = categories.reduce((sum, category) => sum + category.stockCents, 0);
  const inboundCents = categories.reduce((sum, category) => sum + category.inboundCents, 0);
  const availableCents = Math.max(0, draft.budgetCents - stockCents - inboundCents);
  const targetTotalBps = categories.reduce((sum, category) => sum + category.targetBps, 0);
  const manualCents = categories.reduce(
    (sum, category) =>
      sum + (category.targetBps > 0 ? (draft.orderBudgets[category.name] ?? 0) : 0),
    0,
  );
  const automaticDemand = categories
    .filter((category) => category.targetBps > 0 && draft.orderBudgets[category.name] === undefined)
    .reduce((sum, category) => sum + category.desiredCents, 0);
  const factor = automaticDemand
    ? Math.min(1, Math.max(0, availableCents - manualCents) / automaticDemand)
    : 0;
  const error =
    targetTotalBps !== 10000
      ? `Targets total ${(targetTotalBps / 100).toFixed(2)}%. Adjust them to 100% before staging orders.`
      : manualCents > availableCents
        ? "The requested orders exceed the unallocated working budget. Reduce orders or increase the budget."
        : null;
  const lines: MerchantMixLine[] = [];
  const measured = categories.map((category) => {
    const actualBps = stockCents ? Math.round((category.stockCents / stockCents) * 10000) : 0;
    const differenceBps = actualBps - category.targetBps;
    const state =
      category.averageCostCents === null || category.averageCostCents === 0
        ? "Unpriced"
        : category.targetBps === 0
          ? "On hold"
          : Math.abs(differenceBps) <= category.toleranceBps
            ? "On plan"
            : Math.abs(differenceBps) <= category.toleranceBps * 2
              ? "Watch"
              : "Off plan";
    const allowance =
      error || state === "On hold"
        ? 0
        : (draft.orderBudgets[category.name] ?? Math.floor(category.desiredCents * factor));
    const candidates = category.skus.filter((sku) => sku.unitCostCents > 0);
    const shortfalls = candidates.map((sku) =>
      Math.max(0, sku.reorderPoint - sku.onHand - (incoming.get(sku.id) ?? 0)),
    );
    const weights =
      draft.orderTo === "reorder" || shortfalls.some((value) => value > 0)
        ? shortfalls
        : candidates.map((sku) => sku.dailyDemand);
    const weightTotal = weights.reduce((sum, value) => sum + value, 0);
    const proposed =
      allowance >= (draft.minimums[category.name] ?? 0) && weightTotal > 0
        ? candidates.flatMap((sku, index) => {
            const fundedUnits = Math.floor(
              (allowance * weights[index]) / weightTotal / sku.unitCostCents,
            );
            const units =
              draft.orderTo === "reorder" ? Math.min(fundedUnits, shortfalls[index]) : fundedUnits;
            return units > 0 ? [{ skuId: sku.id, units }] : [];
          })
        : [];
    lines.push(...proposed);
    const orderCents = proposed.reduce(
      (sum, line) =>
        sum + line.units * candidates.find((sku) => sku.id === line.skuId)!.unitCostCents,
      0,
    );
    return { ...category, actualBps, differenceBps, state, proposed, orderCents };
  });
  const orderCents = measured.reduce((sum, category) => sum + category.orderCents, 0);
  return {
    categories: measured,
    stockCents,
    inboundCents,
    availableCents,
    targetTotalBps,
    lines,
    orderCents,
    remainingCents: availableCents - orderCents,
    error,
  };
}

export type MerchantMixReport = ReturnType<typeof readMerchantMix>;
export type MerchantMixCategory = MerchantMixReport["categories"][number];

export function merchantAssortmentCsv(rows: AssortmentLine[], period: AssortmentPeriod) {
  const values = [
    [
      "SKU",
      "Name",
      "Category",
      "Period",
      "Units",
      "Sales value USD",
      "Profit USD",
      "Margin percent",
      "Change percent",
      "KPI status",
    ],
    ...rows.map((row) => [
      row.sku.sku,
      row.sku.name,
      row.sku.category,
      period,
      row.units,
      (row.revenueCents / 100).toFixed(2),
      (row.profitCents / 100).toFixed(2),
      row.marginBps === null ? "" : (row.marginBps / 100).toFixed(2),
      row.growthBps === null ? "" : (row.growthBps / 100).toFixed(2),
      row.status,
    ]),
  ];
  return (
    values
      .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
      .join("\r\n") + "\r\n"
  );
}

export function merchantMixCsv(report: MerchantMixReport, draft: MerchantMixDraft) {
  const rows = [
    [
      "Category",
      "Target percent",
      "Actual percent",
      "Tolerance pp",
      "Minimum order USD",
      "Stock value USD",
      "Inbound value USD",
      "Proposed order USD",
    ],
    ...report.categories.map((category) => [
      category.name,
      (category.targetBps / 100).toFixed(2),
      (category.actualBps / 100).toFixed(2),
      (category.toleranceBps / 100).toFixed(2),
      ((draft.minimums[category.name] ?? 0) / 100).toFixed(2),
      (category.stockCents / 100).toFixed(2),
      (category.inboundCents / 100).toFixed(2),
      (category.orderCents / 100).toFixed(2),
    ]),
  ];
  return (
    rows
      .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
      .join("\r\n") + "\r\n"
  );
}
