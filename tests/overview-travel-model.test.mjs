import assert from "node:assert/strict";
import { test } from "node:test";
import { initialOrders } from "../src/blocks/data/overview-travel-data.ts";
import {
  blankOrder,
  bookingIssue,
  bookingTotal,
  filterOrders,
  newOrder,
  orderDetails,
  travelItems,
  travelTotals,
  trips,
  updateOrder,
} from "../src/blocks/data/overview-travel-model.ts";
const rows = initialOrders.map(orderDetails);

test("Travel dashboard aggregates the active ledger and event-level item readiness", () => {
  assert.equal(rows.length, 24);
  assert.deepEqual(travelTotals(rows), {
    orders: 22,
    travelers: 59,
    revenue: 110990,
    risk: 4,
    items: 71,
    issued: 38,
    readiness: 54,
  });
  assert.deepEqual(
    rows.slice(0, 10).map((row) => row.total),
    [9230, 5020, 11500, 2220, 3310, 780, 4990, 4500, 6980, 1540],
  );
  const events = trips.map((_, trip) => travelTotals(rows.filter((row) => row.trip === trip)));
  assert.deepEqual(
    events.map((event) => event.readiness),
    [65, 90, 44, 31, 42],
  );
  assert.deepEqual(events[0], {
    orders: 6,
    travelers: 19,
    risk: 3,
    items: 20,
    issued: 13,
    readiness: 65,
    revenue: 51640,
  });
  assert.equal(travelTotals([]).readiness, 0);
});
test("Deposits guard item changes. Cancelling a completed order and double payments are blocked", () => {
  const pending = initialOrders[0];
  assert.equal(updateOrder(pending, "fulfill"), pending);
  assert.equal(updateOrder(pending, { item: 0 }), pending);
  const confirmed = updateOrder(pending, "deposit");
  assert.equal(orderDetails(confirmed).status, "Confirmed");
  assert.equal(orderDetails(confirmed).due, 6461);
  assert.equal(updateOrder(confirmed, "deposit"), confirmed);
  const issued = updateOrder(confirmed, { item: 3 });
  assert.deepEqual(issued.issued, [3]);
  assert.deepEqual(updateOrder(issued, { item: 3 }).issued, []);
  const done = updateOrder(issued, "fulfill");
  assert.equal(orderDetails(done).status, "Fulfilled");
  assert.equal(orderDetails(done).atRisk, false);
  assert.equal(updateOrder(done, "cancel"), done);
  assert.equal(updateOrder(done, { item: 4 }), done);
  const cancelled = updateOrder(pending, "cancel");
  assert.equal(orderDetails(cancelled).status, "Cancelled");
  assert.equal(updateOrder(cancelled, "deposit"), cancelled);
  assert.equal(orderDetails(cancelled).due, 0);
  assert.equal(travelTotals([orderDetails(cancelled), ...rows.slice(1)]).revenue, 101760);
  assert.equal(initialOrders[0].payment, "unpaid");
});
test("Package pricing scales by person, room and one transfer per booking", () => {
  assert.deepEqual(
    trips.map((_, trip) => bookingTotal({ ...blankOrder, trip, travelers: 1, tier: 0 })),
    [1950, 1120, 1620, 2520, 780],
  );
  const premium = { ...blankOrder, trip: 0 };
  assert.equal(bookingTotal(premium), 3310);
  assert.equal(bookingTotal({ ...premium, tier: 0 }), 2370);
  assert.equal(bookingTotal({ ...premium, rooms: 2 }), 4600);
  assert.deepEqual(
    travelItems({ ...premium, tier: 2 }).map((row) => row.units * row.price),
    [4800, 1290, 240, 2900],
  );
  assert.equal(bookingTotal({ ...premium, tier: 2, rooms: 3, travelers: 6 }), 27210);
});
test("Only complete and normalized single-lead bookings enter the local ledger", () => {
  assert.match(bookingIssue(blankOrder, 1), /event/);
  const draft = { ...blankOrder, trip: 1, name: " R. Bell ", email: " T@Bricklane.example " };
  for (const patch of [
    { rooms: 0 },
    { travelers: 5 },
    { travelers: 1.5 },
    { travelers: 1, rooms: 2 },
    { tier: 3 },
    { email: "bad" },
    { email: "a@a.io, b@b.io" },
    { name: " " },
  ])
    assert.equal(newOrder(initialOrders, { ...draft, ...patch }), null);
  const order = newOrder(initialOrders, draft);
  assert.equal(order.id, "ORD-4129");
  assert.equal(order.email, "t@bricklane.example");
  assert.equal(order.name, "R. Bell");
  assert.equal(orderDetails(order).status, "Pending");
  assert.equal(newOrder([order, ...initialOrders], draft).id, "ORD-4130");
});
test("Order search intersects city, status and trip filters without hiding cancellations by default", () => {
  assert.deepEqual(
    filterOrders(rows, " austin ", "Pending", -1).map((row) => row.id),
    ["ORD-4128"],
  );
  assert.equal(filterOrders(rows, "", "At risk only", 0).length, 3);
  assert.equal(filterOrders(rows, "ORD-4122", "All statuses", -1)[0].status, "Cancelled");
  assert.equal(filterOrders(rows, "", "Cancelled", -1).length, 2);
  assert.equal(filterOrders(rows, "Leo", "All statuses", 1).length, 0);
});
