import assert from "node:assert/strict";
import { test } from "node:test";
import {
  actions,
  coverageDate,
  coveragePresets,
  coverageRange,
  crews,
  demandFor,
  updateQueue,
} from "../src/blocks/application/dash-coverage-model.ts";

test("Demand Mix uses local calendar days, inclusive endpoints and a weighted fill rate", () => {
  assert.equal(coverageDate(coverageRange), "Jun 22 - Jul 12, 2026");
  const all = demandFor(coverageRange);
  assert.equal(all.days.length, 21);
  const weeks = coveragePresets.slice(0, 3).map(([, range]) => demandFor(range));
  assert.deepEqual(
    weeks.flatMap((r) => r.days),
    all.days,
  );
  assert.equal(
    all.supply,
    weeks.reduce((sum, r) => sum + r.supply, 0),
  );
  assert.equal(
    all.forecast,
    weeks.reduce((sum, r) => sum + r.forecast, 0),
  );
  assert.equal(all.gap, all.supply - all.forecast);
  assert.equal(all.fill, (100 * all.supply) / all.forecast);
  assert.equal(all.average, Math.round(all.forecast / 21));
  const date = new Date(2026, 6, 5, 18, 30);
  const short = demandFor({ from: date, to: date });
  assert.equal(short.days.length, 1);
  assert.equal(short.days[0].label, "Jul 5");
  assert.equal(short.gap, -6);
  assert.ok(short.delta < 0);
  assert.equal(crews.length, 6);
});

test("Queue toggles are reversible, bulk decisions preserve earlier snapshots", () => {
  const start = [];
  const partial = updateQueue(start, "sync");
  const complete = updateQueue(partial, "resolve");
  assert.deepEqual(updateQueue(complete, "reopen"), []);
  assert.deepEqual(updateQueue(partial, "sync"), start);
  assert.deepEqual(partial, ["sync"]);
  assert.deepEqual(
    complete,
    actions.map(({ id }) => id),
  );
  assert.deepEqual(updateQueue(complete, "resolve"), complete);
  assert.equal(new Set(complete).size, 6);
});
