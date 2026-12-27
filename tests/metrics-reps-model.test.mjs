import assert from "node:assert/strict";
import test from "node:test";
import {
  performance,
  quarters,
  salesIndicators,
  scheduleIssue,
  salesActivity,
} from "../src/blocks/application/metrics-reps-model.ts";

test("sales dashboards and quarterly reports share the same values and signs", () => {
  const report = performance["Q3 - 2024"];
  assert.deepEqual(
    salesIndicators(report).map((item) => [item.name, item.value, item.trend]),
    [
      ["Deals Closed", "27", 12],
      ["Revenue", "$182.4k", 6],
      ["Conversion", "72%", -3],
    ],
  );
  const booking = { topic: "Renewals", day: "2024-07-01", time: "10:00" };
  assert.equal(salesActivity(report, [booking])[0].text, "Renewals · 10:00");
  assert.equal(salesActivity(report, [booking])[0].when, "Jul 1");
  assert.equal(salesActivity(report, []).length, 3);
});

test("follow-ups enforce calendar quarter, valid dates, time slots, topic and conflicts", () => {
  const quarter = "Q3 - 2024";
  const entry = { day: "2024-07-01", time: "10:00", topic: "Pipeline" };
  for (const q of quarters)
    assert.equal(scheduleIssue(q, { ...entry, day: performance[q].start }, []), "");
  assert.equal(scheduleIssue(quarter, entry, []), "");
  assert.equal(scheduleIssue(quarter, { ...entry, day: "2024-09-30" }, []), "");
  for (const day of ["", "bad", "2024-06-30", "2024-10-01", "2024-09-31", "2025-07-01"])
    assert.match(scheduleIssue(quarter, { ...entry, day }, []), /date/);
  assert.match(scheduleIssue(quarter, { ...entry, time: "10:30" }, []), /time/);
  assert.match(scheduleIssue(quarter, { ...entry, topic: "  " }, []), /topic/);
  assert.match(scheduleIssue(quarter, entry, [entry]), /already/);
  assert.equal(scheduleIssue(quarter, { ...entry, time: "11:00" }, [entry]), "");
});
