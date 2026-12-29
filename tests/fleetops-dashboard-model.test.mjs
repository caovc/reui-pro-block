import test from "node:test";
import assert from "node:assert/strict";
import {
  routingRules,
  routeTime,
  routingPeriods,
  tokenSeries,
  latencyLabel,
  exportRule,
} from "../src/blocks/data/fleetops-routing-model.ts";
import {
  costActivity,
  costExport,
  costPeriods,
  costState,
  costSubset,
  costViews,
  spendPace,
} from "../src/blocks/data/fleetops-cost-model.ts";
import {
  agentError,
  changeRun,
  filterRuns,
  initialRuns,
  loadRunView,
  newRun,
  runExport,
  runThroughput,
  shareRunView,
  throughputPeriods,
} from "../src/blocks/data/fleetops-runs-model.ts";
import {
  caseExport,
  evaluationCases,
  evaluationReport,
  nightlySummary,
} from "../src/blocks/data/fleetops-evaluation-model.ts";
import {
  defaultReport,
  rangePresets,
  reportEnd,
} from "../src/blocks/application/dash-shared-range-model.ts";

test("Refreshing provider latency leaves rule identities, assignment and token totals unchanged", () => {
  const initial = routingRules(0);
  const refreshed = routingRules(1);
  assert.equal(new Set(initial.map((item) => item.id)).size, 7);
  assert.equal(initial.filter((item) => item.status === "Blocked").length, 1);
  assert.deepEqual(
    initial.map((item) => item.id),
    refreshed.map((item) => item.id),
  );
  assert.notEqual(initial[0].latency, refreshed[0].latency);
  assert.equal(latencyLabel(2160), "2.2s");
  assert.equal(latencyLabel(710), "710ms");
  assert.equal(routeTime(1), "09:46");
  assert.equal(routeTime(855), "00:00");
  assert.equal(exportRule(refreshed[0]).Tokens, initial[0].tokens);
  assert.equal(exportRule(initial[0]).Reference, "ROUTE-510");
});
test("Each activity window has independent plots and lower volumes of blocked calls", () => {
  const series = routingPeriods.map(tokenSeries);
  assert.equal(new Set(series.map((plot) => plot[0].label)).size, 3);
  for (const points of series) {
    assert.equal(points.length, 7);
    for (const point of points) {
      assert.ok(point.input > point.output && point.output > point.blocked && point.blocked >= 0);
    }
  }
});
test("Provider totals exclude overlapping prompt and policy entries in every chart period", () => {
  for (const period of costPeriods) {
    const costs = spendPace(period);
    assert.equal(costs.routes.length, 5);
    assert.equal(
      costs.spend,
      costs.routes.reduce((sum, item) => sum + item.spend, 0),
    );
    assert.equal(costs.unit, costs.spend / costs.millions);
    assert.deepEqual(
      [costs.rows.at(-1).budget, costs.rows.at(-1).spend],
      [costs.limit, costs.spend],
    );
    assert.equal(costs.percent, Math.round((100 * costs.spend) / costs.limit));
    for (let i = 1; i < costs.rows.length; i++)
      assert.ok(costs.rows[i].spend > costs.rows[i - 1].spend);
  }
  const month = spendPace(costPeriods[1]);
  assert.deepEqual([month.spend, month.millions, month.percent], [186000, 64000, 82]);
});
test("Budget thresholds, filtered totals and CSV mute status reflect every spend target", () => {
  const records = costActivity(costPeriods[1]);
  assert.equal(new Set(records.map((item) => item.id)).size, 20);
  assert.deepEqual(
    costViews.map((view) => costSubset(records, view).length),
    [20, 11, 7, 9],
  );
  assert.equal(records.filter((item) => item.state === "Over Budget").length, 3);
  assert.deepEqual(
    [79, 80, 100, 101].map((value) => costState(value, 100)),
    ["Within Budget", "Nearing Cap", "Nearing Cap", "Over Budget"],
  );
  assert.equal(costExport(records[0], true).Alerts, "Muted");
  assert.equal(costExport(records[0], false).Spend, 68200);
  assert.equal(costExport(records[0], false)["USD per 1M"], "6.82");
});
test("The local run queue validates names and assigns a distinct ID without deployment", () => {
  const records = initialRuns();
  assert.equal(records.length, 8);
  assert.ok(agentError(" ", records));
  assert.ok(agentError("a".repeat(49), records));
  assert.ok(agentError(" risk SCREENER  ", records));
  assert.throws(() => newRun("Sample", "Unknown", records));
  const run = newRun("  Topic reviewer ", "Staging", records);
  assert.equal(run.agent, "Topic reviewer");
  assert.equal(run.id, "RUN-6822");
  assert.equal(run.status, "Queued");
  assert.notEqual(newRun("A second", "Production", [run, ...records]).id, run.id);
  assert.equal(records.length, 8);
});
test("Held runs may resume or retry and completed records cannot be put on hold", () => {
  const [first, , , , done] = initialRuns();
  const held = changeRun(first, "hold");
  assert.equal(runExport(held).Paused, "Yes");
  assert.equal(held.status, "Waiting");
  assert.equal(changeRun(held, "resume").status, "Running");
  const retry = changeRun(held, "retry");
  assert.deepEqual(
    [retry.status, retry.held, retry.attempts, retry.seconds, retry.age],
    ["Running", false, 2, 0, 0],
  );
  assert.equal(changeRun(done, "hold"), done);
  assert.equal(first.status, "Failed");
});
test("Shared links retain the selected primitive, route and filter view without serializing run records", () => {
  const href =
    "https://example.invalid/base/?style=sera#/preview/solutions/agents/solution-agents-1?preset=test";
  const view = { period: "Last 7 Days", range: "Last 12 hours", status: "Failed", query: "RISK" };
  const link = shareRunView(href, view);
  assert.equal(new URL(link).hash, new URL(href).hash);
  assert.equal(new URL(link).searchParams.get("style"), "sera");
  assert.deepEqual(loadRunView(link), view);
  assert.deepEqual(
    filterRuns(initialRuns(), view).map((run) => run.id),
    ["RUN-6798"],
  );
  assert.equal(filterRuns(initialRuns(), { ...view, status: "Running" }).length, 0);
  assert.equal(loadRunView("https://example.invalid/?runs-status=bogus").status, "All Statuses");
  for (const period of throughputPeriods) {
    const chart = runThroughput(period);
    assert.equal(
      chart.rows.reduce((sum, point) => sum + point.value, 0),
      chart.total,
    );
  }
  assert.equal(runThroughput("Last 24 hours").total, 1263);
});
test("Nightly results reconcile all suites, version markers and the prior date at the default range", () => {
  const report = evaluationReport(defaultReport);
  assert.equal(report.rows.length, 30);
  assert.equal(report.change, -0.1);
  assert.equal(report.latest.percent, 94.6);
  assert.deepEqual(
    [report.latest.passed, report.latest.total, report.latest.regressed],
    [212, 224, 1],
  );
  assert.deepEqual(
    report.markers.map((marker) => marker.date),
    ["May 19", "Jun 03"],
  );
  for (const [, range] of rangePresets(reportEnd)) {
    const archived = evaluationReport(range);
    const final = nightlySummary(range.to);
    assert.equal(archived.rows.at(-1).value, final.percent);
    assert.ok(final.rows.every((row) => row.passed <= row.total && row.passed >= 0));
    assert.equal(
      final.rows.reduce((count, row) => count + row.passed, 0),
      final.passed,
    );
    assert.ok(
      archived.markers.every((marker) =>
        archived.rows.some((point) => point.label === marker.date),
      ),
    );
  }
});
test("Regression counts, impact and expanded details follow the selected nightly report", () => {
  const cases = evaluationCases(reportEnd);
  assert.equal(cases.length, 10);
  const failures = cases.filter((row) => row.status === "Regressed");
  assert.equal(failures.length, 3);
  assert.equal(cases.slice(0, 5).filter((row) => row.note).length, 4);
  assert.equal(caseExport(failures[0]).Delta, "-2.7");
  assert.equal(caseExport(failures[0]).Failures, "9/12");
  const archive = evaluationCases(new Date(2026, 4, 31));
  assert.ok(archive.every((row) => row.failed === 0 && !row.note && row.status === "Passing"));
  assert.equal(
    evaluationCases(new Date(2026, 5, 3)).filter((row) => row.status === "Regressed").length,
    2,
  );
});
