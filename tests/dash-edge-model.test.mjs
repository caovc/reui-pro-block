import assert from "node:assert/strict";
import test from "node:test";
import {
  edgeReport,
  loadTier,
  networkFlow,
  nodes,
} from "../src/blocks/application/dash-edge-model.ts";
import {
  defaultReport,
  rangePresets,
  reportEnd,
  reportStart,
} from "../src/blocks/application/dash-shared-range-model.ts";

test("load thresholds include 76 and 86 and preserve all 52 labelled nodes", () => {
  assert.deepEqual([75, 76, 85, 86].map(loadTier), ["Normal", "Warm", "Warm", "Critical"]);
  assert.equal(nodes.length, 52);
  assert.deepEqual(
    nodes.filter(({ state }) => state === "Critical").map(({ name }) => name),
    ["N11", "N24"],
  );
  assert.deepEqual(
    nodes.filter(({ state }) => state === "Warm").map(({ name }) => name),
    ["N26", "N29"],
  );
});

test("network ranges cover inclusive calendar dates and compare against an equal preceding window", () => {
  const report = networkFlow(defaultReport);
  assert.equal(report.rows.length, 30);
  assert.equal(report.rows[0].date, "2026-05-12");
  assert.equal(report.rows.at(-1).date, "2026-06-10");
  assert.equal(report.change.toFixed(1), "5.3");
  const all = networkFlow({ from: reportStart, to: reportEnd });
  assert.equal(new Set(all.rows.map((row) => row.name)).size, all.rows.length);
  for (const [, range] of rangePresets(reportEnd)) {
    const next = networkFlow(range);
    const csv = edgeReport(next.rows);
    assert.equal(
      csv.reduce((sum, row) => sum + row.Total, 0),
      next.total,
    );
    assert.equal(csv[0]["Period start"], next.rows[0].date);
    assert.ok(Number.isFinite(next.change));
  }
  assert.throws(() => networkFlow({ from: reportEnd, to: reportStart }), RangeError);
});

test("a single day expands to 24 samples that reconcile with both streams in the daily chart", () => {
  const today = networkFlow({ from: reportEnd, to: reportEnd });
  const report = networkFlow(defaultReport);
  assert.equal(today.hourly, true);
  assert.equal(today.rows.length, 24);
  assert.equal(today.rows.at(-1).name, "23:00");
  for (const key of ["api", "webhooks"])
    assert.equal(
      today.rows.reduce((sum, row) => sum + row[key], 0),
      report.rows.at(-1)[key],
    );
  const prior = networkFlow(rangePresets(reportEnd).find(([name]) => name === "Yesterday")[1]);
  assert.equal(today.change, (100 * (today.total - prior.total)) / prior.total);
});
