import assert from "node:assert/strict";
import test from "node:test";
import {
  balance,
  bill,
  blankStay,
  changeStatus,
  conflict,
  covers,
  dateOf,
  dayText,
  figures,
  initialStays,
  movedStay,
  nights,
  planPrice,
  rooms,
  roomStatus,
  saveStay,
  shift,
  stayIssue,
  today,
} from "../src/blocks/data/dispatchdesk-rooms-model.ts";

test("Night cards, floor occupancy and all worklists reconcile with the same reservation rows", () => {
  const stays = initialStays();
  const current = figures(stays, today);
  assert.equal(new Set(stays.map((stay) => stay.id)).size, stays.length);
  for (const s of stays) assert.equal(stayIssue(stays, s), "", s.name);
  assert.deepEqual(
    [current.inventory, current.sold.length, current.revenue, current.vacant],
    [14, 12, 3111, 2],
  );
  assert.equal(current.occupancy.toFixed(1), "85.7");
  assert.equal(Math.round(current.adr), 259);
  assert.equal(Math.round(current.revpar), 222);
  assert.deepEqual(
    [
      current.arrivals,
      current.pending,
      current.groups.Stayovers.length,
      current.departures,
      current.due,
      current.late,
    ],
    [9, 9, 2, 6, 6, 2],
  );
  assert.equal(current.groups.Arrivals.filter((s) => s.vip).length, 2);
  assert.equal(bill(current.groups.Arrivals[0]), 543);
  assert.equal(balance(current.groups.Arrivals[0]), 0);
  assert.equal(rooms.filter((r) => roomStatus(stays, r.id, today) === "Turnover").length, 4);
  assert.equal(roomStatus(stays, "302", today), "No show");
  const previous = figures(stays, shift(today, -1));
  assert.deepEqual(
    [previous.sold.length, Math.round(previous.adr), previous.arrivals, previous.departures],
    [9, 218, 1, 2],
  );
  const tomorrow = figures(stays, shift(today, 1));
  assert.deepEqual(
    [tomorrow.occupancy.toFixed(1), Math.round(tomorrow.adr), tomorrow.arrivals],
    ["78.6", 264, 1],
  );
});

test("Room intervals exclude departure nights and reject intersecting moves without mutating data", () => {
  const stays = initialStays();
  const guest = stays.find((s) => s.name === "Alex Wen");
  const next = stays.find((s) => s.name === "Ola Fox");
  assert.equal(guest.end, next.start);
  assert.equal(covers(guest, guest.end), false);
  assert.equal(conflict(stays, guest), undefined);
  const overlaps = movedStay(guest, "202", dateOf(today), dateOf(shift(today, 2)));
  assert.equal(conflict(stays, overlaps), next);
  const blocked = saveStay(stays, overlaps, "Stay moved");
  assert.match(blocked.error, /unavailable/);
  assert.equal(blocked.rows, stays);
  const adjacent = movedStay(guest, "203", dateOf(today), dateOf(shift(today, 2)));
  const saved = saveStay(stays, adjacent, "Stay moved");
  assert.equal(saved.error, "");
  assert.equal(guest.room, "202");
  const edited = saved.rows.find((s) => s.id === guest.id);
  assert.equal(edited.room, "203");
  assert.equal(nights(edited), 2);
  assert.equal(balance(edited), 241);
  assert.equal(edited.activity.at(-1), "Stay moved");
});

test("Signature confirmation is local, requires turnover and does not allow replay", () => {
  const stays = initialStays();
  const arrival = stays.find((s) => s.name === "Tara Cole");
  const leaving = stays.find((s) => s.name === "Ami Park");
  assert.match(
    changeStatus(stays, arrival, "Check In", today, true).error,
    /departing guest first/,
  );
  const result = changeStatus(stays, leaving, "Check Out", today);
  assert.equal(result.error, "");
  assert.equal(figures(result.rows, today).due, 5);
  assert.equal(roomStatus(result.rows, "201", today), "Arriving");
  assert.match(changeStatus(result.rows, arrival, "Check In", today).error, /test mark/);
  const checked = changeStatus(result.rows, arrival, "Check In", today, true);
  assert.equal(checked.error, "");
  assert.equal(figures(checked.rows, today).checkedIn, 1);
  assert.equal(figures(checked.rows, today).pending, 8);
  assert.equal(roomStatus(checked.rows, "201", today), "Occupied");
  assert.ok(changeStatus(checked.rows, arrival, "Check In", today, true).error);
  const active = checked.rows.find((s) => s.id === arrival.id);
  assert.deepEqual(Object.keys(active), Object.keys(arrival));
  assert.equal(active.activity.at(-1), "Check In");
  assert.ok(changeStatus(checked.rows, active, "Check Out", today).error);
});

test("A new reservation validates the guest, price, capacity, nights and blocked rooms", () => {
  const stays = initialStays();
  const incomplete = blankStay("BL-26-5001", today);
  assert.match(stayIssue(stays, incomplete), /Pick a room/);
  const draft = blankStay("BL-26-5001", today, "203");
  assert.match(stayIssue(stays, draft), /guest name/);
  const sample = { ...draft, name: "   Quinn Green   ", note: "  Cot  " };
  assert.match(stayIssue(stays, { ...sample, email: "not-an-address" }), /email/);
  assert.match(stayIssue(stays, { ...sample, price: 0 }), /nightly rate/);
  assert.match(stayIssue(stays, { ...sample, adults: 2, children: 1 }), /sleeps 2/);
  assert.match(stayIssue(stays, { ...sample, end: today }), /90 nights/);
  assert.match(stayIssue(stays, { ...sample, end: shift(today, 91) }), /90 nights/);
  assert.match(stayIssue(stays, { ...sample, room: "302" }), /unavailable/);
  assert.equal(planPrice("203", "Flexible"), 165);
  assert.equal(planPrice("203", "Corporate"), 149);
  const saved = saveStay(stays, sample, "Reservation created");
  assert.equal(saved.error, "");
  assert.equal(saved.rows.at(-1).name, "Quinn Green");
  assert.equal(saved.rows.at(-1).note, "Cot");
  assert.equal(figures(saved.rows, today).arrivals, 10);
  assert.equal(figures(saved.rows, today).vacant, 1);
});

test("Blocks take rooms out of inventory, then release them without charging any nights", () => {
  const stays = initialStays();
  const block = blankStay("BL-26-5002", today, "303", 2, true);
  assert.match(stayIssue(stays, block), /maintenance reason/);
  const saved = saveStay(stays, { ...block, name: "Pipework" }, "Maintenance scheduled");
  const totals = figures(saved.rows, today);
  assert.equal(totals.inventory, 13);
  assert.equal(totals.revenue, 3111);
  assert.equal(totals.arrivals, 9);
  assert.equal(roomStatus(saved.rows, "303", today), "Blocked");
  assert.equal(roomStatus(saved.rows, "303", shift(today, 2)), "Vacant");
  const released = changeStatus(saved.rows, saved.rows.at(-1), "Release Room", today);
  assert.deepEqual(released.rows, stays);
  assert.equal(
    stays.some((s) => s.name === "Pipework"),
    false,
  );
});

test("No-shows hold guaranteed nights until cancellation, and restoration checks resale", () => {
  const stays = initialStays();
  const missed = changeStatus(stays, stays[0], "No Show", today);
  assert.equal(roomStatus(missed.rows, "304", today), "No show");
  assert.equal(figures(missed.rows, today).sold.length, 12);
  assert.equal(figures(missed.rows, today).pending, 8);
  const cancelled = changeStatus(missed.rows, missed.rows[0], "Cancel Stay", today);
  assert.equal(figures(cancelled.rows, today).sold.length, 11);
  assert.equal(figures(cancelled.rows, today).arrivals, 8);
  const restored = changeStatus(cancelled.rows, cancelled.rows[0], "Restore Stay", today);
  assert.equal(roomStatus(restored.rows, "304", today), "Arriving");
  const rebooked = saveStay(
    cancelled.rows,
    { ...blankStay("BL-26-5003", today, "304"), name: "Rory Hall" },
    "Walk-in",
  );
  assert.equal(rebooked.error, "");
  assert.match(
    changeStatus(rebooked.rows, rebooked.rows[0], "Restore Stay", today).error,
    /unavailable/,
  );
});

test("Settle an unpaid folio before departure and recompute the credit on early checkout", () => {
  const stays = initialStays();
  const first = stays.find((s) => s.name === "Nia Hale");
  const edit = saveStay(stays, { ...first, price: 410 }, "Rate changed");
  const due = edit.rows.find((s) => s.id === first.id);
  assert.match(changeStatus(edit.rows, due, "Check Out", today).error, /Settle/);
  const settled = changeStatus(edit.rows, due, "Settle folio", today);
  const paid = settled.rows.find((s) => s.id === first.id);
  assert.equal(balance(paid), 0);
  const completed = changeStatus(settled.rows, paid, "Check Out", today);
  assert.equal(completed.error, "");
  const closed = completed.rows.find((s) => s.id === first.id);
  assert.equal(closed.paid, 820);
  assert.equal(balance(closed), 0);
  assert.equal(closed.activity.at(-2), "Credit adjusted by €410");
  assert.equal(closed.status, "Checked out");
  assert.equal(figures(completed.rows, today).groups.Stayovers.length, 1);
  assert.equal(figures(completed.rows, today).checkedOut, 1);
});

test("Calendar calculations preserve civil dates across daylight-saving changes", () => {
  for (const date of ["2026-03-07", "2026-10-24", "2026-10-31", "2026-12-31", "2028-02-28"]) {
    const stay = blankStay("date", date, "304", 2);
    assert.equal(nights(stay), 2);
    assert.equal(shift(stay.end, -2), date);
  }
  assert.equal(dayText(shift("2028-02-28", 1), "d MMM"), "29 Feb");
});
