import assert from "node:assert/strict";
import test from "node:test";
import {
  compactUsd,
  fill,
  summarize,
  manualCheck,
} from "../src/blocks/application/metrics-gauge-model.ts";

test("Segment fill and label use the same ratio, with empty and invalid capacity guarded", () => {
  const amount = { value: 20, total: 30 };
  assert.equal(fill(amount, 30), 20);
  assert.equal(fill(amount), 67);
  assert.equal(fill({ value: 0, total: 0 }), 0);
  assert.equal(fill({ value: 3, total: 0 }), 0);
  assert.equal(fill({ value: 1, total: NaN }), 0);
  assert.equal(fill({ value: Infinity, total: 40 }), 0);
  assert.equal(fill({ value: -5, total: 40 }), 0);
  assert.equal(fill({ value: 1.2, total: 1 }, 40), 40);
  assert.equal(compactUsd.format(1430000), "$1.4M");
  assert.equal(fill({ value: 1430000, total: 2600000 }), 55);
  assert.equal(fill({ value: 608, total: 691 }, 40), 35);
});

test("Annual reporting preserves prior results and calculates weighted adoption from cohort sizes", () => {
  const sample = [
    { name: "Large", value: 60, total: 60 },
    { name: "Small", value: 3, total: 6 },
  ];
  const before = summarize(sample);
  assert.equal(fill(before), 95);
  const updated = manualCheck(sample);
  assert.deepEqual(summarize(updated), { value: 64, total: 66 });
  assert.deepEqual(summarize(sample), before);
  assert.deepEqual(
    manualCheck(manualCheck(updated)),
    manualCheck(manualCheck(manualCheck(updated))),
  );
});
