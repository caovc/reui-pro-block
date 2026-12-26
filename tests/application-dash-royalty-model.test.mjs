import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays } from "date-fns";
import {
  currency,
  filterRoyalties,
  lanes,
  movements,
  royaltyPace,
  royaltySummary,
  royaltyToday,
  royaltyWindow,
} from "../src/blocks/application/dash-royalty-model.ts";

test("Live balance comes from sweep lanes while the buffer holds open principal and its fees", () => {
  const summary = royaltySummary();
  assert.equal(lanes.length, 3);
  assert.equal(currency(summary.live), "$507,530");
  assert.equal(summary.buffer, 28740 + 61200 + 19460);
  assert.equal(summary.burden, summary.buffer + 670 + 2060 + 420);
  assert.equal(summary.percent, 50);
  assert.equal(summary.settling, 48120 - 1590);
  assert.ok(movements.every((m) => m.amount > 10000 && m.fee < m.amount));
});

test("Range and channel intersect for the ledger and never recalculate claimable balances", () => {
  const today = { from: royaltyToday, to: royaltyToday };
  const balances = royaltySummary();
  assert.equal(filterRoyalties(royaltyWindow).length, 16);
  assert.equal(filterRoyalties(royaltyWindow, "", "Streaming").length, 4);
  assert.equal(filterRoyalties(royaltyWindow, "  common FIELD ", "Streaming").length, 2);
  assert.deepEqual(
    filterRoyalties(today).map((m) => m.id),
    ["ROY-5128", "ROY-5127"],
  );
  assert.equal(filterRoyalties(today, "Roy-5127", "Streaming").length, 1);
  assert.equal(filterRoyalties(today, "", "Licensing").length, 0);
  assert.deepEqual(royaltySummary(), balances);
});

test("Daily payout pace includes both boundaries and today's hours stop at the demo clock", () => {
  const report = royaltyPace(royaltyWindow);
  assert.equal(report.length, 30);
  assert.equal(report[0].name, "May 27");
  assert.equal(report.at(-1).name, "Jun 25");
  assert.ok(report.every((point) => point.receipts > point.buffer && point.buffer > 0));
  const today = royaltyPace({ from: royaltyToday, to: royaltyToday });
  assert.equal(today.length, 12);
  assert.equal(today.at(-1).name, "11AM");
  const yesterday = addDays(royaltyToday, -1);
  assert.equal(royaltyPace({ from: yesterday, to: yesterday }).length, 24);
});
