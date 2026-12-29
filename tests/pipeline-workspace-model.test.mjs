import { test } from "node:test";
import assert from "node:assert/strict";
import { startPipeline, blankDeal } from "../src/blocks/data/pipeline-workspace-data.ts";
import {
  changeClose,
  changeTask,
  checkOpportunity,
  dealsSummary,
  duplicate,
  moveVisible,
  pipelineSummary,
  relocate,
  signals,
  signalsFor,
  splitDeals,
  undoRows,
  visiblePipeline,
  writeRows,
} from "../src/blocks/data/pipeline-workspace-model.ts";
test("CRM 7 derives linked account totals and collapsible lanes from one set of 48 deals", () => {
  const rows = startPipeline(false);
  assert.equal(rows.length, 48);
  assert.equal(new Set(rows.map((row) => row.id)).size, 48);
  assert.equal(Object.keys(splitDeals(rows, "Account")).length, 12);
  const { amount, weighted, overdue } = pipelineSummary(rows);
  assert.deepEqual(
    { amount, weighted, overdue },
    { amount: 1431360, weighted: 726612, overdue: 2 },
  );
  const account = pipelineSummary(splitDeals(rows, "Account")["Brightwave Media"]);
  assert.deepEqual(
    [account.amount, account.confidence, account.earliest],
    [84600, 60, "2026-07-31"],
  );
  assert.deepEqual(
    Object.values(splitDeals(rows, "Stage")).map((values) => values.length),
    [10, 9, 8, 8, 8, 5],
  );
});
test("CRM 8 excludes later deals from the call, not its owner table", () => {
  const rows = startPipeline(true);
  assert.equal(rows.length, 23);
  assert.equal(new Set(rows.map((row) => row.id)).size, 23);
  assert.deepEqual(dealsSummary(rows), {
    won: 34200,
    commit: 369600,
    best: 381000,
    called: 403800,
    pipeline: 247200,
    gap: 196200,
    percent: 67,
    pace: 78261,
  });
  assert.deepEqual(
    signals.map((key) => rows.filter((row) => signalsFor(row).includes(key)).length),
    [4, 2, 3, 3],
  );
  const late = rows.find((r) => r.title === "Warehouse module");
  const moved = relocate(late, "Forecast", "Commit");
  assert.equal(dealsSummary([moved]).called, 0);
  assert.equal(dealsSummary([changeClose(moved, "2026-09-30")]).called, 18000);
});
test("A filtered move, date edit and activity shift retain hidden records and undo in reverse", () => {
  const all = startPipeline(false),
    row = all[0],
    second = all[1];
  const projected = moveVisible(all, "Stage", { Discovery: [second, row] }, row.id);
  assert.equal(projected[1].stage, "Discovery");
  assert.equal(projected[1].confidence, 35);
  assert.equal(projected[2], all[2]);
  const h = { rows: all, undo: [] };
  const a = writeRows(h, projected);
  const shifted = changeClose(projected[1], "2026-10-01");
  assert.equal(shifted.original, "2026-09-30");
  const b = writeRows(
    a,
    projected.map((item) => (item.id === row.id ? shifted : item)),
  );
  assert.equal(undoRows(b).rows, a.rows);
  assert.equal(undoRows(undoRows(b)).rows, all);
  const task = changeTask(
    shifted,
    new Date("2026-07-17T01:30:00Z"),
    new Date("2026-07-17T02:15:00Z"),
    false,
  );
  assert.deepEqual(
    [task.due, task.time, task.minutes, task.close],
    ["2026-07-17", "01:30", 45, "2026-10-01"],
  );
  assert.equal(changeClose(task, "2026-01-01"), task);
});
test("Locked finance records and invalid schedule edits stay out of writes", () => {
  const rows = startPipeline(false),
    locked = rows.find((row) => row.locked);
  assert.equal(relocate(locked, "Stage", "Negotiation"), locked);
  assert.equal(changeClose(locked, "2026-10-30"), locked);
  assert.equal(duplicate(locked, "demo").locked, false);
  assert.equal(checkOpportunity(duplicate(locked, "demo")), "");
  assert.ok(checkOpportunity(blankDeal("empty")));
  const selected = visiblePipeline(
    rows,
    "brightwave",
    {
      type: "group",
      combinator: "and",
      rules: [{ type: "rule", path: ["stage"], operator: "is", value: "Qualified" }],
    },
    [],
    [],
  );
  assert.deepEqual(
    selected.map((row) => row.title),
    ["Media team, 20 seats"],
  );
});
