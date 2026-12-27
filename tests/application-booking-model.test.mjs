import assert from "node:assert/strict";
import test from "node:test";
import { format } from "date-fns";
import {
  attendanceMembers,
  availableMinute,
  bookingErrors,
  buildShortcuts,
  deadlineMinutes,
  defaultDeadline,
  emptyDraft,
  matchesDeadline,
  membersByStatus,
  scheduleToday,
  statuses,
} from "../src/blocks/application/booking-model.ts";

test("the attendance filter changes only the visible roster, including an empty selection", () => {
  const everyone = attendanceMembers(statuses);
  assert.equal(everyone.length, 8);
  assert.equal(new Set(everyone).size, 8);
  assert.deepEqual(
    statuses.map((status) => membersByStatus[status].length),
    [6, 1, 1],
  );
  assert.deepEqual(attendanceMembers(["Delayed", "Absent"]), everyone.slice(6));
  assert.deepEqual(attendanceMembers([]), []);
  assert.deepEqual(attendanceMembers(["Present"]), everyone.slice(0, 6));
  assert.deepEqual(attendanceMembers(statuses), everyone);
});

test("deadline shortcuts cross June and year boundaries without UTC conversion", () => {
  const rows = buildShortcuts(scheduleToday);
  const days = (samples) => samples.map(({ date }) => (date ? format(date, "yyyy-MM-dd") : null));
  assert.deepEqual(days(rows), ["2026-06-30", "2026-07-01", "2026-07-02", "2026-07-06", null]);
  assert.deepEqual(days(buildShortcuts(new Date(2026, 11, 31, 22))), [
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
    "2027-01-04",
    null,
  ]);
  assert.equal(matchesDeadline(defaultDeadline(), rows[0].date), true);
  assert.equal(matchesDeadline(defaultDeadline(), undefined), false);
  assert.equal(matchesDeadline({ minutes: 600 }, undefined), true);
});

test("the half-hour list runs from 08:00 to 20:00 with both noon options blocked", () => {
  assert.equal(deadlineMinutes.length, 25);
  assert.equal(deadlineMinutes[0], 480);
  assert.equal(deadlineMinutes.at(-1), 1200);
  assert.equal(defaultDeadline().minutes, 600);
  assert.deepEqual(
    deadlineMinutes.filter((minute) => !availableMinute(minute)),
    [720, 750],
  );
  assert.equal(availableMinute(600), true);
  assert.equal(availableMinute(615), false);
  assert.equal(availableMinute(1230), false);
});

test("creating a schedule needs a member, date, ordered quarter hours and a safe optional URL", () => {
  const initial = emptyDraft();
  assert.deepEqual(Object.keys(bookingErrors(initial)), ["name", "day"]);
  const draft = { ...initial, name: "Design review", day: scheduleToday };
  assert.deepEqual(bookingErrors(draft), {});
  assert.ok(bookingErrors({ ...draft, members: [] }).members);
  assert.ok(bookingErrors({ ...draft, day: new Date(NaN) }).day);
  assert.ok(bookingErrors({ ...draft, start: "09:33" }).start);
  for (const end of ["08:45", "09:00", "10:01", "24:00"])
    assert.ok(bookingErrors({ ...draft, end }).end);
  assert.deepEqual(
    bookingErrors({
      ...draft,
      start: "00:00",
      end: "23:45",
      link: "https://birch.example/session",
    }),
    {},
  );
  for (const link of [
    "javascript:void(0)",
    "https://name@host.example",
    "https:///store",
    "file:///example",
    "https://white space",
  ])
    assert.ok(bookingErrors({ ...draft, link }).link);
});
