import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ordersFor,
  retailWindow,
  revenuePace,
  orderShare,
} from "../src/blocks/application/dash-retail-model.ts";

test("Order exceptions intersect dates and search without recalculating monthly revenue", () => {
  const report = revenuePace(false);
  const today = { from: retailWindow.to, to: retailWindow.to };
  assert.equal(ordersFor(retailWindow, "", false).length, 6);
  assert.deepEqual(
    ordersFor(retailWindow, "", true).map((row) => row.status),
    ["Pending", "Review", "Refunded"],
  );
  assert.equal(ordersFor(today, "", false).length, 2);
  assert.equal(ordersFor(today, "  partner ", true)[0].id, "BLO-8712");
  assert.equal(ordersFor(today, "Ridge", true).length, 0);
  assert.equal(ordersFor(retailWindow, "FLD-17", false)[0].customer, "Nika Shah");
  assert.deepEqual(revenuePace(false), report);
});
test("The quarter includes partial August once, and order channels add up to 100 percent", () => {
  const month = revenuePace(false),
    quarter = revenuePace(true);
  assert.equal(quarter.points.at(-1).revenue, month.booked);
  assert.equal(month.booked, 28020 + 32500 + 30090 + 39240);
  assert.equal(month.booked - month.plan, month.gap);
  for (const point of [...month.points, ...quarter.points])
    assert.equal(point.online + point.store, point.revenue);
  for (const day of orderShare)
    assert.ok(Math.abs(day.direct + day.partner + day.market - 100) < 1e-8);
});
