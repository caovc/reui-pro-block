import assert from "node:assert/strict";
import test from "node:test";
import {
  acceptGolfRequest,
  assignGolfTechnician,
  dispatchGolfRanger,
  createGolfBook,
  golfNowMinute,
} from "../src/templates/workflow/golf-robot-fleet-model.ts";
import { readGolfClubMembers } from "../src/templates/workflow/golf-robot-fleet-club-model.ts";
import {
  assignGolfAlert,
  changeGolfAlert,
  createGolfAdminBook,
  enterGolfEvent,
  golfEntryResult,
  golfEventEntryState,
  golfEventHandicapStrokes,
  golfEventHoleNumbers,
  readGolfEventResults,
  golfHandicapStrokes,
  golfStableford,
  golfStrokeIndexes,
  postGolfEventCards,
  readGolfAlertSummary,
  recordGolfEventScores,
  saveGolfClubProfile,
  saveGolfCourseSetup,
  saveGolfEvent,
  saveGolfHours,
  saveGolfIntegration,
  saveGolfNotification,
  saveGolfStaff,
  toggleGolfServicePoint,
} from "../src/templates/workflow/golf-robot-fleet-admin-model.ts";

function workspace() {
  const book = createGolfBook();
  return { ...book, admin: createGolfAdminBook(book) };
}

test("original events use the same club members and eighteen-hole records", () => {
  const book = workspace();
  const members = readGolfClubMembers(book);
  const live = book.admin.events.find((event) => event.status === "Live");
  assert.equal(live.entries.length, 28);
  assert.equal(new Set(live.entries.map((entry) => entry.memberId)).size, 28);
  assert.ok(live.entries.every((entry) => members.some((member) => member.id === entry.memberId)));
  assert.ok(live.entries.every((entry) => entry.scores.length === 18));
  assert.equal(
    live.entries.filter((entry) => golfEntryResult(book, entry).through === 18).length,
    4,
  );
  assert.equal(book.admin.events.filter((event) => event.status === "Upcoming").length, 8);
  assert.equal(book.admin.events.filter((event) => event.status === "Results").length, 8);
});

test("Stableford distributes positive and plus handicaps exactly and keeps an unrecorded hole missing", () => {
  for (const handicap of [-10, -2, -1, 0, 1, 18, 19, 36, 54])
    assert.equal(
      golfStrokeIndexes.reduce((sum, index) => sum + golfHandicapStrokes(handicap, index), 0),
      handicap,
    );
  assert.equal(golfStableford(5, 4, 19, 1), 3);
  assert.equal(golfStableford(4, 4, -2, 18), 1);
  assert.equal(golfStableford(4, 4, -2, 1), 2);
  assert.equal(golfStableford(20, 4, 0, 5), 0);
  assert.equal(golfStableford(null, 4, 12, 3), null);
});

test("recording a flight's last hole changes only its raw scores and actual points", () => {
  const book = workspace();
  const event = book.admin.events[0];
  const flight = event.entries.filter((entry) => entry.group === 1);
  const original = JSON.stringify(book);
  const next = recordGolfEventScores(
    book,
    event.id,
    18,
    flight.map((entry) => ({ entryId: entry.id, gross: 5 })),
  ).book;
  assert.equal(JSON.stringify(book), original);
  assert.equal(next.robots, book.robots);
  assert.equal(next.requests, book.requests);
  assert.equal(next.teeTimes, book.teeTimes);
  for (const entry of flight) {
    const changed = next.admin.events[0].entries.find((row) => row.id === entry.id);
    assert.equal(changed.scores[17], 5);
    assert.deepEqual(changed.scores.slice(0, 17), entry.scores.slice(0, 17));
    assert.equal(golfEntryResult(next, changed).through, 18);
    assert.equal(
      golfEntryResult(next, changed).points - golfEntryResult(book, entry).points,
      Math.max(
        0,
        2 +
          book.holes[17].par +
          golfHandicapStrokes(entry.playingHandicap, golfStrokeIndexes[17]) -
          5,
      ),
    );
  }
  assert.equal(next.admin.events[0].entries[0], event.entries[0]);
  for (const gross of [0, 1.5, 21, NaN])
    assert.throws(() =>
      recordGolfEventScores(book, event.id, 18, [{ entryId: flight[0].id, gross }]),
    );
  assert.throws(() =>
    recordGolfEventScores(book, event.id, 18, [
      { entryId: flight[0].id, gross: 4 },
      { entryId: flight[0].id, gross: 5 },
    ]),
  );
});

test("posting requires complete cards and protects their recorded scores", () => {
  const book = workspace();
  assert.throws(() => postGolfEventCards(book, "event-1", 1), /every hole/);
  const next = postGolfEventCards(book, "event-1", 0).book;
  assert.equal(next.admin.events[0].entries.filter((entry) => entry.posted).length, 4);
  assert.equal(book.admin.events[0].entries.filter((entry) => entry.posted).length, 0);
  assert.throws(
    () =>
      recordGolfEventScores(next, "event-1", 1, [
        { entryId: next.admin.events[0].entries[0].id, gross: 3 },
      ]),
    /unposted/,
  );
  assert.throws(
    () => saveGolfEvent(book, { ...book.admin.events[0], format: "Stroke play" }),
    /recorded format/,
  );
});

test("entry status respects capacity, live walk-ins and finished events", () => {
  const live = workspace().admin.events.find((event) => event.status === "Live");
  const closed = { ...live, status: "Upcoming", entriesOpen: false };
  assert.equal(golfEventEntryState(closed), "Closed");
  assert.equal(golfEventEntryState({ ...closed, entriesOpen: true }), "Open");
  assert.equal(golfEventEntryState({ ...live, entriesOpen: false }), "Open");
  assert.equal(golfEventEntryState({ ...live, capacity: live.entries.length }), "Full");
  assert.equal(golfEventEntryState({ ...closed, capacity: closed.entries.length }), "Full");
  assert.equal(golfEventEntryState({ ...live, status: "Results", entriesOpen: true }), "Closed");
});

test("entry admission validates member status, duplicate IDs, capacity and closed fields atomically", () => {
  const book = workspace();
  const event = book.admin.events.find(
    (row) => row.status === "Upcoming" && row.entriesOpen && row.entries.length < row.capacity,
  );
  const member = readGolfClubMembers(book).find(
    (row) => row.status === "Active" && !event.entries.some((entry) => entry.memberId === row.id),
  );
  const next = enterGolfEvent(book, event.id, member.id, "new-original-entry").book;
  assert.equal(
    next.admin.events.find((row) => row.id === event.id).entries.length,
    event.entries.length + 1,
  );
  assert.equal(
    next.admin.events.find((row) => row.id === event.id).entries.at(-1).memberId,
    member.id,
  );
  assert.throws(() => enterGolfEvent(next, event.id, member.id, "duplicate"), /already entered/);
  const full = {
    ...book,
    admin: {
      ...book.admin,
      events: book.admin.events.map((row) =>
        row.id === event.id ? { ...row, capacity: row.entries.length } : row,
      ),
    },
  };
  assert.throws(() => enterGolfEvent(full, event.id, member.id, "full"), /full/);
  const closed = book.admin.events.find((row) => row.status === "Upcoming" && !row.entriesOpen);
  assert.throws(() => enterGolfEvent(book, closed.id, member.id, "closed"), /closed/);
  assert.throws(() => enterGolfEvent(book, event.id, "missing", "unknown"), /active member/);
});

test("alert assignment, acknowledgement, snooze and resolution all update one actual queue", () => {
  const book = workspace();
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(readGolfAlertSummary(book)).filter(([key]) =>
        [
          "open",
          "activeOpen",
          "snoozed",
          "critical",
          "acknowledged",
          "resolved",
          "unassigned",
        ].includes(key),
      ),
    ),
    {
      open: 8,
      activeOpen: 7,
      snoozed: 1,
      critical: 1,
      acknowledged: 4,
      resolved: 5,
      unassigned: 5,
    },
  );
  const staff = book.admin.staff.find((row) => row.active);
  const assigned = assignGolfAlert(book, "golf-alert-1", staff.id).book;
  assert.equal(readGolfAlertSummary(assigned).unassigned, 4);
  assert.throws(
    () => assignGolfAlert(book, "golf-alert-1", book.admin.staff.find((row) => !row.active).id),
    /active/,
  );
  const acknowledged = changeGolfAlert(assigned, "golf-alert-1", "acknowledge").book;
  assert.equal(readGolfAlertSummary(acknowledged).open, 7);
  assert.equal(readGolfAlertSummary(acknowledged).acknowledged, 5);
  const criticalSnoozed = changeGolfAlert(book, "golf-alert-1", "snooze").book;
  assert.equal(readGolfAlertSummary(criticalSnoozed).critical, 0);
  assert.equal(
    readGolfAlertSummary(changeGolfAlert(criticalSnoozed, "golf-alert-1", "bring-back").book)
      .critical,
    1,
  );
  const snoozed = changeGolfAlert(book, "golf-alert-6", "snooze").book;
  assert.equal(readGolfAlertSummary(snoozed).open, 8);
  assert.equal(readGolfAlertSummary(snoozed).snoozed, 2);
  assert.equal(
    readGolfAlertSummary(changeGolfAlert(snoozed, "golf-alert-6", "bring-back").book).snoozed,
    1,
  );
  assert.throws(() => changeGolfAlert(acknowledged, "golf-alert-1", "resolve", " "), /handled/);
  const resolved = changeGolfAlert(
    acknowledged,
    "golf-alert-1",
    "resolve",
    "Inspection recorded by the duty team.",
  ).book;
  const alert = resolved.admin.alerts.find((row) => row.id === "golf-alert-1");
  assert.equal(alert.resolution, "Inspection recorded by the duty team.");
  assert.equal(alert.resolvedMinute, golfNowMinute);
  assert.equal(readGolfAlertSummary(resolved).resolved, 6);
  assert.equal(readGolfAlertSummary(changeGolfAlert(resolved, alert.id, "reopen").book).open, 8);
});

test("a ranger dispatched before first Admin visit is acknowledged in the same derived queue", () => {
  const book = createGolfBook();
  const beforeVisit = {
    ...book,
    holes: book.holes.map((hole) => (hole.id === 14 ? { ...hole, ranger: true } : hole)),
  };
  const alert = createGolfAdminBook(beforeVisit).alerts.find((row) => row.id === "golf-alert-3");
  assert.equal(alert.status, "Acknowledged");
  assert.equal(alert.acknowledgedMinute, golfNowMinute);
});

test("course and hours changes validate real times and money without moving existing bookings", () => {
  const book = workspace();
  const course = {
    ...book.admin.course,
    teeInterval: 10,
    guestFeeCents: 12345,
    firstTee: 420,
    lastTee: 960,
  };
  const next = saveGolfCourseSetup(book, course).book;
  assert.equal(next.admin.course.guestFeeCents, 12345);
  assert.equal(next.teeTimes, book.teeTimes);
  assert.equal(next.holes, book.holes);
  assert.throws(() => saveGolfCourseSetup(book, { ...course, guestFeeCents: 12.5 }), /fees/);
  assert.throws(
    () =>
      saveGolfHours(book, {
        ...book.admin.hours[0],
        weekdayClose: book.admin.hours[0].weekdayOpen,
      }),
    /after opening/,
  );
  const paused = toggleGolfServicePoint(book, book.admin.servicePoints[0].id).book;
  assert.equal(paused.admin.servicePoints[0].accepting, false);
  assert.equal(book.admin.servicePoints[0].accepting, true);
});

test("profile, staff and connection configurations are validated local records", () => {
  const book = workspace();
  assert.throws(
    () => saveGolfClubProfile(book, { ...book.admin.profile, website: "javascript:alert(1)" }),
    /website/,
  );
  const changed = saveGolfClubProfile(book, {
    ...book.admin.profile,
    name: "New Juniper Club",
  }).book;
  assert.equal(changed.admin.profile.name, "New Juniper Club");
  assert.equal(book.admin.profile.name, "Juniper Dunes Golf Club");
  assert.throws(
    () => saveGolfStaff(book, { ...book.admin.staff[0], id: "duplicate-email" }),
    /already/,
  );
  const integration = book.admin.integrations[0];
  assert.throws(
    () => saveGolfIntegration(book, { ...integration, endpoint: "http://local.example.com" }),
    /HTTPS/,
  );
  assert.throws(
    () => saveGolfIntegration(book, { ...integration, endpoint: "https://user:pass@example.com" }),
    /credentials/,
  );
  const next = saveGolfIntegration(book, {
    ...integration,
    endpoint: "https://services.example.com/club",
  }).book;
  assert.equal(next.admin.integrations[0].endpoint, "https://services.example.com/club");
  const rule = saveGolfNotification(book, { ...book.admin.notifications[0], sms: false }).book.admin
    .notifications[0];
  assert.equal(rule.sms, false);
  assert.equal(rule.app, true);
  assert.throws(() => saveGolfNotification(book, { ...rule, thresholdMinutes: 121 }), /threshold/);
});

test("nine-hole rounds allocate the rounded half allowance only across their actual front or back holes", () => {
  const book = workspace();
  const entry = {
    ...book.admin.events[0].entries[0],
    playingHandicap: 19,
    scores: book.holes.map((hole) => hole.par),
  };
  for (const firstHole of [1, 10]) {
    const event = { holes: 9, firstHole };
    assert.deepEqual(
      golfEventHoleNumbers(event),
      Array.from({ length: 9 }, (_, i) => firstHole + i),
    );
    assert.equal(
      golfEventHoleNumbers(event).reduce(
        (sum, hole) => sum + golfEventHandicapStrokes(entry, event, hole),
        0,
      ),
      10,
    );
    const result = golfEntryResult(book, entry, event);
    assert.equal(result.through, 9);
    assert.equal(result.points, 28);
    assert.equal(result.gross - result.net, 10);
  }
  const live = {
    ...book.admin.events[0],
    holes: 9,
    firstHole: 10,
    entries: book.admin.events[0].entries.map((e) => ({ ...e, scores: Array(18).fill(null) })),
  };
  const changed = {
    ...book,
    admin: { ...book.admin, events: [live, ...book.admin.events.slice(1)] },
  };
  assert.throws(
    () => recordGolfEventScores(changed, live.id, 1, [{ entryId: live.entries[0].id, gross: 4 }]),
    /Choose a hole/,
  );
  assert.equal(
    recordGolfEventScores(changed, live.id, 10, [{ entryId: live.entries[0].id, gross: 4 }]).book
      .admin.events[0].entries[0].scores[9],
    4,
  );
});

test("pair results use the better net score on each hole and scramble results name an actual team", () => {
  const book = workspace();
  const event = book.admin.events.find(
    (e) => e.status === "Results" && e.format === "Four-ball better ball",
  );
  const entries = event.entries.slice(0, 2).map((entry, index) => ({
    ...entry,
    playingHandicap: 0,
    scores: book.holes.map((hole, h) => hole.par + ((h + index) % 2 ? 2 : -1)),
  }));
  const pair = readGolfEventResults(book, { ...event, entries })[0];
  assert.deepEqual(
    pair.memberIds,
    entries.map((e) => e.memberId),
  );
  assert.equal(pair.points, 54);
  assert.ok(pair.points > Math.max(...entries.map((e) => golfEntryResult(book, e).points)));
  const scramble = book.admin.events.find(
    (e) => e.status === "Results" && e.format === "Four-person scramble",
  );
  const teams = readGolfEventResults(book, scramble);
  assert.equal(teams.length, scramble.entries.length / 4);
  assert.ok(teams.every((team) => team.memberIds.length === 4 && team.through === 18));
  assert.deepEqual(scramble.entries[0].scores, scramble.entries[3].scores);
  assert.ok(
    book.admin.alerts
      .filter((alert) => alert.id.includes("history"))
      .every((alert) => !alert.robotId && !alert.holeId && !alert.requestId && !alert.memberId),
  );
});

test("ranger and technician dispatch acknowledge only their own linked alerts across the shared book", () => {
  const book = workspace();
  const ranger = dispatchGolfRanger(book, 14);
  assert.equal(ranger.holes.find((hole) => hole.id === 14).ranger, true);
  assert.equal(
    ranger.admin.alerts.find((alert) => alert.id === "golf-alert-3").status,
    "Acknowledged",
  );
  assert.equal(ranger.admin.alerts.find((alert) => alert.id === "golf-alert-1").status, "Open");
  assert.ok(ranger.admin.alerts.find((alert) => alert.id === "golf-alert-3").assigneeId);
  const technician = assignGolfTechnician(book);
  assert.equal(technician.technicianSent, true);
  assert.equal(
    technician.admin.alerts.find((alert) => alert.id === "golf-alert-1").status,
    "Acknowledged",
  );
  assert.equal(technician.admin.alerts.find((alert) => alert.id === "golf-alert-3").status, "Open");
  for (const next of [ranger, technician])
    assert.deepEqual(
      next.admin.alerts.filter((alert) => alert.id.includes("history")),
      book.admin.alerts.filter((alert) => alert.id.includes("history")),
    );
});

test("pausing a service point rejects accepting its actual new requests without changing the request", () => {
  const book = workspace();
  const request = book.requests.find((request) => request.status === "New");
  const point = book.admin.servicePoints.find((point) => point.name === request.source);
  assert.ok(point);
  const paused = toggleGolfServicePoint(book, point.id).book;
  assert.throws(() => acceptGolfRequest(paused, request.id), /paused new requests/);
  assert.equal(paused.requests.find((row) => row.id === request.id).status, "New");
  const resumed = toggleGolfServicePoint(paused, point.id).book;
  assert.equal(
    acceptGolfRequest(resumed, request.id).requests.find((row) => row.id === request.id).status,
    "Preparing",
  );
});

test("a member with no handicap index needs an explicit event index and keeps the underlying member unknown", () => {
  const book = workspace(),
    event = book.admin.events.find(
      (e) => e.status === "Upcoming" && e.entriesOpen && e.entries.length < e.capacity,
    );
  const members = readGolfClubMembers(book);
  const member = members.find(
    (m) => m.status === "Active" && !event.entries.some((e) => e.memberId === m.id),
  );
  const unknown = {
    ...book,
    club: {
      ...book.club,
      members: members.map((m) => (m.id === member.id ? { ...m, handicap: null } : m)),
    },
  };
  assert.throws(
    () => enterGolfEvent(unknown, event.id, member.id, "unknown-index"),
    /Enter a handicap index/,
  );
  const entered = enterGolfEvent(unknown, event.id, member.id, "explicit-index", 12.3).book;
  assert.equal(entered.admin.events.find((e) => e.id === event.id).entries.at(-1).handicap, 12.3);
  assert.equal(readGolfClubMembers(entered).find((m) => m.id === member.id).handicap, null);
  for (const index of [NaN, 55, -11, 12.34])
    assert.throws(
      () => enterGolfEvent(unknown, event.id, member.id, "invalid-index", index),
      /handicap index/,
    );
});
