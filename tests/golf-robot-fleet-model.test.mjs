import assert from "node:assert/strict";
import test from "node:test";
import {
  acceptGolfRequest,
  advanceGolfRequest,
  checkGolfRequestId,
  createGolfBook,
  dispatchGolfRanger,
  golfAssistantReply,
  golfMembers,
  golfOpenRequests,
  golfTime,
  readGolfDashboard,
  releaseGolfRobot,
  sendGolfRobotToBarn,
  setGolfHoleCondition,
} from "../src/templates/workflow/golf-robot-fleet-model.ts";

test("Golf has an independent coherent 54-robot, 18-hole, 60-member original club", () => {
  const book = createGolfBook();
  assert.equal(new Set(golfMembers).size, 60);
  assert.equal(book.holes.length, 18);
  assert.equal(book.robots.length, 54);
  assert.equal(new Set(book.robots.map((robot) => robot.kind)).size, 15);
  assert.deepEqual(
    ["Service", "Caddies", "Grounds"].map(
      (group) => book.robots.filter((robot) => robot.group === group).length,
    ),
    [17, 22, 15],
  );
  const active = book.requests.filter((request) => request.status === "On the way");
  assert.equal(new Set(active.map((request) => request.robotId)).size, active.length);
  assert.ok(
    active.every((request) =>
      book.robots.some((robot) => robot.id === request.robotId && robot.status === "Working"),
    ),
  );
  const occupied = book.robots.filter((robot) => robot.bay !== null);
  assert.equal(new Set(occupied.map((robot) => robot.bay)).size, occupied.length);
  assert.equal(golfOpenRequests(book).length, 13);
});

test("Golf tee sheet has exactly 69 eight-minute slots and 60 real bookings", () => {
  const book = createGolfBook();
  assert.equal(book.teeTimes.length, 69);
  assert.equal(golfTime(book.teeTimes[0].minute), "7:04 AM");
  assert.equal(golfTime(book.teeTimes.at(-1).minute), "4:08 PM");
  for (let index = 1; index < book.teeTimes.length; index++)
    assert.equal(book.teeTimes[index].minute - book.teeTimes[index - 1].minute, 8);
  const booked = book.teeTimes.filter((time) => time.status !== "Available");
  assert.equal(booked.length, 60);
  assert.equal(new Set(booked.map((time) => time.member)).size, 60);
  assert.ok(booked.every((time) => time.players > 0 && golfMembers.includes(time.member)));
  assert.ok(
    book.teeTimes
      .filter((time) => time.status === "Available")
      .every((time) => time.players === 0 && !time.member),
  );
});

test("Golf metrics read requests, shop transactions and club records without mutating them", () => {
  const book = createGolfBook();
  const original = structuredClone(book);
  const stats = readGolfDashboard(book);
  assert.equal(stats.bookedTees, 60);
  assert.equal(stats.shopSales, 65);
  assert.equal(stats.shopLastHour, 7);
  assert.equal(stats.averageDeliveryMinutes, 8.5);
  assert.equal(stats.openRequests, 13);
  assert.equal(stats.newRequests, 3);
  assert.equal(stats.lateRequests, 3);
  assert.equal(stats.slowHoles, 3);
  assert.equal(stats.working + stats.ready + stats.charging + stats.down, 54);
  assert.equal(
    stats.golfers,
    book.teeTimes.reduce((sum, row) => sum + row.players, 0),
  );
  assert.equal(
    stats.orderCents,
    book.requests
      .filter((request) => request.status !== "Cancelled")
      .reduce((sum, row) => sum + row.amountCents, 0),
  );
  assert.deepEqual(book, original);
});

test("Golf shop counts and hourly metrics exclude refunded receipts while keeping their history", () => {
  const book = createGolfBook();
  const sale = book.shopSales.at(-1);
  const refunded = {
    ...book,
    shopSales: book.shopSales.map((row) => (row.id === sale.id ? { ...row, amountCents: 0 } : row)),
  };
  assert.equal(refunded.shopSales.length, 65);
  assert.equal(readGolfDashboard(refunded).shopSales, 64);
  assert.equal(readGolfDashboard(refunded).shopLastHour, 6);
  assert.equal(readGolfDashboard(book).shopSales, 65);
});

test("Golf alcohol handover requires ID and charges the same order exactly once", () => {
  const book = createGolfBook();
  const original = structuredClone(book);
  const id = book.requests[0].id;
  const accepted = acceptGolfRequest(book, id);
  assert.equal(accepted.requests[0].status, "Preparing");
  assert.strictEqual(acceptGolfRequest(accepted, id), accepted);
  const dispatched = advanceGolfRequest(accepted, id);
  assert.equal(dispatched.requests[0].status, "On the way");
  const robotId = dispatched.requests[0].robotId;
  assert.equal(dispatched.robots.find((robot) => robot.id === robotId).status, "Working");
  assert.throws(() => sendGolfRobotToBarn(dispatched, robotId), /Complete.*delivery/);
  const beforeHandover = structuredClone(dispatched);
  assert.throws(() => advanceGolfRequest(dispatched, id), /Verify.*ID/);
  assert.deepEqual(dispatched, beforeHandover);
  const verified = checkGolfRequestId(dispatched, id);
  const delivered = advanceGolfRequest(verified, id);
  assert.equal(delivered.requests[0].status, "Delivered");
  assert.equal(delivered.requests[0].handedOver, true);
  assert.equal(delivered.robots.find((robot) => robot.id === robotId).status, "Ready");
  assert.equal(golfOpenRequests(delivered).length, 12);
  assert.strictEqual(advanceGolfRequest(delivered, id), delivered);
  assert.equal(delivered.club.accountEntries.filter((entry) => entry.id === id).length, 1);
  assert.deepEqual(book, original);
});

test("Golf barn always assigns the first free bay and releases that exact bay", () => {
  const book = createGolfBook();
  const robot = book.robots.find((row) => row.status === "Ready");
  const occupied = new Set(book.robots.map((row) => row.bay));
  const firstFree = Array.from({ length: 18 }, (_, index) => index + 1).find(
    (bay) => !occupied.has(bay),
  );
  const sent = sendGolfRobotToBarn(book, robot.id);
  assert.equal(sent.robots.find((row) => row.id === robot.id).bay, firstFree);
  assert.equal(sent.robots.find((row) => row.id === robot.id).status, "Charging");
  assert.strictEqual(sendGolfRobotToBarn(sent, robot.id), sent);
  const released = releaseGolfRobot(sent, robot.id);
  assert.equal(released.robots.find((row) => row.id === robot.id).bay, null);
  assert.equal(released.robots.find((row) => row.id === robot.id).status, "Ready");
  assert.deepEqual(
    book.robots.find((row) => row.id === robot.id),
    robot,
  );
});

test("Golf course actions and assistant replies use the changed local club", () => {
  const book = createGolfBook();
  const alertCount = readGolfDashboard(book).alerts;
  const assigned = dispatchGolfRanger(book, 14);
  assert.equal(assigned.holes[13].ranger, true);
  assert.equal(assigned.holes[13].pace, 14);
  assert.equal(readGolfDashboard(assigned).alerts, alertCount - 1);
  assert.match(golfAssistantReply(assigned, "Why is the back nine slow?"), /ranger assigned/);
  const closed = setGolfHoleCondition(assigned, 14, "Closed");
  assert.equal(closed.holes[13].condition, "Closed");
  assert.equal(book.holes[13].condition, "Ground under repair");
  assert.match(golfAssistantReply(closed, "How are the robots?"), /robots are working/);
});
