import assert from "node:assert/strict";
import test from "node:test";
import { dayMs, monthDate } from "../src/blocks/application/agenda-model.ts";
import {
  appendHistory,
  appointmentDraft,
  bookedVisits,
  chairs,
  clinicDay,
  clinicSeed,
  filterClinic,
  moveAppointment,
  noteAction,
  patients,
  saveAppointment,
  seedHistory,
  standardChairs,
  statuses,
} from "../src/blocks/application/agenda-clinic-model.ts";
const range = { start: clinicDay, end: new Date(clinicDay.getTime() + dayMs) };
test("six filters leave cancelled chips but count only active visits by chair", () => {
  const rows = clinicSeed();
  const visible = filterClinic(rows, standardChairs, statuses);
  assert.equal(visible.filter((item) => item.data.hold).length, 8);
  assert.equal(visible.filter((item) => !item.data.hold).length, 17);
  const booked = bookedVisits(visible, range);
  assert.equal(booked.length, 16);
  assert.deepEqual(
    standardChairs.map((id) => booked.filter((item) => item.resourceId === id).length),
    [5, 3, 3, 2, 3],
  );
  assert.equal(filterClinic(rows, standardChairs, []).length, 8);
  assert.equal(filterClinic(rows, [], statuses).length, 0);
  assert.deepEqual(
    bookedVisits(visible, { start: range.end, end: new Date(range.end.getTime() + dayMs) }),
    [],
  );
});
test("chair holds reject edits and resizes while adjacent visits and parallel appointments remain valid", () => {
  const rows = clinicSeed();
  const first = rows[0];
  const draft = appointmentDraft(clinicDay, standardChairs, first);
  const input = { ...draft, from: "11:45", to: "12:15" };
  assert.match(saveAppointment(rows, input, first.id).error, /Lunch/);
  assert.ok(saveAppointment(rows, { ...input, to: "12:00" }, first.id).item);
  assert.ok(saveAppointment(rows, { ...input, resourceId: chairs[1].id }, first.id).item);
  assert.match(
    moveAppointment(rows, {
      event: first,
      start: first.start,
      end: monthDate(5, 14, 12, 15),
      allDay: false,
    }).error,
    /Lunch/,
  );
  assert.match(
    moveAppointment(rows, {
      event: first,
      start: first.start,
      end: first.end,
      allDay: false,
      resourceId: chairs[3].id,
    }).error,
    /Theatre/,
  );
  assert.match(saveAppointment(rows, draft, "hold-0-12").error, /Reserved/);
  assert.match(
    saveAppointment(rows, { ...input, from: "06:00", to: "07:00" }, "new").error,
    /8 AM/,
  );
  assert.ok(saveAppointment(rows, { ...draft, code: patients[8].code }, "overlap").item);
});
test("appointments retain stable patient identity and reverse chronological immutable log entries", () => {
  const rows = clinicSeed();
  const logs = seedHistory(rows);
  const draft = appointmentDraft(clinicDay, standardChairs);
  assert.match(saveAppointment(rows, draft, "new").error, /patient/);
  const item = saveAppointment(rows, { ...draft, code: patients[9].code }, "new").item;
  assert.equal(noteAction(undefined, item), "Booked");
  const change = {
    event: item,
    start: item.start,
    end: item.end,
    allDay: false,
    resourceId: chairs[1].id,
  };
  assert.match(moveAppointment(rows, change).error, /Reserved/);
  const other = moveAppointment([...rows, item], change).item;
  assert.equal(noteAction(item, other), "Rescheduled");
  const cancelled = { ...other, data: { ...other.data, status: "Cancelled" } };
  assert.equal(noteAction(other, cancelled), "Cancelled");
  assert.equal(noteAction(other, other, true), "Deleted");
  const appended = appendHistory(logs, cancelled, "Cancelled");
  assert.equal(appended.length, 6);
  assert.equal(logs.length, 5);
  assert.equal(appended[0].visit.data.code, patients[9].code);
  assert.ok(appended[0].at > appended[1].at);
});

test("moving between chairs updates only the generated room and leaves historical visits intact", () => {
  const rows = clinicSeed();
  const event = rows[0];
  const change = {
    event,
    start: event.start,
    end: event.end,
    allDay: false,
    resourceId: chairs[1].id,
  };
  const moved = moveAppointment(rows, change).item;
  assert.equal(moved.data.room, "Op 2");
  assert.equal(event.data.room, "Op 1");
  for (const room of ["Recovery", ""]) {
    const visit = { ...event, data: { ...event.data, room } };
    assert.equal(moveAppointment([visit], { ...change, event: visit }).item.data.room, room);
  }
});
