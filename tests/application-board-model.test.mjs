import assert from "node:assert/strict";
import {
  checklistIssue,
  completedPercent,
  featureVote,
  responseTime,
  utcMinute,
} from "../src/blocks/application/board-signals.ts";
import { test } from "node:test";
import {
  addStage,
  allCards,
  choice,
  commitOrder,
  dayFromNow,
  daysLeft,
  draftCard,
  foldLane,
  historyFor,
  initialBoard,
  locate,
  nextCardId,
  quantity,
  record,
  removeCard,
  rewind,
  saveCard,
  shiftCard,
  shiftColumn,
  validateCard,
  visibleCards,
} from "../src/blocks/application/board-model.ts";

function board() {
  return initialBoard(
    [
      {
        name: "Queue",
        tone: "slate",
        cards: [
          { title: "One", owner: "Lee", severity: "P1" },
          { title: "Two", owner: "Mila", severity: "P2" },
          { title: "Three", owner: "Lee", severity: "P1" },
        ],
      },
      {
        name: "Review",
        tone: "amber",
        cards: [
          { title: "Four", owner: "Bo", severity: "P2" },
          { title: "Five", owner: "Lee", severity: "P1" },
        ],
      },
      { name: "Ready", tone: "green", folded: true, cards: [] },
    ],
    "TASK",
  );
}
const titles = (state, lane) => state.columns["lane-" + lane].map((item) => item.title);
const high = (state) =>
  visibleCards(state, { query: "LEE", choice: "P1", owner: "Lee" }, "severity");

test("Filtered drag merges preserve the unshown records and reject malformed previews", () => {
  const start = board();
  const before = high(start);
  const after = {
    ...before,
    "lane-1": before["lane-1"].slice(1),
    "lane-2": [...before["lane-2"], before["lane-1"][0]],
  };
  const moved = commitOrder(start, before, after);
  assert.deepEqual(titles(moved, 1), ["Three", "Two"]);
  assert.deepEqual(titles(moved, 2), ["Four", "Five", "One"]);
  assert.deepEqual(titles(start, 1), ["One", "Two", "Three"]);
  assert.equal(commitOrder(start, before, before), start);
  assert.equal(commitOrder(start, before, { ...after, "lane-2": [] }), start);
  assert.equal(commitOrder(start, before, { ...after, "lane-3": [before["lane-1"][0]] }), start);
  assert.equal(commitOrder(start, before, { ...after, extra: [] }), start);
});

test("Keyboard moves follow visible slots and reopen a collapsed destination", () => {
  const start = board();
  const swapped = shiftCard(start, high(start), "TASK-703", "ArrowUp");
  assert.deepEqual(titles(swapped, 1), ["Three", "Two", "One"]);
  assert.equal(shiftCard(swapped, high(swapped), "TASK-703", "ArrowLeft"), swapped);
  const moved = shiftCard(swapped, high(swapped), "TASK-705", "ArrowRight");
  assert.deepEqual(moved.folded, []);
  assert.deepEqual(titles(moved, 3), ["Five"]);
  assert.deepEqual(titles(moved, 2), ["Four"]);
  assert.equal(locate(moved.columns, "TASK-705").lane, "lane-3");
  const shifted = shiftColumn(moved, "lane-2", -1);
  assert.deepEqual(Object.keys(shifted.columns), ["lane-2", "lane-1", "lane-3"]);
  assert.equal(shiftColumn(shifted, "lane-2", -1), shifted);
});

test("Undo and redo cover create, edit, move, deletion, and adding a stage", () => {
  const first = board();
  const next = addStage(first, "Pending");
  assert.equal(addStage(next, "  PENDING  "), next);
  assert.equal(addStage(next, " "), next);
  const item = { id: nextCardId(next, "TASK"), title: "Six", severity: "P2", owner: "Lee" };
  let history = record(historyFor(first), next);
  history = record(history, saveCard(next, "lane-4", item));
  const saved = saveCard(history.current, "lane-3", { ...item, title: "Sixth" });
  history = record(history, saved);
  history = record(history, removeCard(saved, item.id));
  assert.equal(locate(history.current.columns, item.id), undefined);
  assert.deepEqual(titles(rewind(history).current, 3), ["Sixth"]);
  assert.deepEqual(titles(rewind(rewind(history)).current, 4), ["Six"]);
  assert.equal(rewind(rewind(history), true).current, history.current);
  const other = record(rewind(history), foldLane(saved, "lane-1", true));
  assert.equal(other.future.length, 0);
  assert.deepEqual(visibleCards(first, allCards, "severity"), first.columns);
});

test("Card inputs reject blank names, out-of-range progress and invalid choices", () => {
  const fields = [
    quantity("progress", "Progress", 0, 100),
    choice("priority", "Priority", ["P1", "P2"]),
  ];
  const card = draftCard(fields, "TASK-01");
  assert.equal(validateCard(card, fields).key, "title");
  card.title = "Demo";
  assert.equal(validateCard(card, fields), null);
  for (const value of ["-1", "101", "0.5", "NaN", ""]) {
    assert.equal(validateCard({ ...card, progress: value }, fields).key, "progress");
  }
  assert.equal(validateCard({ ...card, priority: "Expired" }, fields).key, "priority");
});

test("Relative dates agree across leap days and year boundaries in UTC", () => {
  const now = Date.parse("2024-03-01T23:59:59Z");
  assert.equal(dayFromNow(-1, now), "2024-02-29");
  for (const delta of [-400, -3, 0, 4, 365]) {
    assert.equal(daysLeft(dayFromNow(delta, now), now), delta);
  }
});

test("Roadmap votes are reversible without touching a monthly trend", () => {
  const item = { title: "Preview", votes: "52", trend: "12" };
  const added = { ...item, ...featureVote(item) };
  assert.deepEqual(added, { ...item, votes: "53", voted: "yes" });
  assert.deepEqual(featureVote(added), { votes: "52", voted: "no" });
  assert.equal(featureVote({ ...added, votes: "0" }).votes, "0");
});

test("Release checks reject impossible totals and round partial progress", () => {
  assert.equal(checklistIssue({ done: "2", total: "1" }).key, "done");
  assert.equal(checklistIssue({ done: "3", total: "3" }), null);
  assert.equal(completedPercent("1", "3"), 33);
  assert.equal(completedPercent("2", "3"), 67);
  assert.equal(completedPercent("3", "3"), 100);
  assert.equal(completedPercent("1", "0"), 0);
});

test("Escalation deadlines use UTC and status-aware SLA chips", () => {
  const now = Date.parse("2026-12-31T23:55:00Z");
  const target = utcMinute(185, now);
  assert.equal(target, "2027-01-01T03:00");
  assert.deepEqual(responseTime(target, "New", now), { label: "3h 05m", tone: "blue" });
  assert.equal(responseTime(target, "Waiting Customer", now).label, "Paused");
  assert.equal(responseTime(target, "Resolved", now).label, "Resolved");
  assert.equal(responseTime(target, "SLA Risk", now).tone, "rose");
  assert.equal(responseTime(target, "New", now + 185 * 60000).label, "Overdue");
  assert.equal(responseTime(target, "New", now + 151 * 60000).label, "34m");
});
