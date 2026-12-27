import test from "node:test";
import assert from "node:assert/strict";
import {
  invoiceIssues,
  previewPasswordErrors,
  recoveryPhoneIssue,
} from "../src/blocks/application/preferences-account-model.ts";

test("The preview password check reports one-way validation messages without copying field content", () => {
  const old = "preview-example-one";
  const next = "preview-example-two";
  assert.deepEqual(Object.keys(previewPasswordErrors("", "short", "other")), [
    "current",
    "next",
    "confirm",
  ]);
  const issues = previewPasswordErrors(old, old, next);
  assert.ok(issues.next);
  assert.ok(issues.confirm);
  assert.equal(JSON.stringify(issues).includes(old), false);
  assert.equal(JSON.stringify(issues).includes(next), false);
  assert.deepEqual(previewPasswordErrors(old, next, next), {});
});
test("Recovery phone accepts ten local digits after the displayed country prefix", () => {
  for (const value of ["415 555 0148", "(415) 555-0148", "4155550148"])
    assert.equal(recoveryPhoneIssue(value), undefined);
  for (const value of ["", "415555014", "text4155550148", "+14155550148"])
    assert.ok(recoveryPhoneIssue(value));
});
test("Account billing uses the same email, company and region requirements as billing details", () => {
  assert.deepEqual(Object.keys(invoiceIssues("wrong", " ", "")), [
    "billingEmail",
    "company",
    "country",
  ]);
  assert.deepEqual(invoiceIssues("receipts@bricklane.example", "Bricklane", "United States"), {});
});
