import { test } from "node:test";
import assert from "node:assert/strict";
import {
  billingOwner,
  ownerErrors,
  paymentErrors,
} from "../src/blocks/application/wizard-billing-model.ts";

test("Billing Setup checks the owner independently of payment details", () => {
  assert.deepEqual(ownerErrors({ ...billingOwner, billingEmail: "" }), {});
  assert.deepEqual(paymentErrors(billingOwner), {});
  const errors = ownerErrors({
    ...billingOwner,
    firstName: " ",
    lastName: "",
    handle: "@name with spaces",
    email: "a@example",
    company: "",
  });
  assert.deepEqual(Object.keys(errors).sort(), [
    "company",
    "email",
    "firstName",
    "handle",
    "lastName",
  ]);
});

test("Billing Setup rejects partial email lists and ambiguous spend limits", () => {
  for (const limit of ["0", "-1", "20.398", "1e3", "4$"]) {
    assert.ok(paymentErrors({ ...billingOwner, limit }).limit, limit);
  }
  assert.deepEqual(
    paymentErrors({
      ...billingOwner,
      limit: "0.01",
      receiptCopies: "alice@example.com, bob@example.com",
    }),
    {},
  );
  assert.deepEqual(paymentErrors({ ...billingOwner, limit: "", receiptCopies: "" }), {});
  assert.ok(
    paymentErrors({ ...billingOwner, receiptCopies: "valid@example.com, broken" }).receiptCopies,
  );
});
