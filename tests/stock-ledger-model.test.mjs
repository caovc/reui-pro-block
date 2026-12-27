import { strict as assert } from "node:assert";
import { test } from "node:test";
import { inventoryFixture } from "./stock-model-fixture.mjs";
import { available, changeStock, stockLevel } from "../src/blocks/data/stock-model.ts";

const today = "2026-03-21";

test("Ledger adjustments validate every row before changing the book", () => {
  const book = inventoryFixture();
  const snapshot = structuredClone(book);
  const subtract = { kind: "remove", units: 3, reason: "Count correction" };
  const insufficient = changeStock(book, ["a", "b"], subtract, today);
  assert.equal(insufficient.ok, false);
  assert.match(insufficient.error, /SKU-B has only 2/);
  for (const ids of [[], ["a", "a"], ["missing"]]) {
    assert.equal(changeStock(book, ids, subtract, today).ok, false);
  }
  for (const units of [0, -1, 0.5, NaN, 1_000_001]) {
    assert.equal(changeStock(book, ["a"], { ...subtract, units }, today).ok, false);
  }
  assert.equal(changeStock(book, ["a"], { ...subtract, reason: "  " }, today).ok, false);
  const result = changeStock(book, ["a", "b"], { ...subtract, units: 2 }, today);
  assert.equal(result.ok, true);
  assert.deepEqual(result.value.lots.map(available), [3, 0, 0, 15]);
  assert.deepEqual(result.value.lots.map(stockLevel), [
    "Low stock",
    "Out of stock",
    "Out of stock",
    "In stock",
  ]);
  assert.deepEqual(
    result.value.movements.map((m) => [m.lotId, m.units, m.balance, m.day]),
    [
      ["a", -2, 13, today],
      ["b", -2, 10, today],
    ],
  );
  assert.deepEqual(book, snapshot);
});

test("Ledger transfers merge existing destination bins and keep both sides of each movement", () => {
  const book = inventoryFixture();
  const move = { kind: "transfer", units: 2, destination: "South" };
  assert.equal(changeStock(book, ["a", "d"], move, today).ok, false);
  assert.equal(changeStock(book, ["a"], { ...move, destination: "Missing" }, today).ok, false);
  const result = changeStock(book, ["a", "b"], move, today);
  assert.equal(result.ok, true);
  const { lots, movements } = result.value;
  assert.equal(lots.length, 5);
  assert.deepEqual(lots.map(available), [3, 0, 0, 17, 2]);
  assert.equal(lots[3].bin, "C-3");
  assert.equal(lots[4].bin, "Receiving");
  assert.equal(lots[4].allocated, 0);
  assert.equal(
    movements.reduce((sum, item) => sum + item.units, 0),
    0,
  );
  assert.deepEqual(
    movements.map((item) => item.units),
    [-2, 2, -2, 2],
  );
  const second = changeStock(result.value, ["a"], move, today);
  assert.equal(second.value.lots.length, 5);
  assert.equal(available(second.value.lots[4]), 4);
  assert.deepEqual(book, inventoryFixture());
});
