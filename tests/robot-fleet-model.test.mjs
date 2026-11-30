import assert from "node:assert/strict";
import test from "node:test";
import {
  createRobotFleetBook,
  readRobotDashboard,
  robotHourly,
  robotInsightMetrics,
  robotMissionsToday,
  robotPerformance,
} from "../src/templates/workflow/robot-fleet-model.ts";
import {
  applyFleetCommand,
  createFleetWorkspace,
} from "../src/templates/workflow/robot-fleet-state.ts";
import { answerFleetQuestion } from "../src/templates/workflow/robot-fleet-assistant-model.ts";
import { createFleetSchematicStyle } from "../src/templates/workflow/robot-fleet-map-model.ts";

function applied(workspace, command) {
  const result = applyFleetCommand(workspace, command);
  assert.equal(result.error, undefined, result.error);
  return result.workspace;
}

function rejected(workspace, command) {
  const result = applyFleetCommand(workspace, command);
  assert.ok(result.error);
  assert.strictEqual(
    result.workspace,
    workspace,
    "A rejected command must leave no partial change",
  );
}

test("Robot fleet records conserve IDs, foreign keys, clock and dashboard totals", () => {
  const book = createRobotFleetBook();
  const original = structuredClone(book);
  for (const rows of [book.robots, book.missions, book.hubs, book.zones, book.staff, book.issues])
    assert.equal(new Set(rows.map((row) => row.id)).size, rows.length);
  for (const mission of book.missions) {
    assert.ok(book.robots.some((row) => row.id === mission.robotId));
    assert.ok(book.hubs.some((row) => row.id === mission.hubId));
    assert.ok(book.zones.some((row) => row.id === mission.zoneId));
    const loader = book.staff.find((row) => row.id === mission.loaderId);
    assert.equal(loader.role, "Loader");
    assert.equal(loader.hubId, mission.hubId);
    assert.ok(mission.completedStops <= mission.stops);
    assert.ok(Date.parse(mission.plannedArrivalAt) > Date.parse(mission.departureAt));
    if (mission.status === "scheduled") assert.ok(mission.departureAt > book.asOf);
    if (mission.actualArrivalAt) assert.ok(mission.actualArrivalAt <= book.asOf);
  }
  for (const issue of book.issues) {
    if (!issue.missionId) continue;
    const mission = book.missions.find((row) => row.id === issue.missionId);
    assert.equal(mission.robotId, issue.robotId);
    assert.ok(mission.departureAt <= issue.at);
  }
  const dashboard = readRobotDashboard(book);
  assert.equal(
    Object.values(dashboard.statuses).reduce((sum, value) => sum + value, 0),
    book.robots.length,
  );
  assert.equal(
    robotHourly(book).reduce((sum, hour) => sum + hour.done + hour.planned, 0),
    dashboard.today.length,
  );
  const insights = robotInsightMetrics(book);
  for (const rows of [insights.sources, insights.roles, insights.links])
    assert.equal(
      rows.reduce((sum, row) => sum + row.count, 0),
      insights.issues.length,
    );
  assert.deepEqual(book, original);
});

test("Pause and resume atomically update the robot and its active missions; Undo restores the book", () => {
  const initial = createFleetWorkspace();
  const robot = initial.data.book.robots.find((row) => row.status === "on-run");
  const missionIds = initial.data.book.missions
    .filter((row) => row.robotId === robot.id && row.status === "active")
    .map((row) => row.id);
  assert.ok(missionIds.length);
  const paused = applied(initial, { type: "robot", id: robot.id, action: "pause" });
  assert.equal(paused.data.book.robots.find((row) => row.id === robot.id).status, "paused");
  assert.ok(
    paused.data.book.missions
      .filter((row) => missionIds.includes(row.id))
      .every((row) => row.status === "paused"),
  );
  assert.equal(
    readRobotDashboard(paused.data.book).statuses["on-run"],
    readRobotDashboard(initial.data.book).statuses["on-run"] - 1,
  );
  rejected(paused, { type: "robot", id: robot.id, action: "pause" });
  const resumed = applied(paused, { type: "robot", id: robot.id, action: "resume" });
  assert.ok(
    resumed.data.book.missions
      .filter((row) => missionIds.includes(row.id))
      .every((row) => row.status === "active"),
  );
  assert.deepEqual(applied(paused, { type: "undo" }).data, initial.data);
});

test("Return retains cancelled mission history and removes those missions from daily, hourly and performance totals", () => {
  const initial = createFleetWorkspace();
  const robot = initial.data.book.robots.find((row) => row.status === "on-run");
  const current = initial.data.book.missions.filter(
    (row) => row.robotId === robot.id && ["active", "paused"].includes(row.status),
  );
  const returned = applied(initial, { type: "robot", id: robot.id, action: "return" });
  assert.equal(returned.data.book.robots.find((row) => row.id === robot.id).status, "returning");
  assert.equal(returned.data.book.missions.length, initial.data.book.missions.length);
  for (const mission of current)
    assert.equal(
      returned.data.book.missions.find((row) => row.id === mission.id).status,
      "cancelled",
    );
  assert.equal(
    robotMissionsToday(returned.data.book).length,
    robotMissionsToday(initial.data.book).length - current.length,
  );
  assert.equal(
    robotHourly(returned.data.book).reduce((sum, row) => sum + row.done + row.planned, 0),
    robotMissionsToday(returned.data.book).length,
  );
  const performanceTotal = (book) =>
    robotPerformance(book, "Week").reduce(
      (sum, day) => sum + day.onTime + day.late + day.failed + day.planned,
      0,
    );
  assert.equal(
    performanceTotal(returned.data.book),
    performanceTotal(initial.data.book) - current.length,
  );
  assert.deepEqual(applied(returned, { type: "undo" }).data, initial.data);
});

test("Queuing rejects overlap, invalid units and the wrong loader without partial records", () => {
  const initial = createFleetWorkspace();
  const robot = initial.data.book.robots.find((row) => row.status === "idle");
  const loader = initial.data.book.staff.find(
    (row) => row.role === "Loader" && row.hubId === robot.hubId && row.onShift,
  );
  const draft = {
    hubId: robot.hubId,
    robotId: robot.id,
    loaderId: loader.id,
    destination: "19 Original Lane",
    departureAt: "2026-11-30T23:00:00.000Z",
    units: 9,
    cargo: "Parcels",
  };
  rejected(initial, { type: "mission-save", draft: { ...draft, units: -1 } });
  rejected(initial, {
    type: "mission-save",
    draft: { ...draft, loaderId: initial.data.book.staff[0].id },
  });
  const queued = applied(initial, { type: "mission-save", draft });
  assert.equal(queued.data.book.missions.length, initial.data.book.missions.length + 1);
  rejected(queued, { type: "mission-save", draft });
  const mission = queued.data.book.missions.at(-1);
  const cancelled = applied(queued, { type: "mission-cancel", id: mission.id });
  assert.equal(cancelled.data.book.missions.at(-1).status, "cancelled");
  assert.equal(cancelled.data.book.missions.length, queued.data.book.missions.length);
  rejected(cancelled, { type: "mission-cancel", id: mission.id });
});

test("Parts must be received before work starts, and a completed order consumes stock exactly once", () => {
  const initial = createFleetWorkspace();
  const part = initial.data.parts.find((row) => row.onHand === 0);
  const order = initial.data.workOrders.find(
    (row) => row.partId === part.id && row.status === "Waiting on parts",
  );
  rejected(initial, { type: "work-order-status", id: order.id, status: "In progress" });
  const ordered = applied(initial, { type: "part-order", id: part.id, quantity: 8 });
  assert.equal(ordered.data.parts.find((row) => row.id === part.id).onHand, 0);
  const received = applied(ordered, { type: "part-receive", id: part.id });
  assert.equal(received.data.parts.find((row) => row.id === part.id).onHand, 8);
  assert.equal(received.data.workOrders.find((row) => row.id === order.id).status, "Queued");
  const started = applied(received, {
    type: "work-order-status",
    id: order.id,
    status: "In progress",
  });
  assert.equal(
    started.data.book.robots.find((row) => row.id === order.robotId).status,
    "maintenance",
  );
  const completed = applied(started, {
    type: "work-order-status",
    id: order.id,
    status: "Completed",
  });
  assert.equal(completed.data.parts.find((row) => row.id === part.id).onHand, 7);
  rejected(completed, { type: "work-order-status", id: order.id, status: "Completed" });
  const remaining = completed.data.workOrders.filter(
    (row) => row.robotId === order.robotId && row.status !== "Completed",
  );
  let repaired = completed;
  for (const work of remaining) {
    repaired = applied(repaired, { type: "work-order-status", id: work.id, status: "In progress" });
    repaired = applied(repaired, { type: "work-order-status", id: work.id, status: "Completed" });
  }
  assert.ok(
    repaired.data.book.missions.some(
      (row) => row.robotId === order.robotId && row.status === "paused",
    ),
  );
  assert.equal(
    repaired.data.book.robots.find((row) => row.id === order.robotId).status,
    "paused",
    "A repaired robot with a paused delivery must remain resumable",
  );
  const resumed = applied(repaired, { type: "robot", id: order.robotId, action: "resume" });
  assert.ok(
    resumed.data.book.missions
      .filter((row) => row.robotId === order.robotId && ["active", "paused"].includes(row.status))
      .every((row) => row.status === "active"),
  );
});

test("Site zones, support assignments and availability update the same shared book", () => {
  const initial = createFleetWorkspace();
  const withSite = applied(initial, {
    type: "site-add",
    name: "Original Test Hub",
    kind: "Hub",
    address: "20 New Lane",
    zoneId: "riverside",
    docks: 4,
  });
  const site = withSite.data.sites.at(-1);
  assert.equal(site.zoneId, "riverside");
  const withRobot = applied(withSite, {
    type: "robot-add",
    name: "Aspen Test",
    model: "Courier Mini",
    hubId: site.id,
  });
  assert.equal(withRobot.data.book.robots.at(-1).zoneId, "riverside");
  const person = initial.data.book.staff.find((row) => row.role === "Technician");
  const issue = initial.data.book.issues.find((row) => row.status === "open");
  const assigned = applied(initial, { type: "issue-assign", id: issue.id, personId: person.id });
  assert.equal(assigned.data.book.issues.find((row) => row.id === issue.id).role, person.role);
  assert.equal(assigned.data.issueAssignments[issue.id], person.id);
  const off = applied(assigned, { type: "staff-shift", id: person.id, onShift: false });
  const capacity = (book) =>
    robotInsightMetrics(book).roles.find((row) => row.name === person.role).availableMinutes;
  assert.equal(capacity(assigned.data.book) - capacity(off.data.book), person.shiftMinutes);
});

test("Manager access is locked, older toast Undo cannot reverse a newer action, and integration config is local", () => {
  const initial = createFleetWorkspace();
  rejected(initial, { type: "permission", role: "Manager", area: "Robots", value: "None" });
  const changed = applied(initial, {
    type: "permission",
    role: "Operator",
    area: "Robots",
    value: "View",
  });
  assert.equal(changed.data.permissions.Operator.Robots, "View");
  rejected(changed, { type: "undo", sequence: initial.sequence });
  assert.deepEqual(applied(changed, { type: "undo" }).data, initial.data);
  rejected(initial, {
    type: "integration",
    id: "webhooks",
    enabled: true,
    endpoint: "http://example.com",
  });
  const configured = applied(initial, {
    type: "integration",
    id: "webhooks",
    enabled: true,
    endpoint: "https://example.com/events",
  });
  assert.equal(configured.data.integrations.find((row) => row.id === "webhooks").enabled, true);
});

test("Beacon proposes a typed command without mutating state; approval uses the ordinary command and Undo", () => {
  const initial = createFleetWorkspace();
  const original = structuredClone(initial);
  const robot = initial.data.book.robots.find((row) => row.status === "on-run");
  const reply = answerFleetQuestion(initial.data, `Pause ${robot.name}`);
  assert.deepEqual(initial, original);
  assert.deepEqual(reply.proposal.command, { type: "robot", id: robot.id, action: "pause" });
  const approved = applied(initial, reply.proposal.command);
  assert.equal(approved.data.book.robots.find((row) => row.id === robot.id).status, "paused");
  assert.deepEqual(applied(approved, { type: "undo" }).data, initial.data);
});

test("Offline schematic has real local road/building vector layers and no remote asset sources", () => {
  const style = createFleetSchematicStyle();
  assert.equal(style.version, 8);
  assert.ok(style.layers.some((layer) => layer.type === "line"));
  assert.ok(style.layers.some((layer) => layer.type === "fill-extrusion"));
  for (const source of Object.values(style.sources)) {
    assert.equal(source.type, "geojson");
    assert.equal(typeof source.data, "object");
    assert.ok(source.data.features.length > 10);
    for (const feature of source.data.features) {
      if (feature.geometry.type !== "Polygon") continue;
      const ring = feature.geometry.coordinates[0];
      assert.deepEqual(ring[0], ring.at(-1));
      assert.ok(feature.properties.height > 0);
      for (const [longitude, latitude] of ring) {
        assert.ok(Number.isFinite(longitude) && Math.abs(longitude) <= 180);
        assert.ok(Number.isFinite(latitude) && Math.abs(latitude) <= 90);
      }
    }
  }
});

test("Empty fleet dashboard ratios remain finite", () => {
  const book = {
    ...createRobotFleetBook(),
    robots: [],
    missions: [],
    issues: [],
    staff: [],
    hubs: [],
    zones: [],
  };
  const summary = readRobotDashboard(book);
  for (const key of ["uptimeHours", "averageDelay", "averageBattery", "averageBatteryHealth"])
    assert.ok(Number.isFinite(summary[key]));
});
