import test from "node:test";
import assert from "node:assert/strict";
import {
  dateKey,
  draftPeriod,
  monthDate,
  moveStart,
  parsePeriod,
} from "../src/blocks/application/agenda-model.ts";
import {
  hotelBookings,
  officeMeetings,
  seedStreams,
} from "../src/blocks/application/agenda-personal-data.ts";
import {
  anchor,
  deleteStream,
  deskCounts,
  reschedule,
  saveMeeting,
  startMeeting,
  streamError,
  visibleMeetings,
} from "../src/blocks/application/agenda-personal-model.ts";

test("all-day ranges include the displayed end and survive crossing month and leap year boundaries", () => {
  const fields = draftPeriod(anchor, {
    date: monthDate(7, 30),
    end: monthDate(8, 2),
    allDay: true,
    view: "month",
  });
  assert.equal(fields.endDate, "2026-08-01");
  assert.equal(dateKey(parsePeriod(fields).end), "2026-08-02");
  const leap = { ...fields, ...moveStart(fields, "2028-02-28") };
  assert.equal(leap.endDate, "2028-03-01");
  assert.equal(dateKey(parsePeriod(leap).end), "2028-03-02");
  for (const startDate of ["2027-02-29", "2028-02-31", "2028-03-02", ""])
    assert.equal(parsePeriod({ ...leap, startDate }), null);
});

test("a single time slot retains precise times and disallows empty or inverted windows", () => {
  const fields = draftPeriod(anchor, {
    date: monthDate(7, 8, 11, 15),
    end: monthDate(7, 8, 12, 45),
    view: "week",
    allDay: false,
  });
  assert.equal(fields.from, "11:15");
  assert.equal(fields.to, "12:45");
  assert.equal(parsePeriod(fields).start.toISOString(), "2026-07-08T11:15:00.000Z");
  for (const to of ["11:15", "10:45", "25:00", "00:90", ""])
    assert.equal(parsePeriod({ ...fields, to }), null);
  assert.deepEqual(moveStart(fields, "2027-01-03"), {
    startDate: "2027-01-03",
    endDate: "2027-01-03",
  });
});

test("repeating, read-only, and overlapping changes are refused without mutating the calendar", () => {
  const events = officeMeetings(false);
  const find = (id) => events.find((item) => item.id === id);
  const update = (id, day, resourceId) =>
    reschedule(events, {
      event: find(id),
      start: monthDate(7, day, 10),
      end: monthDate(7, day, 11),
      allDay: false,
      resourceId,
    });
  assert.match(update("planning", 17).error, /series/);
  assert.match(update("leave", 17).error, /locked/);
  assert.match(update("review", 2, "personal").error, /Time off/);
  assert.equal(update("review", 2, "work").error, undefined);
  const moved = update("review", 4, "personal").events.find((item) => item.id === "review");
  assert.equal(moved.resourceId, "personal");
  assert.equal(dateKey(moved.start), "2026-07-04");
  assert.equal(dateKey(find("review").start), "2026-07-07");
  const plan = find("planning");
  const draft = startMeeting(seedStreams(false), plan);
  assert.deepEqual(
    saveMeeting({ ...draft, title: "New name" }, "unused", plan).recurrence,
    plan.recurrence,
  );
  assert.equal(saveMeeting({ ...draft, title: " " }, "unused", plan), null);
});

test("calendar names are unique and filters and deletes follow IDs even after a rename", () => {
  const streams = seedStreams(false);
  const events = officeMeetings(true);
  assert.match(streamError(streams, { ...streams[1], title: " wOrK " }), /already/);
  const next = streams.map((stream) =>
    stream.id === "work" ? { ...stream, title: "Studio", visible: false } : stream,
  );
  const visible = visibleMeetings(events, next);
  assert.equal(
    visible.some((event) => event.resourceId === "work"),
    false,
  );
  assert.equal(
    visible.length,
    events.length - events.filter((event) => event.resourceId === "work").length,
  );
  const removed = deleteStream(next, events, "work");
  assert.deepEqual(
    removed.events.map((item) => item.id),
    visible.map((item) => item.id),
  );
  assert.deepEqual(deleteStream([streams[0]], events, "work").events, events);
});

test("front desk totals distinguish arrivals, departures and service jobs and preserve stay metadata", () => {
  const events = hotelBookings();
  const jobs = events
    .filter((item) => !item.allDay && (dateKey(item.start) === dateKey(anchor) || item.recurrence))
    .map((event) => ({ event }));
  assert.deepEqual(deskCounts(jobs), { arrivals: 2, departures: 2, jobs: 3 });
  const booking = events.find((event) => event.data.stay?.status === "Due Out");
  const draft = startMeeting(seedStreams(true), booking);
  const saved = saveMeeting({ ...draft, place: "Suite 204" }, "unused", booking);
  assert.equal(saved.data.place, "Suite 204");
  assert.deepEqual(saved.data.stay, booking.data.stay);
  assert.equal(saveMeeting({ ...draft, id: "" }, "new").data.stay, undefined);
});
