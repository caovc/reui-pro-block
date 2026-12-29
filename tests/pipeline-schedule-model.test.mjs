import assert from "node:assert/strict";
import { test } from "node:test";
import { startPipeline } from "../src/blocks/data/pipeline-workspace-data.ts";
import {
  abbreviated,
  pipelineSummary,
  splitDeals,
  visiblePipeline,
} from "../src/blocks/data/pipeline-workspace-model.ts";
import {
  barFor,
  calendarEntries,
  instant,
  isoDay,
  moveBar,
  newCalendarDates,
  shiftedEntry,
} from "../src/blocks/data/pipeline-schedule-model.ts";
const rows = startPipeline(false);
test("The calendar joins 48 close dates and each open activity with one stable key per entry", () => {
  const entries = calendarEntries(rows, "Stage");
  assert.equal(entries.filter((entry) => entry.data.kind === "close").length, 48);
  assert.equal(entries.filter((entry) => entry.data.kind === "task").length, 32);
  assert.equal(new Set(entries.map((entry) => entry.id)).size, entries.length);
  assert.ok(entries.every((entry) => entry.start < entry.end));
  const review = entries.find(
    (entry) => entry.data.row.next === "Legal redlines" && entry.data.kind === "task",
  );
  assert.deepEqual(
    [review.allDay, isoDay(review.start), isoDay(review.end)],
    [true, "2026-07-20", "2026-07-25"],
  );
  const moved = shiftedEntry(review.data, instant("2026-08-17"), instant("2026-08-22"), true);
  assert.deepEqual(
    [moved.minutes, moved.close, moved.due],
    [7200, review.data.row.close, "2026-08-17"],
  );
});
test("Only the selected date changes when rescheduling close and task entries", () => {
  const row = rows[0];
  const [close, task] = calendarEntries([row], "None");
  assert.deepEqual(
    [close.id, close.allDay, isoDay(close.end)],
    ["close-" + row.id, true, "2026-10-01"],
  );
  assert.equal(task.start.toISOString(), "2026-07-14T14:00:00.000Z");
  const moved = shiftedEntry(close.data, instant("2026-10-05"), instant("2026-10-06"), true);
  assert.deepEqual([moved.close, moved.original, moved.due], ["2026-10-05", "2026-09-30", row.due]);
  assert.equal(shiftedEntry(close.data, instant("2026-01-01"), instant("2026-01-02"), true), row);
  const locked = rows.find((r) => r.locked);
  const [item] = calendarEntries([locked], "Stage");
  assert.equal(item.readOnly, true);
  assert.equal(shiftedEntry(item.data, instant("2026-09-01"), instant("2026-09-02"), true), locked);
});
test("Exclusive Gantt bar ends round-trip to their inclusive close dates", () => {
  const row = rows[0];
  const bar = barFor(row, "Priority");
  assert.equal(bar.progress, 20);
  assert.deepEqual([isoDay(bar.start), isoDay(bar.end)], ["2026-07-02", "2026-10-01"]);
  const shifted = moveBar(row, instant("2026-07-09"), instant("2026-10-08"));
  assert.deepEqual(
    [shifted.opened, shifted.close, shifted.original],
    ["2026-07-09", "2026-10-07", "2026-09-30"],
  );
  assert.equal(moveBar(row, bar.end, bar.start), row);
  const locked = rows.find((r) => r.locked);
  assert.equal(moveBar(locked, bar.start, bar.end), locked);
  assert.deepEqual(newCalendarDates(instant("2026-07-10")), {
    opened: "2026-05-26",
    close: "2026-07-10",
  });
  assert.deepEqual(newCalendarDates(instant("2026-08-01")), {
    opened: "2026-07-13",
    close: "2026-08-01",
  });
});
test("Forecast filtering follows the visible bucket for locked deals", () => {
  const results = visiblePipeline(
    rows,
    "",
    {
      type: "group",
      combinator: "and",
      rules: [{ type: "rule", path: ["forecast"], operator: "is", value: "Closed Won" }],
    },
    [],
    [],
  );
  assert.deepEqual(results, splitDeals(rows, "Stage")["Closed Won"]);
  const totals = pipelineSummary(rows);
  assert.deepEqual([abbreviated(totals.amount), abbreviated(totals.weighted)], ["$1.43M", "$727K"]);
});
