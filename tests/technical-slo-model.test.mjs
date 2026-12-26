import assert from "node:assert/strict";
import { test } from "node:test";
import {
  blankObjective,
  compactCount,
  duplicateObjective,
  estimateBudget,
  initialObjectives,
  measureObjective,
  openSlo,
} from "../src/blocks/application/technical-slo-model.ts";

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-6, `expected ${expected}, received ${actual}`);
}

test("All Strata objectives have a bounded observation window and a consistent daily ledger", () => {
  const records = initialObjectives();
  assert.equal(records.length, 18);
  assert.equal(new Set(records.map((item) => item.id)).size, 18);
  assert.ok(records.some((item) => item.values.objectivePct === 98));
  for (const record of records) {
    const stats = measureObjective(record);
    assert.equal(stats.daily.length, record.values.windowDays);
    assert.equal(stats.hourly.length, 72);
    assert.equal(stats.forecast.length, 7);
    assert.equal(stats.rates.length, 5);
    assert.ok([...stats.hourly, ...stats.remaining, ...stats.forecast].every(Number.isFinite));
    near(stats.remaining.at(-1), stats.remainingPct);
    near(
      stats.daily.reduce((sum, day) => sum + day.bad, 0),
      stats.bad,
    );
    near(stats.rates[2], stats.hourly.at(-1));
  }
});

test("Incident exclusions, rolling windows and restoration use observed failures only", () => {
  const [record] = initialObjectives();
  const stats = measureObjective(record);
  assert.equal(stats.total, 15_600_000);
  assert.equal(stats.bad, 2215);
  near(stats.allowedBad, 1560);
  assert.equal(Math.round(stats.remainingPct), -42);
  assert.equal(stats.health, "exhausted");
  assert.equal(stats.daysLeft, 0);
  assert.equal(stats.events.length, 2);
  const partial = measureObjective({ ...record, excluded: ["INC-302"] });
  assert.equal(partial.bad, 1061);
  assert.equal(partial.health, "healthy");
  assert.equal(Math.round(partial.remainingPct), 32);
  assert.ok(partial.daysLeft > 0);
  const both = measureObjective({ ...record, excluded: ["INC-302", "INC-317"] });
  assert.equal(both.bad, 468);
  near(both.remainingPct, 70);
  assert.deepEqual(both.rates, stats.rates);
  const week = { ...record, values: { ...record.values, windowDays: 7 } };
  assert.deepEqual(
    measureObjective(week).events.map((event) => event.id),
    ["INC-317"],
  );
  assert.deepEqual(measureObjective({ ...week, excluded: ["INC-302"] }), measureObjective(week));
  assert.deepEqual(measureObjective(record), stats);
});

test("Burn alerts compare both windows and respect muted or disabled rules", () => {
  const records = initialObjectives();
  const checkout = records.find((item) => item.id === "SLO-104");
  const statuses = (item) => measureObjective(item).rules.map((rule) => rule.status);
  assert.deepEqual(statuses(records[0]), ["Clear", "Clear", "Clear"]);
  assert.deepEqual(statuses(checkout), ["Firing", "Clear", "Firing"]);
  assert.deepEqual(statuses({ ...checkout, muted: true }), ["Muted", "Muted", "Muted"]);
  assert.deepEqual(
    statuses({ ...checkout, values: { ...checkout.values, fastBurnEnabled: false } }),
    ["Off", "Off", "Firing"],
  );
  assert.deepEqual(
    statuses({ ...checkout, muted: true, values: { ...checkout.values, alertsEnabled: false } }),
    ["Off", "Off", "Off"],
  );
});

test("New target estimates and service changes never reassign observed samples", () => {
  const draft = blankObjective();
  const estimate = estimateBudget(draft);
  assert.equal(estimate.time, "40m 19s");
  assert.equal(compactCount.format(estimate.allowance), "46.2K");
  const [record] = initialObjectives();
  near(estimateBudget(record.values).allowance, 1560);
  assert.equal(estimateBudget(record.values).time, "4m 19s");
  for (const changes of [
    { serviceId: draft.serviceId },
    { indicator: "latency", threshold: 300 },
    { threshold: 500 },
  ]) {
    assert.equal(measureObjective({ ...record, values: { ...record.values, ...changes } }), null);
  }
  assert.equal(measureObjective({ ...record, buckets: [] }), null);
  const revised = measureObjective({ ...record, values: { ...record.values, objectivePct: 99.9 } });
  near(revised.allowedBad, 15600);
  assert.equal(revised.bad, 2215);
  assert.equal(revised.health, "healthy");
});

test("Duplicated objectives have independent IDs and export their current OpenSLO definition", () => {
  const [record] = initialObjectives();
  const copy = duplicateObjective(record, "SLO-119");
  assert.ok(copy.buckets.every((bucket) => bucket.sloId === copy.id));
  assert.ok(record.buckets.every((bucket) => bucket.sloId === record.id));
  copy.excluded.push("INC-302");
  assert.equal(measureObjective(copy).health, "healthy");
  assert.equal(measureObjective(record).health, "exhausted");
  copy.values.name = 'Worker "A"\nSLO';
  const exported = JSON.parse(openSlo(copy));
  assert.equal(exported.apiVersion, "openslo/v1");
  assert.equal(exported.kind, "SLO");
  assert.equal(exported.metadata.name, "slo-119");
  assert.equal(exported.metadata.displayName, copy.values.name);
  assert.equal(exported.spec.service, "ledger-worker");
  assert.equal(exported.spec.indicator.ref, "ledger-worker-correctness");
  assert.deepEqual(exported.spec.timeWindow, [{ duration: "30d", isRolling: true }]);
  assert.deepEqual(exported.spec.objectives, [{ target: 0.9999 }]);
  assert.equal(record.values.name, "Ledger write integrity");
});
