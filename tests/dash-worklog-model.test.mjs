import test from "node:test";
import assert from "node:assert/strict";
import {
  duration,
  emptyFilters,
  firstWeek,
  logKey,
  seedLedger,
  toEntry,
  weekDays,
  weekRows,
  weekText,
  workMatches,
  workReport,
} from "../src/blocks/application/dash-worklog-model.ts";

test("Worklog rows agree with the week, targets and billing categories", () => {
  const days = weekDays(firstWeek);
  const rows = weekRows(days, seedLedger());
  assert.equal(weekText(firstWeek), "Mar 23 - 29");
  assert.deepEqual(
    rows.map((row) => row.percent),
    [92, 99, 73, 91, 103, 86, 93, 81, 90],
  );
  assert.deepEqual(
    rows.slice(0, 5).map((row) => duration(row.minutes)),
    ["29h 30m", "39h 30m", "22h", "29h", "36h"],
  );
  assert.equal(rows[0].billable, 24 * 60);
  assert.equal(rows[4].billable, 36 * 60);
  assert.equal(rows[4].targetBand, "Over target");
  assert.equal(rows[2].billingBand, "Mixed");
  assert.equal(rows[6].entries[5].kind, "Support");
});

test("Team, search, target and billable filters intersect across the full grid", () => {
  const days = weekDays(firstWeek);
  const rows = weekRows(days, seedLedger());
  const filters = {
    ...emptyFilters,
    query: "ENGINEER owen",
    team: "Product",
    target: "On target",
    billing: "Mostly billable",
  };
  const result = rows.filter((row) => workMatches(row, filters));
  assert.equal(result.length, 1);
  assert.equal(result[0].id, 7);
  assert.equal(workMatches(result[0], { ...filters, team: "Support" }), false);
  const exportRows = workReport(days, result);
  assert.equal(exportRows.length, 7);
  assert.equal(exportRows[5].Hours, 2);
  assert.equal(exportRows[6].Type, "Off");
  assert.equal(exportRows[6].Date, "2026-03-29");
});

test("A new entry only affects the selected local date and teammate", () => {
  const ledger = seedLedger();
  const next = weekDays(new Date(2026, 3, 2));
  assert.equal(next[0].key, "2026-03-30");
  assert.equal(weekText(new Date(2026, 3, 2)), "Mar 30 - Apr 5");
  assert.equal(weekDays(new Date(2027, 0, 1))[0].key, "2026-12-28");
  assert.equal(
    weekRows(next, ledger).every((item) => !item.minutes && !item.billingBand),
    true,
  );
  const key = logKey(1, next[0]);
  const updated = { ...ledger, [key]: toEntry(1.25, "Internal", "  Design review ") };
  const [lead, other] = weekRows(next, updated);
  assert.equal(lead.minutes, 75);
  assert.equal(lead.billingBand, "Internal only");
  assert.equal(other.minutes, 0);
  assert.equal(weekRows(weekDays(firstWeek), updated)[0].minutes, 1770);
  const replacement = { ...updated, [key]: toEntry(2, "Client", "Revised") };
  assert.equal(weekRows(next, replacement)[0].minutes, 120);
  assert.equal(workReport(next, [lead])[0].Note, "Design review");
});

test("Duration validation enforces positive quarter-hours and a single 24-hour day", () => {
  for (const hours of [null, 0, -1, 1.1, 24.25, NaN, Infinity]) {
    assert.equal(toEntry(hours, "Client", "Test"), undefined);
  }
  assert.equal(duration(toEntry(0.25, "Client", "Test").minutes), "15m");
  assert.equal(toEntry(24, "Support", "").minutes, 1440);
  assert.equal(toEntry(1, "Untracked", ""), undefined);
  assert.equal(toEntry(1, "Client", "a".repeat(181)), undefined);
});
