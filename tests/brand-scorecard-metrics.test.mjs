import assert from "node:assert/strict";
import test from "node:test";
import {
  readBrandMonthlyMetrics,
  summarizeBrandMonths,
} from "../src/blocks/data/grid-advanced-brand-scorecard-metrics.ts";
import {
  createMerchBook,
  merchRangeSeries,
  reviewMonths,
} from "../src/blocks/data/grid-advanced-merch-review-model.ts";

const absentActivity = {
  orders: null,
  averageOrderCents: null,
  newCustomers: null,
  repeatOrdersBps: null,
  reviewRating: null,
  agedStockBps: null,
  stockCostCents: null,
};

function record(month, grossCents, discountCents, returnedCents, costCents) {
  return {
    month,
    grossCents,
    discountCents,
    returnedCents,
    costCents,
    units: 100,
    returnedUnits: 0,
    closingUnits: 20,
    planCents: 10000,
    weeklyNetCents: [0, 0, 0, grossCents - discountCents - returnedCents],
  };
}
function line(id, months) {
  return {
    id,
    name: id,
    department: "Home",
    brandId: "northfork",
    targetMarginBps: 4400,
    call: "Maintain",
    months,
    promotions: [],
  };
}

test("markdown and margin weight actual cash and remove returns before calculating markdown", () => {
  const lines = [
    line("small", [record("2026-01", 10000, 800, 2000, 3000)]),
    line("large", [record("2026-01", 90000, 900, 0, 40000)]),
  ];
  assert.deepEqual(readBrandMonthlyMetrics(lines, ["2026-01"]), [
    {
      ...absentActivity,
      month: "2026-01",
      observed: true,
      complete: true,
      netCents: 96300,
      growthBps: null,
      marginBps: 5535,
      markdownBps: 173,
      returnBps: 0,
      sellThroughBps: 8333,
      profitPerStyleCents: 26650,
    },
  ]);
  assert.notEqual(readBrandMonthlyMetrics(lines, ["2026-01"])[0].markdownBps, (1000 + 100) / 2);
});

test("zero sales, zero markdown, missing months and partial line history remain distinct", () => {
  const lines = [
    line("one", [record("2026-01", 0, 0, 0, 0), record("2026-02", 10000, 0, 0, 8000)]),
    line("two", [record("2026-01", 0, 0, 0, 0)]),
  ];
  const readings = readBrandMonthlyMetrics(lines, ["2026-03", "2026-01", "2026-02", "2026-01"]);
  assert.deepEqual(readings, [
    {
      ...absentActivity,
      month: "2026-01",
      observed: true,
      complete: true,
      netCents: 0,
      growthBps: null,
      marginBps: null,
      markdownBps: null,
      returnBps: 0,
      sellThroughBps: 8333,
      profitPerStyleCents: 0,
    },
    {
      ...absentActivity,
      month: "2026-02",
      observed: true,
      complete: false,
      netCents: 10000,
      growthBps: null,
      marginBps: 2000,
      markdownBps: 0,
      returnBps: 0,
      sellThroughBps: 8333,
      profitPerStyleCents: 2000,
    },
    {
      ...absentActivity,
      month: "2026-03",
      observed: false,
      complete: false,
      netCents: null,
      growthBps: null,
      marginBps: null,
      markdownBps: null,
      returnBps: null,
      sellThroughBps: null,
      profitPerStyleCents: null,
    },
  ]);
  assert.deepEqual(summarizeBrandMonths(readings, "markdownBps"), {
    expectedCount: 3,
    count: 1,
    complete: false,
    low: 0,
    high: 0,
    median: 0,
    lowMonths: ["2026-02"],
    highMonths: ["2026-02"],
  });
  assert.deepEqual(summarizeBrandMonths(readBrandMonthlyMetrics([], []), "netCents"), {
    expectedCount: 0,
    count: 0,
    complete: false,
    low: null,
    high: null,
    median: null,
    lowMonths: [],
    highMonths: [],
  });
});

test("growth needs the same complete scope in both years; negative actual margins remain negative", () => {
  const complete = [
    line("one", [record("2025-01", 10000, 0, 0, 8000), record("2026-01", 12000, 0, 0, 18000)]),
  ];
  const reading = readBrandMonthlyMetrics(complete, ["2026-01"])[0];
  assert.equal(reading.growthBps, 2000);
  assert.equal(reading.marginBps, -5000);
  const partialPrior = [...complete, line("new", [record("2026-01", 5000, 0, 0, 2000)])];
  assert.equal(readBrandMonthlyMetrics(partialPrior, ["2026-01"])[0].growthBps, null);
  const zeroPrior = [
    line("one", [record("2025-01", 0, 0, 0, 0), record("2026-01", 12000, 0, 0, 8000)]),
  ];
  assert.equal(readBrandMonthlyMetrics(zeroPrior, ["2026-01"])[0].growthBps, null);
});

test("monthly portfolio high, median and low summarize months with exact even-count medians and ties", () => {
  const readings = [10, 1, 8, 1].map((value, index) => ({
    month: `2026-0${index + 1}`,
    observed: true,
    complete: true,
    netCents: value,
    marginBps: value,
    markdownBps: value,
    profitPerStyleCents: value,
  }));
  assert.deepEqual(summarizeBrandMonths(readings, "netCents"), {
    expectedCount: 4,
    count: 4,
    complete: true,
    low: 1,
    high: 10,
    median: 4.5,
    lowMonths: ["2026-02", "2026-04"],
    highMonths: ["2026-01"],
  });
  assert.equal(summarizeBrandMonths(readings.slice(0, 3), "netCents").median, 8);
});

test("monthly profit per style averages recorded products, preserves sparse history and rounds cents once", () => {
  const lines = [
    line("one", [
      record("2026-01", 100, 0, 0, 0),
      record("2026-02", 100, 0, 0, 200),
      record("2026-03", 100, 0, 0, 100),
    ]),
    line("two", [record("2026-01", 100, 0, 0, 99), record("2026-02", 100, 0, 0, 101)]),
    line("no-records", []),
  ];
  const readings = readBrandMonthlyMetrics(lines, ["2026-01", "2026-02", "2026-03", "2026-04"]);
  assert.deepEqual(
    readings.map((reading) => reading.profitPerStyleCents),
    [51, -51, 0, null],
  );
  assert.ok(readings.every((reading) => reading.complete === false));
  assert.equal(summarizeBrandMonths(readings, "profitPerStyleCents").count, 3);
  const fractionalProducts = [
    line("a", [record("2026-01", 1, 0, 0, 0)]),
    line("b", [record("2026-01", 1, 0, 0, 0)]),
    line("c", [record("2026-01", 1, 0, 0, 1)]),
  ];
  assert.equal(readBrandMonthlyMetrics(fractionalProducts, ["2026-01"])[0].profitPerStyleCents, 1);
});

test("original trailing twelve months reconcile brand cash to portfolio with complete observations", () => {
  const book = createMerchBook();
  const months = reviewMonths.slice(-12);
  const portfolio = readBrandMonthlyMetrics(book.lines, months);
  const brands = book.brands.map((brand) =>
    readBrandMonthlyMetrics(
      book.lines.filter((line) => line.brandId === brand.id),
      months,
    ),
  );
  assert.equal(months[0], "2025-11");
  assert.equal(months.at(-1), "2026-10");
  assert.equal(portfolio.length, 12);
  assert.equal(portfolio.at(-1).profitPerStyleCents, 1031770);
  assert.equal(brands.at(-1).at(-1).profitPerStyleCents, 1741112);
  for (let index = 0; index < 12; index++) {
    assert.ok(portfolio[index].complete);
    assert.equal(
      portfolio[index].netCents,
      brands.reduce((sum, readings) => sum + readings[index].netCents, 0),
    );
  }
  for (const metric of [
    "netCents",
    "growthBps",
    "marginBps",
    "markdownBps",
    "returnBps",
    "sellThroughBps",
    "profitPerStyleCents",
    ...Object.keys(absentActivity),
  ]) {
    const summary = summarizeBrandMonths(portfolio, metric);
    assert.equal(summary.count, 12);
    assert.equal(summary.complete, true);
    assert.ok(summary.low <= summary.median && summary.median <= summary.high);
  }
});

test("monthly analysis does not mutate original records or alter the existing weekly range", () => {
  const book = createMerchBook();
  const months = reviewMonths.slice(-12);
  const original = structuredClone(book);
  const weekly = merchRangeSeries(book.lines, months);
  readBrandMonthlyMetrics(book.lines, months);
  assert.deepEqual(book, original);
  assert.deepEqual(merchRangeSeries(book.lines, months), weekly);
  const monthly = readBrandMonthlyMetrics(book.lines, months);
  weekly.forEach((record, index) =>
    assert.equal(
      record.weeks.reduce((sum, value) => sum + value, 0),
      monthly[index].netCents,
    ),
  );
});
