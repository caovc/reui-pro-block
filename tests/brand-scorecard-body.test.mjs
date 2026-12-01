import assert from "node:assert/strict";
import test from "node:test";
import {
  brandBodyRows,
  brandBodyMetrics,
  readBrandBody,
  readBrandScorecard,
} from "../src/blocks/data/grid-advanced-brand-scorecard-body.ts";
import {
  createMerchBook,
  merchNet,
  reviewMonths,
  removeMerchBrand,
  saveMerchLine,
} from "../src/blocks/data/grid-advanced-merch-review-model.ts";

const months = reviewMonths.slice(-12);

test("four real tree groups retain all eighteen reference row identities", () => {
  const groups = brandBodyRows();
  assert.deepEqual(
    groups.map((row) => row.metric.section),
    ["Sales", "Margin", "Customers", "Stock"],
  );
  assert.deepEqual(
    groups.flatMap((row) => [row, ...row.children]).map((row) => row.id),
    brandBodyMetrics.map((metric) => metric.id),
  );
  assert.equal(brandBodyMetrics.length, 18);
  assert.deepEqual(
    brandBodyRows("Additional").map((row) => row.id),
    ["profitCents", "attainmentBps", "soldUnits", "coverWeeks"],
  );
});

test("period financial values reconcile to raw cash records rather than October alone", () => {
  const book = createMerchBook();
  const raw = book.lines.flatMap((line) =>
    line.months.filter((record) => months.includes(record.month)),
  );
  const sum = (key) => raw.reduce((value, row) => value + row[key], 0);
  const net = raw.reduce((value, row) => value + merchNet(row), 0);
  const reading = readBrandBody(book.lines, months).values;
  assert.equal(reading.netCents, net);
  assert.equal(reading.marginBps, Math.round(((net - sum("costCents")) / net) * 10000));
  assert.equal(
    reading.markdownBps,
    Math.round((sum("discountCents") / (sum("grossCents") - sum("returnedCents"))) * 10000),
  );
  assert.equal(
    reading.profitPerStyleCents,
    Math.round((net - sum("costCents")) / book.lines.length),
  );
  assert.equal(reading.returnBps, Math.round((sum("returnedUnits") / sum("units")) * 10000));
  const expectedOrders = book.lines
    .flatMap((line) => line.activity.filter((record) => months.includes(record.month)))
    .reduce((sum, record) => sum + record.orders, 0);
  assert.equal(reading.orders, expectedOrders);
});

test("period filters, missing history and new product lines never manufacture customer observations", () => {
  const book = createMerchBook();
  const first = book.lines[0];
  const partial = readBrandBody([first], [reviewMonths[0], "2027-01"]);
  assert.equal(partial.complete, false);
  assert.equal(partial.values.orders, null);
  assert.equal(partial.values.growthBps, null);
  const noActivity = { ...first, id: "new-line", activity: undefined };
  const reading = readBrandBody([noActivity], months);
  assert.equal(reading.values.orders, null);
  assert.equal(reading.values.newCustomers, null);
  assert.equal(reading.values.agedStockBps, null);
  assert.ok(reading.values.netCents > 0);
});

test("section scores are independent of filtered display order and use tied competition ranks", () => {
  const book = createMerchBook();
  const before = readBrandScorecard(book, months);
  const reordered = readBrandScorecard({ ...book, brands: [...book.brands].reverse() }, months);
  for (const brand of book.brands)
    for (const id of ["salesRank", "marginRank", "customersRank", "stockRank"])
      assert.equal(
        before.brands.get(brand.id).values[id],
        reordered.brands.get(brand.id).values[id],
      );
  const identical = { ...book.lines[0], brandId: "copy", id: "copied-line" };
  const tied = readBrandScorecard(
    {
      brands: [book.brands[0], { ...book.brands[0], id: "copy" }],
      lines: [book.lines[0], identical],
    },
    months,
  );
  assert.equal(tied.brands.get("copy").values.salesRank, 1);
  assert.equal(tied.brands.get(book.brands[0].id).values.salesRank, 1);
});

test("financial edits and delete/undo read the current book without stale period or rank caches", () => {
  const book = createMerchBook();
  const line = book.lines[0];
  const { weeklyNetCents: _weeklyNetCents, ...current } = line.months.at(-1);
  const edited = saveMerchLine(book, line.id, {
    ...line,
    current: { ...current, grossCents: current.grossCents + 10000 },
  });
  assert.equal(
    readBrandBody(edited.lines, months).values.netCents -
      readBrandBody(book.lines, months).values.netCents,
    10000,
  );
  const removed = removeMerchBrand(book, book.brands[0].id);
  assert.equal(readBrandScorecard(removed, months).brands.has(book.brands[0].id), false);
  assert.equal(readBrandScorecard(book, months).brands.has(book.brands[0].id), true);
});
