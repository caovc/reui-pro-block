import test from "node:test";
import assert from "node:assert/strict";
import {
  initialCustomer,
  customerErrors,
  customerSummary,
  customerReceipt,
} from "../src/blocks/application/editor-customer-model.ts";

test("Workspace URLs accept a single local slug and plans require an account and owner", () => {
  assert.deepEqual(customerErrors(initialCustomer), {});
  for (const slug of ["", "new/team", "new--team", "UPPER", "-team", "team-", "a".repeat(65)]) {
    assert.ok(customerErrors({ ...initialCustomer, slug }).slug);
  }
  assert.deepEqual(
    Object.keys(customerErrors({ ...initialCustomer, company: " ", slug: "sales-6", owners: [] })),
    ["company", "owners"],
  );
});

test("The customer footer and receipt use the current draft without changing its baseline", () => {
  const plan = {
    ...initialCustomer,
    company: " Studio Shore ",
    intent: "Reporting",
    source: "Spreadsheet",
    samples: false,
    size: "1-10 people",
    window: "This week",
    owners: ["Mae Cruz"],
  };
  assert.equal(customerSummary(plan), "1-10 people team · This week launch · 1 owner");
  assert.equal(
    customerReceipt(plan),
    "Local plan created for Studio Shore · Reporting · Spreadsheet · No sample data",
  );
  assert.match(customerSummary(initialCustomer), /2 owners$/);
});
