import assert from "node:assert/strict";
import test from "node:test";
import {
  balanceChange,
  parseTopup,
  walletSummary,
} from "../src/blocks/application/metrics-wallet-model.ts";

test("demo topups accept positive USD cents and reject extra decimal digits or unsafe values", () => {
  assert.equal(parseTopup("0.01"), 1);
  assert.equal(parseTopup(" 12.3 "), 1230);
  assert.equal(parseTopup("10000.00"), 1_000_000);
  for (const text of [
    "",
    "0",
    "-0.01",
    "10000.01",
    "1.001",
    "1e2",
    "Infinity",
    "90071992547409920",
  ])
    assert.equal(parseTopup(text), null);
});

test("USD funds change the balance and exact allocation while labels still total one hundred", () => {
  const opening = walletSummary();
  assert.equal(opening.total, 1_097_695);
  assert.deepEqual(
    opening.parts.map((part) => part.percent),
    [30, 20, 15, 20, 15],
  );
  assert.equal(opening.change, 5.7);
  assert.equal(balanceChange(95, 100), -5);
  assert.equal(balanceChange(0, 0), null);
  for (const amount of [1, 5, 99, 234, 55_001, 250_025, 999_999, 1_000_000, 3_000_000]) {
    const next = walletSummary(amount);
    assert.equal(next.total, opening.total + amount);
    assert.equal(next.parts[0].cents, opening.parts[0].cents + amount);
    assert.deepEqual(
      next.parts.slice(1).map((part) => part.cents),
      opening.parts.slice(1).map((part) => part.cents),
    );
    assert.equal(
      next.parts.reduce((sum, part) => sum + part.percent, 0),
      100,
    );
    for (const part of next.parts)
      assert.ok(Math.abs(part.percent - (100 * part.cents) / next.total) < 1);
  }
  assert.deepEqual(walletSummary(), opening);
});
