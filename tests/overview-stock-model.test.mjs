import { test } from "node:test";
import assert from "node:assert/strict";
import { stockRows } from "../src/blocks/data/stock-metrics.ts";
import { archiveProduct, draftOrders, changeStock } from "../src/blocks/data/stock-model.ts";
import {
  initialCatalog,
  inventorySummary,
  shopPhotos,
  categoryPhotos,
  inventoryPace,
  countLots,
  reportDay,
  newProduct,
  addProduct,
} from "../src/blocks/data/overview-stock-model.ts";

test("Warehouse coverage and stock health include reservations without double counting", () => {
  const { book } = initialCatalog(false),
    rows = stockRows(book);
  assert.deepEqual(
    rows.slice(0, 5).map((row) => row.cover),
    [52, 38, 6, 0, 4],
  );
  assert.deepEqual(
    rows.map((row) => row.status),
    [
      "In stock",
      "In stock",
      "Low stock",
      "Out of stock",
      "Low stock",
      "Low stock",
      "Low stock",
      "Backordered",
    ],
  );
  const { count, parts, stats } = inventorySummary(rows, false, "Last 30 days");
  assert.equal(count, 1284);
  assert.deepEqual(parts, [1183, 37, 12, 52]);
  assert.equal(
    parts.reduce((sum, n) => sum + n),
    count,
  );
  assert.deepEqual(
    stats.map((row) => row.value),
    [847000, 1284, 37, 68],
  );
  assert.deepEqual(
    stats.map((row) => row.delta),
    [5.1, 3.4, 8.8, -2.9],
  );
});

test("Cycle count rejects incomplete or reserved stock reductions atomically", () => {
  const { book } = initialCatalog(false);
  const [first] = book.lots,
    last = book.lots.at(-1);
  const counts = Object.fromEntries(book.lots.map((row) => [row.id, row.onHand]));
  assert.equal(countLots(book, { ...counts, [first.id]: null }).ok, false);
  assert.equal(countLots(book, { ...counts, [first.id]: 0, [last.id]: 1 }).ok, false);
  assert.equal(book.lots[0].onHand, 412);
  const adjusted = countLots(book, { ...counts, [first.id]: 0 });
  assert.equal(adjusted.ok, true);
  assert.equal(adjusted.value.movements[0].units, -412);
  assert.equal(adjusted.value.movements[0].day, reportDay);
  const next = inventorySummary(stockRows(adjusted.value), false, "Last 30 days");
  assert.deepEqual(next.parts, [1182, 37, 13, 52]);
  assert.equal(next.adjustment, -412);
  assert.equal(next.stats[0].value, 847000 - 412 * 189);
});

test("Changing periods adjusts the comparison dates, and today's available units follow the ledger", () => {
  for (const [period, n] of [
    ["Last 7 days", 7],
    ["Last 30 days", 30],
    ["Last 90 days", 90],
  ]) {
    const series = inventoryPace(period, 0);
    assert.equal(series.length, n);
    assert.equal(series.at(-1).day, "Jun 25");
    assert.equal(series.at(-1).available, inventoryPace(period, 24).at(-1).available - 24);
  }
  const { book } = initialCatalog(false);
  const rows = stockRows(book);
  assert.notEqual(
    inventorySummary(rows, false, "Last 7 days").stats[1].previous,
    inventorySummary(rows, false, "Last 30 days").stats[1].previous,
  );
});

test("Shop validates product identity and editable quantity, tracks price and cost independently", () => {
  const catalog = initialCatalog(true),
    rows = stockRows(catalog.book);
  const summary = inventorySummary(rows, true, "Last 30 days");
  assert.deepEqual(
    summary.stats.map((item) => item.value),
    [1248, 482000, 38, 9],
  );
  assert.equal(catalog.facts["AP-1042"].price, 4800);
  assert.equal(rows[0].costCents, 2400);
  const draft = {
    ...newProduct,
    name: "Linen cap",
    sku: "LC-20",
    supplier: "Fjord",
    price: 3500,
    cost: 1200,
    onHand: 0,
  };
  for (const bad of [
    { name: "  " },
    { supplier: "" },
    { sku: "AP-1042 " },
    { sku: "bad sku" },
    { price: null },
    { cost: -1 },
    { point: 0 },
    { onHand: 1.2 },
    { category: "Unknown" },
  ])
    assert.equal(addProduct(catalog, { ...draft, ...bad }).ok, false);
  const result = addProduct(catalog, draft);
  assert.equal(result.ok, true);
  const products = stockRows(result.value.book);
  assert.equal(products[0].status, "Out of stock");
  assert.equal(result.value.facts["LC-20"].price, 3500);
  assert.deepEqual(
    inventorySummary(products, true, "Last 30 days").stats.map((item) => item.value),
    [1249, 482000, 38, 10],
  );
});

test("Shop restocks, draft protections and archive operate on the same working set", () => {
  const { book } = initialCatalog(true);
  const lot = book.lots[1];
  const adjusted = changeStock(
    book,
    [lot.id],
    { kind: "add", units: 20, reason: "Delivery correction" },
    reportDay,
  );
  assert.equal(adjusted.ok, true);
  assert.equal(stockRows(adjusted.value)[1].status, "In stock");
  const order = draftOrders(book, [{ lotId: lot.id, units: 20 }]);
  assert.equal(order.ok, true);
  assert.equal(archiveProduct(order.value, lot.id).ok, false);
  const removed = archiveProduct(book, lot.id);
  assert.equal(removed.ok, true);
  assert.equal(inventorySummary(stockRows(removed.value), true, "Last 30 days").count, 1247);
});
test("Shop items and categories keep their catalog photographs after sort and filter", () => {
  const { book } = initialCatalog(true);
  const sorted = stockRows(book).sort((a, b) => a.costCents - b.costCents);
  assert.equal(shopPhotos.size, 10);
  assert.equal(new Set(sorted.map((row) => shopPhotos.get(row.sku))).size, 10);
  for (const row of sorted) {
    assert.ok(shopPhotos.has(row.sku), row.sku);
    assert.ok(categoryPhotos.has(row.category), row.category);
  }
  assert.equal(categoryPhotos.get("Apparel"), 0);
  assert.equal(shopPhotos.get("AP-1156"), 3);
  assert.equal(shopPhotos.get("FT-2172"), 9);
  assert.equal(shopPhotos.has("LOCAL-NEW"), false);
});
