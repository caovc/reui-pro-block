import assert from "node:assert/strict";
import { test } from "node:test";
import { orders, decisions } from "../src/blocks/application/dash-fulfillment-data.ts";
import {
  createException,
  orderMatches,
  orderExport,
  reportFor,
  statuses,
  updateOrders,
} from "../src/blocks/application/dash-fulfillment-model.ts";
import {
  defaultReport,
  rangePresets,
  rangeText,
  reportEnd,
  reportStart,
} from "../src/blocks/application/dash-shared-range-model.ts";

test("Fulfillment reports aggregate calendar days and compare equal-length prior periods", () => {
  assert.equal(rangeText(defaultReport), "May 12, 2026 - Jun 10, 2026");
  const { current, previous, previousEnd } = reportFor(defaultReport);
  assert.deepEqual(current, { orders: 18797, service: 94.6, automatic: 70.2, blocked: 34 });
  assert.deepEqual(previous, { orders: 18066, service: 93.8, automatic: 65.6, blocked: 39 });
  assert.equal(previousEnd.getDate(), 11);
  const presets = rangePresets(reportEnd);
  assert.equal(presets.length, 8);
  for (const [, range] of presets) {
    const report = reportFor(range);
    assert.ok(report.current.orders > 0);
    assert.ok(report.current.service <= 100);
    assert.ok(report.previousEnd < range.from);
  }
  const today = reportFor(presets[0][1]);
  assert.deepEqual(today.previous, reportFor(presets[1][1]).current);
  assert.equal(today.current.orders, 639);
  assert.equal(reportFor(presets[2][1]).current.orders, 4437);
  assert.throws(() => reportFor({ ...defaultReport, to: new Date(2026, 5, 11) }), RangeError);
  assert.throws(() => reportFor({ from: reportEnd, to: reportStart }), RangeError);
  assert.throws(() => reportFor({ ...defaultReport, from: new Date(2024, 11, 31) }), RangeError);
  assert.equal(
    decisions.Week.reduce((sum, value) => sum + value, 0),
    18400,
  );
});

test("Dashboard presets follow the active reporting day, including previous leap year", () => {
  const byName = Object.fromEntries(rangePresets(new Date(2025, 7, 4)));
  assert.equal(rangeText(byName["Month to date"]), "Aug 1, 2025 - Aug 4, 2025");
  assert.equal(rangeText(byName["Last year"]), "Jan 1, 2024 - Dec 31, 2024");
  assert.equal(rangeText(byName["Last 7 days"]), "Jul 29, 2025 - Aug 4, 2025");
});

test("Order facets, multiple search words and local bulk changes keep distinct records", () => {
  assert.deepEqual(
    statuses.map((state) => orders.filter((order) => order.state === state).length),
    [4, 2, 2, 2],
  );
  assert.deepEqual(
    orders.filter((item) => orderMatches(item, "  Seattle  PACKING ")).map((item) => item.name),
    ["NSC-84763"],
  );
  const changed = updateOrders(orders, [84763, 84721], "Notify");
  assert.equal(changed.filter((item) => item.notice).length, 2);
  assert.equal(orders[0].notice, undefined);
  const next = updateOrders(changed, [84763], "Escalate");
  assert.equal(next[0].state, "Blocked");
  assert.equal(next[0].automation, "Manual");
  assert.equal(next[1], changed[1]);
  const [row] = orderExport(next);
  assert.equal(row["Notice drafted"], "Yes");
  assert.equal(row.Escalated, "Yes");
});

test("New exceptions require a lane, customer and positive value with at most two decimals", () => {
  for (const invalid of ["", "-2", "0", "1e4", "1.234", "999999999", "$27"]) {
    assert.equal(createException(orders, "Ada", "Seattle", invalid, "Delayed"), null);
  }
  assert.equal(createException(orders, " ", "Seattle", "2", "At Risk"), null);
  assert.equal(createException(orders, "Ada", "\n ", "2", "At Risk"), null);
  const first = createException(orders, "Ada", "Seattle", "123.45", "Delayed");
  const second = createException([first, ...orders], "Ada", "Boise", "3", "Blocked");
  assert.equal(first.name, "NSC-84901");
  assert.equal(first.value, 123.45);
  assert.equal(second.id, first.id + 1);
});
