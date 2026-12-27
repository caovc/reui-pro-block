import assert from "node:assert/strict";
import test from "node:test";
import { relativeChange } from "../src/blocks/application/metrics-churn-change.ts";
import { estimateWork, taskPeriods } from "../src/blocks/application/metrics-tasks-model.ts";
import {
  services,
  monthlyCalls,
  summarizeUsage,
} from "../src/blocks/application/metrics-quota-model.ts";

test("Comparison labels distinguish percentage changes, no movement and missing baselines", () => {
  assert.equal(relativeChange(932_040, 890_000), "+4.7%");
  assert.equal(relativeChange(2.6, 2.9), "-10.3%");
  assert.equal(relativeChange(98, 96), "+2.1%");
  assert.equal(relativeChange(5, 5), "0.0%");
  assert.equal(relativeChange(0, 0), "0.0%");
  assert.equal(relativeChange(1, 0), "New");
});

test("Task estimates use working weeks, account for partially complete items and round up", () => {
  assert.deepEqual(taskPeriods.map(estimateWork), [
    "4w 2d",
    "1w 4d 2h",
    "4d 4h",
    "2w 4d 5h",
    "1w 1d 4h",
  ]);
  assert.equal(estimateWork({ backlog: 0, active: 0, review: 0 }), "Complete");
  assert.equal(estimateWork({ backlog: 0, active: 0, review: 1 }), "1h");
  assert.equal(estimateWork({ backlog: 20, active: 0, review: 0 }), "1w");
});

test("Call values and monthly credits balance for unused, included and excess calls", () => {
  assert.deepEqual(summarizeUsage(services, monthlyCalls), {
    used: 2150,
    free: 2850,
    value: "$4.30",
    credit: "$4.30",
    due: "$0.00",
  });
  assert.deepEqual(summarizeUsage([], 100), {
    used: 0,
    free: 100,
    value: "$0.00",
    credit: "$0.00",
    due: "$0.00",
  });
  assert.deepEqual(summarizeUsage([{ calls: 1000 }, { calls: 200 }], 1000), {
    used: 1200,
    free: 0,
    value: "$2.40",
    credit: "$2.00",
    due: "$0.40",
  });
});
