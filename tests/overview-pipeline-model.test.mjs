import { test } from "node:test";
import assert from "node:assert/strict";
import {
  dealDays,
  dealIssue,
  newDeal,
  pipeline,
  pipelineMetrics,
  visibleDeals,
} from "../src/blocks/data/overview-pipeline-model.ts";

test("Pipeline combines stage filters with team, archive and favorite scope", () => {
  assert.equal(visibleDeals(pipeline, "", [], false, false).length, 15);
  assert.equal(visibleDeals(pipeline, "", [], true, false).length, 2);
  assert.deepEqual(
    visibleDeals(pipeline, " sana ", ["Proposal", "Negotiation"], true, false).map(
      (r) => r.account,
    ),
    ["Cedar Logistics"],
  );
  const rows = [{ ...pipeline[0], archived: true }, ...pipeline.slice(1)];
  assert.equal(visibleDeals(rows, "Arc Education", [], false, true).length, 1);
  assert.equal(visibleDeals(rows, "Arc Education", [], false, false).length, 0);
});

test("Cloning assigns a new ID and updates the forecast, archiving cancels it", () => {
  const base = { open: 42, total: 1940000, forecast: 612000 };
  assert.deepEqual(pipelineMetrics(pipeline), base);
  const copy = newDeal(pipeline, pipeline[0]);
  assert.equal(copy.favorite, false);
  assert.ok(!pipeline.some(({ id }) => id === copy.id));
  assert.deepEqual(pipelineMetrics([...pipeline, copy]), {
    open: 43,
    total: 1976000,
    forecast: 624240,
  });
  assert.deepEqual(pipelineMetrics([...pipeline, { ...copy, archived: true }]), base);
});

test("Pipeline windows stay calendar-based across DST and reject invalid numbers", () => {
  const row = newDeal(pipeline);
  assert.match(dealIssue(row), /account/);
  const draft = { ...row, account: "Atlas", start: "2026-11-01", close: "2026-11-02" };
  assert.equal(dealIssue(draft), "");
  assert.equal(dealDays(draft), 1);
  assert.equal(dealDays(pipeline[0]), 22);
  assert.match(dealIssue({ ...draft, close: "2026-01-01" }), /date/);
  for (const probability of [101, -3, NaN, 1.4])
    assert.match(dealIssue({ ...draft, probability }), /Probability/);
  for (const amount of [0, -3, Infinity, 1.4])
    assert.match(dealIssue({ ...draft, amount }), /dollar/);
});
