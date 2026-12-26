import assert from "node:assert/strict";
import test from "node:test";
import { dateKey, monthDate } from "../src/blocks/application/agenda-model.ts";
import {
  departments,
  moveShift,
  openCount,
  rosterDay,
  saveShift,
  seedShifts,
  staff,
  startShift,
  visibleShifts,
} from "../src/blocks/application/agenda-roster-model.ts";
test("roster coverage counts vacancies rather than the number of understaffed shifts", () => {
  const rows = seedShifts();
  const count = (items) => items.reduce((total, item) => total + openCount(item.data), 0);
  assert.equal(count(rows), 17);
  assert.equal(count(rows.filter((row) => dateKey(row.start) === dateKey(rosterDay))), 2);
  assert.deepEqual(
    rows
      .filter((row) => openCount(row.data) > 0)
      .map((row) => row.title)
      .sort(),
    [
      "Cold PM",
      "Dock AM",
      "Dock AM",
      "Load Out",
      "Pick AM",
      "Pick AM",
      "Pick AM",
      "Pick AM",
      "Pick AM",
      "Pick PM",
      "Pick PM",
    ],
  );
  assert.equal(count(visibleShifts(rows, departments, "LOAD OUT")), 3);
  assert.equal(
    visibleShifts(rows, departments, "Robin Tate").every((row) =>
      row.data.staff.includes(staff[0]),
    ),
    true,
  );
  assert.equal(
    visibleShifts(
      rows,
      departments.filter((item) => item.id !== "dock"),
      "Dock AM",
    ).length,
    0,
  );
});
test("double booking checks are global and allow adjacent work and all-day standby", () => {
  const shifts = seedShifts();
  const initial = startShift(departments, rosterDay);
  const draft = { ...initial, title: "Test work", staff: [staff[0]] };
  assert.match(saveShift(shifts, draft, "test").error, /Robin Tate/);
  assert.equal(saveShift(shifts, { ...draft, allDay: true }, "test").item.allDay, true);
  assert.ok(saveShift(shifts, { ...draft, from: "04:00", to: "06:00" }, "test").item);
  const pm = shifts.find((item) => item.id === "pick-14-14");
  assert.match(
    moveShift(shifts, {
      event: pm,
      start: monthDate(9, 14, 13),
      end: monthDate(9, 14, 15),
      allDay: false,
    }).error,
    /already assigned/,
  );
  assert.equal(
    moveShift(shifts, {
      event: pm,
      start: monthDate(9, 14, 14),
      end: monthDate(9, 14, 15),
      allDay: false,
    }).item.id,
    pm.id,
  );
});
test("published rows resist edits and drag and headcount cannot be lower than assigned", () => {
  const entry = { ...seedShifts()[0], readOnly: true };
  const fields = startShift(departments, rosterDay, entry);
  assert.match(saveShift([entry], fields, entry.id).error, /Unpublish/);
  assert.match(
    moveShift([entry], {
      event: entry,
      start: monthDate(9, 27),
      end: monthDate(9, 28),
      allDay: true,
    }).error,
    /Unpublish/,
  );
  assert.match(saveShift([], { ...fields, required: 1 }, entry.id).error, /headcount/);
  assert.match(saveShift([], { ...fields, required: null }, entry.id).error, /headcount/);
  assert.equal(saveShift([], { ...fields, required: 6 }, entry.id).item.data.required, 6);
});
