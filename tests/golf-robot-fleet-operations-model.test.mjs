import assert from "node:assert/strict";
import test from "node:test";
import {
  createGolfBook,
  advanceGolfRequest,
  acceptGolfRequest,
  golfDocks,
  golfRobotDock,
  sendGolfRobotToBarn,
  releaseGolfRobot,
  normalizeGolfDocks,
} from "../src/templates/workflow/golf-robot-fleet-model.ts";
import { readGolfAdmin } from "../src/templates/workflow/golf-robot-fleet-admin-model.ts";
import {
  createGolfOperations,
  readGolfOperations,
  golfRequestStats,
  golfRequestDay,
  saveGolfMenuItem,
  cancelGolfRequest,
  reassignGolfRequest,
  saveGolfClosure,
  endGolfClosure,
  saveGolfPin,
  saveGolfGroundJob,
  changeGolfGroundJob,
  changeGolfWorkOrder,
} from "../src/templates/workflow/golf-robot-fleet-operations-model.ts";

test("Golf operations history, menu and day plan derive totals from consistent original records", () => {
  const book = createGolfBook();
  const operations = createGolfOperations(book);
  assert.equal(operations.menu.length, 37);
  assert.deepEqual(
    ["Drinks", "Food", "Comfort", "Golf gear", "Bags"].map(
      (kind) => operations.menu.filter((item) => item.kind === kind).length,
    ),
    [14, 9, 5, 6, 3],
  );
  assert.equal(new Set(operations.history.map((r) => r.id)).size, operations.history.length);
  assert.ok(operations.history.every((r) => r.handedOver === (r.status === "Delivered")));
  assert.deepEqual(
    Array.from(
      { length: 7 },
      (_, day) => operations.history.filter((r) => golfRequestDay(r) === day).length,
    ),
    [156, 232, 106, 319, 352, 274, 207],
  );
  assert.equal(golfRequestStats(book).weekly, operations.history.length + book.requests.length);
  assert.equal(golfRequestStats(book).today.length, 172);
  assert.equal(operations.jobs.length, 14);
  assert.equal(operations.jobs.filter((j) => j.status === "Running").length, 3);
  assert.equal(operations.workOrders.length, 12);
  assert.ok(operations.jobs.every((j) => book.robots.some((r) => r.id === j.robotId)));
});
test("Menu CRUD validates cents and kitchen assignment before committing any change", () => {
  const book = createGolfBook();
  const item = createGolfOperations(book).menu[0];
  const before = structuredClone(book);
  assert.throws(() => saveGolfMenuItem(book, { ...item, name: "" }), /name/);
  assert.throws(() => saveGolfMenuItem(book, { ...item, priceCents: 12.5 }), /Price/);
  assert.throws(() => saveGolfMenuItem(book, { ...item, points: [] }), /service point/);
  const next = saveGolfMenuItem(book, {
    ...item,
    id: "new-menu",
    name: "Juniper cordial",
    alcohol: false,
    priceCents: 0,
  });
  assert.equal(next.operations.menu.length, 38);
  assert.equal(next.operations.menu.at(-1).priceCents, 0);
  assert.deepEqual(book, before);
});
test("Paused kitchens reject new requests atomically and preserve default service behavior", () => {
  const book = createGolfBook();
  const admin = readGolfAdmin(book);
  const request = book.requests.find((r) => r.status === "New");
  const paused = {
    ...book,
    admin: {
      ...admin,
      servicePoints: admin.servicePoints.map((p) =>
        p.name === request.source ? { ...p, accepting: false } : p,
      ),
    },
  };
  const original = structuredClone(paused);
  assert.throws(() => acceptGolfRequest(paused, request.id), /paused/);
  assert.deepEqual(paused, original);
  assert.equal(
    acceptGolfRequest(book, request.id).requests.find((r) => r.id === request.id).status,
    "Preparing",
  );
});
test("Request reservations prevent duplicate assignment and cancellation never posts charges", () => {
  let book = createGolfBook();
  const first = book.requests.find((r) => r.status === "New");
  const second = book.requests.filter((r) => r.status === "New")[1];
  const ready = book.robots.find(
    (r) => r.group === "Service" && r.status === "Ready" && r.bay === null,
  );
  book = reassignGolfRequest(book, first.id, ready.id);
  assert.throws(() => reassignGolfRequest(book, second.id, ready.id), /reserved/);
  const other = advanceGolfRequest(acceptGolfRequest(book, second.id), second.id);
  assert.notEqual(other.requests.find((r) => r.id === second.id).robotId, ready.id);
  const sent = advanceGolfRequest(acceptGolfRequest(other, first.id), first.id);
  assert.equal(sent.requests.find((r) => r.id === first.id).robotId, ready.id);
  const cancelled = cancelGolfRequest(sent, first.id);
  assert.equal(cancelled.requests.find((r) => r.id === first.id).status, "Cancelled");
  assert.equal(cancelled.robots.find((r) => r.id === ready.id).status, "Ready");
  assert.equal(cancelled.club?.accountEntries, undefined);
  assert.strictEqual(cancelGolfRequest(cancelled, first.id), cancelled);
  const done = book.requests.find((r) => r.status === "Delivered");
  assert.throws(() => cancelGolfRequest(book, done.id), /handed-over/);
});
test("All four physical docks reserve only their own first free unique bays", () => {
  const book = createGolfBook();
  assert.deepEqual(
    golfDocks.map((d) => d.capacity),
    [6, 12, 6, 2],
  );
  for (const r of book.robots.filter((r) => r.bay !== null)) {
    const dock = golfRobotDock(r);
    assert.ok(r.bay > dock.start && r.bay <= dock.start + dock.capacity);
  }
  const caddie = book.robots.find(
    (r) =>
      r.group === "Caddies" && r.bay === null && !book.requests.some((q) => q.robotId === r.id),
  );
  const dock = golfRobotDock(caddie);
  const occupied = new Set(book.robots.map((r) => r.bay));
  const first = Array.from({ length: dock.capacity }, (_, i) => dock.start + i + 1).find(
    (b) => !occupied.has(b),
  );
  const sent = sendGolfRobotToBarn(book, caddie.id);
  assert.equal(sent.robots.find((r) => r.id === caddie.id).bay, first);
  const fault = book.robots.find((r) => r.status === "Down");
  const repair = sendGolfRobotToBarn(book, fault.id);
  assert.equal(repair.robots.find((r) => r.id === fault.id).status, "Down");
  assert.throws(() => releaseGolfRobot(repair, fault.id), /fault/);
  const legacy = {
    ...book,
    robots: book.robots.map((r) => (r.bay === null ? r : { ...r, bay: 1 })),
  };
  const migrated = normalizeGolfDocks(legacy);
  const bays = migrated.robots.filter((r) => r.bay !== null).map((r) => r.bay);
  assert.equal(new Set(bays).size, bays.length);
  assert.equal(migrated.requests, legacy.requests);
});
test("Ending one restriction preserves another active restriction on the same hole", () => {
  let book = createGolfBook();
  const c = readGolfOperations(book).closures.find((c) => c.hole === 14);
  book = saveGolfClosure(book, {
    ...c,
    id: "second-closure",
    kind: "Closed",
    where: "whole green",
  });
  assert.equal(book.holes[13].condition, "Closed");
  book = endGolfClosure(book, "second-closure");
  assert.equal(book.holes[13].condition, "Ground under repair");
  book = endGolfClosure(book, c.id);
  assert.equal(book.holes[13].condition, "Open");
});
test("Pin changes retain all other holes and reject impossible cup depths", () => {
  const book = createGolfBook();
  const pin = readGolfOperations(book).pins[0];
  assert.throws(() => saveGolfPin(book, { ...pin, paces: 41 }), /40 paces/);
  const next = saveGolfPin(book, { ...pin, depth: "Front", paces: 8 });
  assert.equal(next.operations.pins[0].paces, 8);
  assert.deepEqual(next.operations.pins.slice(1), readGolfOperations(book).pins.slice(1));
});
test("Grounds scheduling rejects clashes, damaged robots and completing stopped work", () => {
  const book = createGolfBook();
  const operations = readGolfOperations(book);
  const job = operations.jobs.find((j) => j.status === "Running");
  assert.throws(() => saveGolfGroundJob(book, { ...job, id: "clash" }), /already has a job/);
  assert.throws(() => saveGolfGroundJob(book, { ...job, id: "late", start: 1250 }), /9 PM/);
  const stopped = operations.jobs.find((j) => j.status === "Stopped");
  assert.throws(() => changeGolfGroundJob(book, stopped.id, "Running"), /Repair/);
  assert.throws(() => changeGolfGroundJob(book, stopped.id, "Done"), /Repair/);
  const paused = changeGolfGroundJob(book, job.id, "Paused");
  assert.equal(paused.operations.jobs.find((j) => j.id === job.id).status, "Paused");
  assert.equal(paused.robots.find((r) => r.id === job.robotId).status, "Ready");
});
test("Repair completion needs evidence and atomically resolves the robot, bunker and linked alert", () => {
  let book = createGolfBook();
  book = { ...book, admin: readGolfAdmin(book) };
  const operations = readGolfOperations(book);
  const repair = operations.workOrders.find(
    (w) => w.robotId === book.robots.find((r) => r.name === "Dunelet").id,
  );
  const original = structuredClone(book);
  assert.throws(() => changeGolfWorkOrder(book, repair.id, "Done", ""), /repair and test/);
  assert.deepEqual(book, original);
  const next = changeGolfWorkOrder(
    book,
    repair.id,
    "Done",
    "Track cleared; drive and rake tested off the green.",
  );
  assert.equal(next.robots.find((r) => r.id === repair.robotId).status, "Ready");
  assert.equal(next.holes[13].condition, "Open");
  assert.ok(
    next.admin.alerts
      .filter((a) => a.robotId === repair.robotId)
      .every((a) => a.status === "Resolved"),
  );
  assert.equal(readGolfOperations(next).care.find((c) => c.robotId === repair.robotId).issue, "");
  assert.deepEqual(book, original);
});
