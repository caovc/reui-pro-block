import { strict as assert } from "node:assert";
import { test } from "node:test";
import { inventoryFixture } from "./stock-model-fixture.mjs";
import { draftCost, draftOrders, reorderLine } from "../src/blocks/data/stock-model.ts";

test("Reorder quantities subtract reservations, round up to full packs and credit pending lines", () => {
  const book = inventoryFixture();
  const first = book.lots[0];
  assert.deepEqual(reorderLine(first, []), {
    deficit: 3,
    suggested: 15,
    pending: 0,
    riskCents: 4050,
    urgency: "Low stock",
    cover: 5,
  });
  const result = draftOrders(book, [{ lotId: first.id, units: 2 }]);
  assert.equal(result.ok, true);
  assert.deepEqual(reorderLine(first, result.value.drafts), {
    deficit: 3,
    suggested: 10,
    pending: 2,
    riskCents: 1350,
    urgency: "On order",
    cover: 5,
  });
  const rest = draftOrders(result.value, [{ lotId: first.id, units: 10 }]);
  assert.deepEqual(reorderLine(first, rest.value.drafts), {
    deficit: 3,
    suggested: 0,
    pending: 12,
    riskCents: 0,
    urgency: "On order",
    cover: 5,
  });
  assert.equal(reorderLine(book.lots[3], []).suggested, 0);
  assert.deepEqual(rest.value.lots, book.lots);
});

test("Local purchase drafts group once per supplier and destination without changing units", () => {
  const book = inventoryFixture();
  const lines = book.lots.map(({ id }, index) => ({ lotId: id, units: 5 + index }));
  const created = draftOrders(book, lines);
  assert.equal(created.ok, true);
  assert.deepEqual(
    created.value.drafts.map((order) => [
      order.reference,
      order.supplier,
      order.location,
      draftCost(order),
    ]),
    [
      ["PO-8401", "Coast", "North", 14850],
      ["PO-8402", "Vale", "North", 9450],
      ["PO-8403", "Coast", "South", 10800],
    ],
  );
  for (const invalid of [[], [lines[0], lines[0]], [...lines, { lotId: "missing", units: 2 }]]) {
    assert.equal(draftOrders(book, invalid).ok, false);
  }
  for (const units of [0, 0.1, -25, NaN, 1_000_000]) {
    assert.equal(draftOrders(book, [{ lotId: "b", units }]).ok, false);
  }
  assert.deepEqual(book, inventoryFixture());
});
