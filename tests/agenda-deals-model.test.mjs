import assert from "node:assert/strict";
import test from "node:test";
import { seedDeals } from "../src/blocks/application/agenda-deals-data.ts";
import {
  categories,
  dealDay,
  dealHours,
  moveDeal,
  owners,
  reviewSummary,
  saveDeal,
  startDeal,
  visibleDeals,
} from "../src/blocks/application/agenda-deals-model.ts";
import { dateKey, monthDate } from "../src/blocks/application/agenda-model.ts";

test("deal categories and owner filters intersect, including days with no matches", () => {
  const items = seedDeals();
  const types = categories.map(({ id }) => id);
  const people = owners.map(({ id }) => id);
  assert.equal(items.length, 14);
  assert.equal(visibleDeals(items, types, people).length, 14);
  assert.equal(items.filter((item) => dateKey(item.start) === dateKey(dealDay)).length, 3);
  assert.deepEqual(
    visibleDeals(items, ["Compliance"], ["noah"]).map((item) => item.id),
    ["funding"],
  );
  assert.deepEqual(visibleDeals(items, [], people), []);
  assert.deepEqual(visibleDeals(items, types, []), []);
  for (const item of items)
    assert.equal(saveDeal(startDeal(dealDay, undefined, item), item).error, undefined);
});

test("deal review evidence survives edits and moves independently of the contractual due date", () => {
  const items = seedDeals();
  const closing = items.find((item) => item.id === "term-loan");
  const evidence = closing.data.review;
  assert.deepEqual(reviewSummary(evidence), {
    total: 8,
    complete: 7,
    pending: 1,
    failed: 0,
    status: "In progress",
  });
  const insurance = items.find((item) => item.id === "insurance");
  assert.deepEqual(reviewSummary(insurance.data.review), {
    total: 9,
    complete: 4,
    pending: 4,
    failed: 1,
    status: "Needs review",
  });
  const draft = startDeal(dealDay, undefined, closing);
  assert.equal("review" in draft, false);
  assert.equal(draft.startDate, draft.endDate);
  const saved = saveDeal({ ...draft, category: "Call", stage: "Servicing" }, closing).item;
  assert.equal(saved.color, categories.find((item) => item.id === "Call").color);
  assert.equal(saved.data.review, evidence);
  assert.equal(dateKey(saved.end), "2026-01-13");
  const update = { event: closing, start: monthDate(1, 23), end: monthDate(1, 24), allDay: true };
  const moved = moveDeal(items, update);
  assert.equal(moved.data.dueDate, "2026-01-12");
  assert.equal(moved.data.review, evidence);
  assert.equal(moveDeal(items, { ...update, end: monthDate(1, 24, 1) }), null);
  assert.equal(dateKey(closing.start), "2026-01-12");
});

test("new deal validates inputs and never copies a seeded review or check count", () => {
  const draft = startDeal(dealDay);
  assert.equal(draft.from, "09:00");
  assert.equal(draft.to, "10:00");
  assert.equal(draft.dueDate, dateKey(dealDay));
  assert.match(saveDeal(draft).error, /title/);
  const item = { ...draft, title: "  Diligence  ", reference: "  BR-003  " };
  for (const changes of [
    { ownerId: "missing" },
    { category: "Invalid" },
    { priority: "24" },
    { counterparty: "" },
    { workstream: "Other" },
    { dueDate: "2026-02-29" },
    { to: "09:00" },
    { note: "a".repeat(2001) },
  ])
    assert.ok(saveDeal({ ...item, ...changes }).error);
  const saved = saveDeal(item).item;
  assert.equal(saved.title, "Diligence");
  assert.equal(saved.data.reference, "BR-003");
  assert.equal(saved.data.review, undefined);
  assert.equal(reviewSummary(saved.data.review).total, 0);
});

test("time grid expands for either side of working hours, including overnight across a month", () => {
  const rows = seedDeals();
  const item = rows.find((row) => !row.allDay);
  assert.deepEqual(dealHours(rows), { startHour: 8, endHour: 20 });
  assert.deepEqual(
    dealHours([{ ...item, start: monthDate(1, 15, 6), end: monthDate(1, 15, 22, 15) }]),
    { startHour: 6, endHour: 23 },
  );
  assert.deepEqual(dealHours([{ ...item, start: monthDate(1, 31, 22), end: monthDate(2, 1, 4) }]), {
    startHour: 0,
    endHour: 24,
  });
});
