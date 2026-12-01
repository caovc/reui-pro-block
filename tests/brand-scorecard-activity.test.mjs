import assert from "node:assert/strict";
import test from "node:test";
import { readBrandActivity } from "../src/blocks/data/grid-advanced-brand-scorecard-activity.ts";
import {
  createMerchBook,
  reviewMonths,
  saveMerchLine,
} from "../src/blocks/data/grid-advanced-merch-review-model.ts";

function sales(month, grossCents, closingUnits) {
  return { month, grossCents, discountCents: 50, returnedCents: 50, units: 100, closingUnits };
}

test("period order and review measures are weighted, stock is the ending snapshot", () => {
  const line = {
    months: [sales("2026-01", 1100, 12), sales("2026-02", 2100, 20)],
    activity: [
      {
        month: "2026-01",
        orders: 1,
        firstOrders: 1,
        reviewCount: 1,
        reviewStars: 3,
        agedUnits: 5,
        unitCostCents: 5,
      },
      {
        month: "2026-02",
        orders: 3,
        firstOrders: 1,
        reviewCount: 3,
        reviewStars: 15,
        agedUnits: 4,
        unitCostCents: 7,
      },
    ],
  };
  assert.deepEqual(readBrandActivity([line], ["2026-02", "2026-01", "2026-01"]), {
    orders: 4,
    averageOrderCents: 750,
    newCustomers: 2,
    repeatOrdersBps: 5000,
    reviewRating: 4.5,
    agedStockBps: 2000,
    stockCostCents: 140,
    complete: true,
  });
  const partial = readBrandActivity([line], ["2025-12", "2026-02"]);
  assert.equal(partial.orders, null);
  assert.equal(partial.stockCostCents, 140);
  assert.equal(partial.complete, false);
});

test("original activity remains complete across the two years and follows product-line edits", () => {
  const book = createMerchBook();
  const line = book.lines.at(-1);
  const month = reviewMonths.at(-1);
  for (const period of reviewMonths) {
    assert.equal(readBrandActivity(book.lines, [period]).complete, true);
  }
  const { weeklyNetCents: _weeklyNetCents, ...current } = line.months.at(-1);
  const draft = { ...line, current: { ...current, grossCents: current.grossCents + 100000 } };
  const edited = saveMerchLine(book, line.id, draft).lines.at(-1);
  const before = readBrandActivity([line], [month]);
  const after = readBrandActivity([edited], [month]);
  assert.equal(after.orders, before.orders);
  assert.ok(after.averageOrderCents > before.averageOrderCents);
  const reduced = { ...book, lines: book.lines.slice(0, -1) };
  const added = saveMerchLine(reduced, null, draft).lines.at(-1);
  assert.equal(added.id, line.id);
  assert.equal(readBrandActivity([added], [month]).orders, null);
  assert.equal(readBrandActivity([line, added], [month]).stockCostCents, null);
});
