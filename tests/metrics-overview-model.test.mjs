import assert from "node:assert/strict";
import test from "node:test";
import {
  displayMetric,
  matchesRule,
  orderMetrics,
} from "../src/blocks/application/metrics-overview-model.ts";

test("formatting keeps the precision and unit of both periods", () => {
  assert.equal(displayMetric(2_000_000, "millions"), "2.0M");
  assert.equal(displayMetric(98_100_000, "dollars"), "$98.1M");
  assert.equal(displayMetric(2.3, "percent"), "2.3%");
  assert.equal(displayMetric(122380), "122,380");
});

test("thresholds include boundaries and disabled or invalid alerts never fire", () => {
  const minimum = { direction: "At least", threshold: 2.3 };
  const maximum = { direction: "At most", threshold: 2.3 };
  assert.equal(matchesRule(2.3, minimum), true);
  assert.equal(matchesRule(2.3, maximum), true);
  assert.equal(matchesRule(2.31, maximum), false);
  assert.equal(matchesRule(2.29, minimum), false);
  assert.equal(matchesRule(2.29), false);
  assert.equal(matchesRule(NaN, maximum), false);
  assert.equal(matchesRule(1, { ...maximum, threshold: Infinity }), false);
});

test("pinned cards keep stable IDs and undo restores preference order without mutating source", () => {
  const items = ["Orders", "Customers", "Refunds", "Churn"].map((name) => ({ name }));
  const settings = {
    Customers: { name: "Customers", pinned: true },
    Refunds: { name: "Returns", removed: true, pinned: true },
  };
  const names = (rows) => rows.map((item) => item.name);
  const { visible, hidden } = orderMetrics(items, settings);
  assert.deepEqual(names(visible), ["Customers", "Orders", "Churn"]);
  assert.deepEqual(names(hidden), ["Refunds"]);
  const restored = orderMetrics(items, {
    ...settings,
    Refunds: { ...settings.Refunds, removed: false },
  });
  assert.deepEqual(names(restored.visible), ["Customers", "Refunds", "Orders", "Churn"]);
  assert.equal(settings.Refunds.removed, true);
  assert.deepEqual(names(orderMetrics(items, {}).visible), [
    "Orders",
    "Customers",
    "Refunds",
    "Churn",
  ]);
});
