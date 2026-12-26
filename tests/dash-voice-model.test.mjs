import assert from "node:assert/strict";
import test from "node:test";
import {
  analyzeCalls,
  callReport,
  callSample,
  defaultFilters,
  displayMetric,
  measure,
  metrics,
  periods,
} from "../src/blocks/application/dash-voice-model.ts";

const sample = callSample();
const run = (update = {}) => analyzeCalls(sample, { ...defaultFilters, ...update });
test("hourly call sample reconciles public metrics, agent volume, extremes and date labels", () => {
  const { total, buckets, ranked } = run();
  assert.equal(sample.length, 28 * 24 * 7);
  assert.deepEqual(
    metrics.map((key) => displayMetric(measure(total, key), key)),
    ["482,032", "2:55", "207,732", "0.43", "$46,342", "$0.096"],
  );
  assert.equal(buckets[0].label, "18 Aug");
  assert.equal(buckets.at(-1).label, "24 Aug");
  const calls = buckets.map((row) => row.total.calls);
  assert.equal(Math.min(...calls), 43457);
  assert.equal(Math.max(...calls), 81036);
  assert.equal(ranked[0].total.calls, 190241);
  assert.equal(
    ranked.reduce((sum, row) => sum + row.total.calls, 0),
    total.calls,
  );
  assert.ok(Math.abs(ranked.reduce((sum, row) => sum + row.share, 0) - 1) < 1e-10);
});

test("hourly, daily and weekly reports conserve call counts, seconds and both monetary amounts", () => {
  for (const [i, period] of periods.entries()) {
    const count = [7, 14, 28][i];
    const { total } = run({ period });
    for (const [interval, length] of [
      ["Hourly", count * 24],
      ["Daily", count],
      ["Weekly", count / 7],
    ]) {
      const report = run({ period, interval });
      assert.equal(report.buckets.length, length);
      assert.equal(new Set(report.buckets.map(({ start }) => start)).size, length);
      for (const key of Object.keys(total))
        assert.equal(
          report.buckets.reduce((sum, row) => sum + row.total[key], 0),
          total[key],
        );
      const csv = callReport(report.buckets);
      assert.equal(
        csv.reduce((sum, row) => sum + row.Calls, 0),
        total.calls,
      );
      assert.equal(
        csv.reduce((sum, row) => sum + Math.round(row["LLM cost (USD)"] * 100), 0),
        total.llmCents,
      );
    }
  }
});

test("scope, weekdays and hours partition records before computing weighted averages", () => {
  const all = run().total;
  for (const [field, a, b] of [
    ["scope", "Support", "Sales"],
    ["hours", "Business Hours", "After Hours"],
    ["days", "Weekdays", "Weekends"],
  ]) {
    const first = run({ [field]: a }).total;
    const second = run({ [field]: b }).total;
    for (const key of Object.keys(all)) assert.equal(first[key] + second[key], all[key]);
  }
  const partial = run({
    period: "Last 14 days",
    interval: "Hourly",
    hours: "Business Hours",
    days: "Weekdays",
    scope: "Support",
  });
  assert.equal(partial.buckets.length, 90);
  assert.equal(partial.total.calls, 288438);
  assert.ok(partial.ranked.every((row) => row.scope === "Support"));
  assert.equal(
    measure(partial.total, "Avg. duration"),
    partial.total.seconds / partial.total.calls,
  );
  assert.equal(
    measure(partial.total, "Avg. cost per call"),
    partial.total.creditCents / (partial.total.calls * 100),
  );
});
