import assert from "node:assert/strict";
import test from "node:test";
import { createMerchantInventoryBook } from "../src/templates/business/merchant-inventory-model.ts";
import {
  createMerchantMixDraft,
  merchantAssortmentCsv,
  merchantMixTargets,
  readAssortmentLines,
  readAssortmentPeriod,
  readMerchantMix,
} from "../src/templates/business/merchant-assortment-model.ts";

function sample() {
  const original = createMerchantInventoryBook();
  return {
    ...original,
    skus: [
      {
        ...original.skus[0],
        category: "Audio",
        onHand: 10,
        reorderPoint: 10,
        dailyDemand: 1,
        unitCostCents: 100,
        unitPriceCents: 200,
        salesUnits28: 10,
        salesUnitsPrior28: 5,
      },
      {
        ...original.skus[1],
        category: "Headphones",
        onHand: 0,
        reorderPoint: 10,
        dailyDemand: 1,
        unitCostCents: 200,
        unitPriceCents: 400,
        salesUnits28: 20,
        salesUnitsPrior28: 10,
      },
    ],
    receipts: [
      {
        id: "inbound",
        batchId: "inbound",
        skuId: original.skus[0].id,
        source: "Recorded delivery",
        channel: "vendor",
        units: 5,
        unitCostCents: 100,
        status: "expected",
        expectedAt: "2026-11-25T10:00:00.000Z",
      },
    ],
  };
}

test("assortment financial values use recorded units and catalogue cents without fabricating earlier windows", () => {
  const book = sample();
  const original = structuredClone(book);
  const guards = { weeklySalesCents: 500, marginFloorBps: 4000 };
  const current = readAssortmentLines(book, "4w", guards)[0];
  assert.deepEqual(
    [
      current.units,
      current.revenueCents,
      current.profitCents,
      current.marginBps,
      current.growthBps,
      current.met,
      current.status,
    ],
    [10, 2000, 1000, 5000, 10000, 2, "At Risk"],
  );
  const previous = readAssortmentLines(book, "prior4w", guards)[0];
  assert.deepEqual(
    [previous.units, previous.revenueCents, previous.profitCents, previous.growthBps],
    [5, 1000, 500, null],
  );
  assert.equal(
    readAssortmentLines(book, "4w", { ...guards, weeklySalesCents: 501 })[0].status,
    "Off Track",
  );
  const stocked = { ...book, skus: book.skus.map((sku) => ({ ...sku, onHand: 20 })) };
  const after = readAssortmentLines(stocked, "4w", guards)[0];
  assert.equal(after.status, "On Track");
  assert.equal(after.revenueCents, current.revenueCents);
  assert.equal(after.profitCents, current.profitCents);
  assert.deepEqual(book, original);
  assert.equal(readAssortmentPeriod("4"), "4w");
  assert.equal(readAssortmentPeriod("prior4w"), "prior4w");
  assert.equal(readAssortmentPeriod("13"), "4w");
});

test("mix whole-basis-point targets sum to exactly 100% and retain stable tied remainders", () => {
  const book = sample();
  const categories = ["Audio", "Headphones", "Coffee"];
  assert.deepEqual(merchantMixTargets(book, categories, true), {
    Audio: 3334,
    Headphones: 3333,
    Coffee: 3333,
  });
  assert.deepEqual(merchantMixTargets(book, ["Audio", "Headphones"]), {
    Audio: 2000,
    Headphones: 8000,
  });
  assert.deepEqual(merchantMixTargets(book, []), {});
  const draft = createMerchantMixDraft(book, categories);
  assert.equal(
    Object.values(draft.targets).reduce((sum, value) => sum + value, 0),
    10000,
  );
  assert.deepEqual(draft.categories, categories);
  assert.notEqual(draft.categories, categories);
});

test("mix budgets include existing inbound and create unique whole-unit proposals within the exact remaining cash", () => {
  const book = sample();
  const before = structuredClone(book);
  const draft = {
    ...createMerchantMixDraft(book, ["Audio", "Headphones"]),
    budgetCents: 10000,
    targets: { Audio: 5000, Headphones: 5000 },
    minimums: { Audio: 0, Headphones: 0 },
  };
  const report = readMerchantMix(book, draft);
  assert.equal(report.stockCents, 1000);
  assert.equal(report.inboundCents, 500);
  assert.equal(report.availableCents, 8500);
  assert.deepEqual(report.lines, [
    { skuId: book.skus[0].id, units: 35 },
    { skuId: book.skus[1].id, units: 25 },
  ]);
  assert.equal(report.orderCents, 8500);
  assert.equal(report.remainingCents, 0);
  assert.equal(new Set(report.lines.map((line) => line.skuId)).size, report.lines.length);
  assert(report.lines.every((line) => Number.isSafeInteger(line.units) && line.units > 0));
  const reorder = readMerchantMix(book, { ...draft, orderTo: "reorder" });
  assert.deepEqual(reorder.lines, [{ skuId: book.skus[1].id, units: 10 }]);
  assert.equal(reorder.orderCents, 2000);
  assert.deepEqual(book, before);
});

test("invalid totals and unfunded requested orders retain the plan but cannot create purchase lines", () => {
  const book = sample();
  const draft = {
    ...createMerchantMixDraft(book, ["Audio", "Headphones"]),
    budgetCents: 10000,
    minimums: { Audio: 0, Headphones: 0 },
  };
  const wrongTotal = readMerchantMix(book, {
    ...draft,
    targets: { Audio: 4000, Headphones: 5000 },
  });
  assert.match(wrongTotal.error, /90\.00%/);
  assert.deepEqual(wrongTotal.lines, []);
  const overBudget = readMerchantMix(book, { ...draft, orderBudgets: { Audio: 8501 } });
  assert.match(overBudget.error, /exceed/);
  assert.equal(overBudget.orderCents, 0);
  assert.deepEqual(overBudget.lines, []);
  assert.deepEqual(draft.orderBudgets, {});
});

test("a zero-target category is on hold and cannot consume purchase budget through stale manual orders", () => {
  const book = sample();
  const draft = {
    ...createMerchantMixDraft(book, ["Audio", "Headphones"]),
    orderTo: "reorder",
    budgetCents: 10000,
    targets: { Audio: 10000, Headphones: 0 },
    minimums: { Audio: 0, Headphones: 0 },
    orderBudgets: { Headphones: 999999 },
  };
  const report = readMerchantMix(book, draft);
  assert.equal(report.error, null);
  assert.equal(report.categories[1].state, "On hold");
  assert.deepEqual(report.categories[1].proposed, []);
  assert.equal(report.categories[1].orderCents, 0);
  assert.deepEqual(report.lines, []);
});

test("zero sales, unpriced stock and exact CSV escaping keep missing facts distinct from measured zero", () => {
  const book = sample();
  book.skus = [
    {
      ...book.skus[0],
      name: 'Cove "Wireless", Speaker',
      salesUnits28: 0,
      salesUnitsPrior28: 0,
      onHand: 0,
      unitPriceCents: 0,
      unitCostCents: 0,
    },
  ];
  book.receipts = [];
  const rows = readAssortmentLines(book, "4w", { weeklySalesCents: 500, marginFloorBps: 2500 });
  assert.equal(rows[0].status, "No Sales");
  assert.equal(rows[0].revenueCents, 0);
  assert.equal(rows[0].profitCents, 0);
  assert.equal(rows[0].marginBps, null);
  assert.equal(rows[0].growthBps, null);
  const mix = readMerchantMix(book, createMerchantMixDraft(book, ["Audio"]));
  assert.equal(mix.categories[0].state, "Unpriced");
  assert.deepEqual(mix.lines, []);
  assert.equal(
    merchantAssortmentCsv(rows, "4w"),
    '"SKU","Name","Category","Period","Units","Sales value USD","Profit USD","Margin percent","Change percent","KPI status"\r\n"BL-SKU-1001","Cove ""Wireless"", Speaker","Audio","4w","0","0.00","0.00","","","No Sales"\r\n',
  );
});
