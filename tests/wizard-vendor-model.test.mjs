import assert from "node:assert/strict";
import { test } from "node:test";
import {
  incorporationDate,
  newVendor,
  shareUnits,
  vendorIssue,
} from "../src/blocks/application/wizard-vendor-model.ts";

const today = new Date(2026, 11, 18);
const validate = (changes = {}, through = 3) =>
  vendorIssue({ ...newVendor(), ...changes }, through, today);

test("Vendor defaults make a reviewable local file and reset with independent owner records", () => {
  const first = newVendor();
  assert.equal(validate(), null);
  first.owners[0].name = "";
  first.received.pop();
  assert.equal(validate(), null);
  assert.equal(vendorIssue(first, 3, today).field, "name-1");
  assert.equal(validate({ company: "   " }).step, 1);
  assert.equal(validate({ category: "Unknown" }).field, "category");
  assert.equal(validate({ country: "Unknown" }).field, "country");
  assert.equal(validate({ owners: [] }, 1), null);
  assert.equal(validate({ owners: [] }).field, "add");
});

test("Owner shares are exact to two decimal places and cannot exceed 100% together", () => {
  for (const share of ["", "-1", "0", "NaN", "0x04", "100.01", "0.001%", "5 %%", "1e2"]) {
    assert.equal(shareUnits(share), 0);
  }
  assert.equal(shareUnits(" 0.01 % "), 1);
  assert.equal(shareUnits("100%"), 10000);
  const owners = newVendor().owners;
  owners[0].share = "57.41";
  owners[1].share = "42.59%";
  assert.equal(validate({ owners }), null);
  owners[1].share = "42.6";
  assert.equal(validate({ owners }).field, "share-2");
  owners[0].address = " ";
  assert.equal(validate({ owners }).field, "address-1");
});

test("Incorporation checks calendar days, including leap day, and rejects future dates", () => {
  for (const date of ["02/29/2025", "13/04/2022", "02/31/2020", "12/19/2026", "12/18/26", ""]) {
    assert.equal(incorporationDate(date, today), false);
    assert.equal(validate({ incorporated: date }).field, "incorporated");
  }
  assert.equal(incorporationDate("2/29/2024", today), true);
  assert.equal(incorporationDate("12/18/2026", today), true);
});

test("Final review rechecks skipped steps and requires two distinct known files", () => {
  assert.equal(validate({ taxId: "  " }).field, "taxId");
  assert.equal(validate({ reviewed: false }).field, "reviewed");
  assert.equal(validate({ received: [] }, 2), null);
  assert.equal(validate({ received: ["bank", "bank", "unsupported"] }).step, 3);
  assert.equal(validate({ received: ["residency", "ownership"] }), null);
});
