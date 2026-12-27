import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  archiveProduct,
  changeStock,
  draftOrders,
  revisePoint,
} from "../src/blocks/data/stock-model.ts";
import { initialStock, ledgerDate } from "../src/blocks/data/stock-seed.ts";
import {
  displayedRows,
  fillRate,
  stockCsv,
  stockMetrics,
  stockRows,
} from "../src/blocks/data/stock-metrics.ts";

test("Health totals reconcile with the products, inclusive local dates and selected filters", () => {
  const rows = stockRows(initialStock("health"));
  assert.deepEqual(stockMetrics(rows), { count: 25, value: 16_410_000, parts: [14, 8, 3] });
  assert.equal(rows[0].delta, 11);
  const dates = displayedRows(rows, { from: "2025-07-29", to: "2025-07-31" });
  assert.deepEqual(
    dates.map((row) => row.sku),
    ["PC-5678", "SP-8901", "CR-1234"],
  );
  const selected = displayedRows(dates, {
    category: "Sports",
    supplier: "Prism",
    search: " SP-89 ",
  });
  assert.deepEqual(stockMetrics(selected), { count: 1, value: 1_209_000, parts: [1, 0, 0] });
  assert.equal(displayedRows(dates, { from: "2025-08-01" }).length, 0);
  assert.deepEqual(stockMetrics([]), { count: 0, value: 0, parts: [0, 0, 0] });
  const csv = stockCsv(selected, "health");
  assert.equal(csv.split("\r\n").length, 2);
  assert.match(csv, /"78","20","6","14","155.00"/);
  assert.doesNotMatch(csv, /PC-5678/);
});

test("Ledger counts distinct products after a transfer and preserves cost, stock and service levels", () => {
  const book = initialStock("ledger");
  const before = stockRows(book);
  assert.deepEqual(stockMetrics(before), { count: 12, value: 23_628_200, parts: [6, 3, 3] });
  const result = changeStock(
    book,
    [before[0].id],
    { kind: "transfer", units: 50, destination: "East DC" },
    ledgerDate,
  );
  const after = stockRows(result.value);
  assert.equal(after.length, 13);
  assert.deepEqual(stockMetrics(after), stockMetrics(before));
  assert.equal(fillRate(after), fillRate(before));
  const matches = displayedRows(after, { location: "East DC", search: "sku-00482" });
  assert.equal(matches.length, 1);
  assert.equal(matches[0].available, 50);
  assert.equal(displayedRows(after, { status: "Backordered" })[0].available, 0);
  assert.equal(displayedRows(after, { search: "A-12-04" }).length, 1);
});

test("Reorder risk and urgency change after a draft without crediting physical receipts", () => {
  const book = initialStock("reorder");
  const rows = stockRows(book);
  assert.deepEqual(stockMetrics(rows, true), { count: 12, value: 6_606_400, parts: [8, 2, 2] });
  assert.deepEqual(
    rows.map((row) => row.deficit),
    [120, 80, 78, 76, 72, 70, 64, 49, 44, 38, 28, 15],
  );
  const first = rows[0];
  const result = draftOrders(book, [{ lotId: first.id, units: first.suggested }]);
  const updated = stockRows(result.value);
  assert.deepEqual(stockMetrics(updated, true), { count: 12, value: 5_058_400, parts: [8, 1, 3] });
  assert.equal(updated[0].available, 0);
  assert.equal(updated[0].suggested, 0);
  const ordered = displayedRows(updated, { urgency: "On order" });
  assert.equal(ordered.length, 3);
  assert.match(stockCsv(ordered, "reorder"), /"On order","240"/);
});

test("Archived products leave the totals and active drafts keep their product identity", () => {
  const book = initialStock("health");
  const item = book.lots[0];
  const draft = draftOrders(book, [{ lotId: item.id, units: 3 }]);
  assert.equal(archiveProduct(draft.value, item.id).ok, false);
  assert.equal(archiveProduct(book, "missing").ok, false);
  const archived = archiveProduct(book, item.id);
  assert.equal(archived.ok, true);
  assert.equal(archived.value.lots.length, 24);
  assert.deepEqual(stockMetrics(stockRows(archived.value)), {
    count: 24,
    value: 15_710_000,
    parts: [13, 8, 3],
  });
  assert.equal(book.lots.length, 25);
});

test("Editing a reorder point recalculates deficits without changing physical stock", () => {
  const book = initialStock("reorder");
  const item = book.lots[2];
  assert.equal(revisePoint(book, item.id, 0).ok, false);
  assert.equal(revisePoint(book, item.id, 100_001).ok, false);
  assert.equal(revisePoint(book, item.id, 3.5).ok, false);
  const updated = revisePoint(book, item.id, 25);
  const rows = stockRows(updated.value);
  assert.equal(rows[2].available, 32);
  assert.equal(rows[2].deficit, 0);
  assert.equal(rows.filter((row) => row.deficit > 0).length, 11);
  assert.equal(item.point, 110);
});
test("Every health SKU identifies a single item before and after a sibling is archived", () => {
  const book = initialStock("health");
  const rows = stockRows(book);
  for (const row of rows) {
    assert.match(row.sku, /^[A-Z]{2}-[0-9]{4}$/);
    assert.deepEqual(
      displayedRows(rows, { search: " " + row.sku.toLowerCase() + " " }).map((item) => item.id),
      [row.id],
    );
  }
  assert.equal(displayedRows(rows, { search: "AE-45" }).length, 5);
  const result = archiveProduct(book, "AE-4567");
  assert.equal(result.ok, true);
  const remaining = stockRows(result.value);
  assert.equal(displayedRows(remaining, { search: "AE-4567" }).length, 0);
  assert.equal(displayedRows(remaining, { search: "Adventure Explorer" }).length, 4);
});
