import assert from "node:assert/strict";
import test from "node:test";
import {
  billingIssues,
  demoCard,
  estimateCharge,
  history,
  initialBilling,
  usageRows,
} from "../src/blocks/application/preferences-billing-model.ts";

test("billing changes reuse the invoicing owner and payment validators", () => {
  assert.ok(Object.values(billingIssues(initialBilling)).every((issue) => !issue));
  const issues = billingIssues({ email: "not-an-address", company: " ", region: "  " });
  assert.ok(issues.company);
  assert.ok(issues.email);
  assert.ok(issues.region);
  assert.equal(demoCard.id, "debit");
  assert.match(demoCard.title, /Demo/);
});

test("seat costs stay in cents and do not mutate historical credits or payments", () => {
  const before = structuredClone(history);
  assert.equal(estimateCharge(3), 7200);
  assert.equal(estimateCharge(6), 14400);
  for (const invalid of [2, 3.1, 100, null, NaN, Infinity])
    assert.equal(estimateCharge(invalid), null);
  assert.deepEqual(
    usageRows(6).map((row) => row.value),
    [3, 218430, 1280],
  );
  assert.equal(usageRows(6)[0].limit, 6);
  assert.deepEqual(history, before);
  assert.equal(history.length, 6);
  assert.deepEqual(history[0], {
    invoice: "INV-4208",
    period: "Apr 2026",
    date: "Apr 2, 2026",
    total: "$0.00",
    status: "Credited",
  });
  assert.equal(history[5].total, "$48.00");
});
