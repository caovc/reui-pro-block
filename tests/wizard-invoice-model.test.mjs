import assert from "node:assert/strict";
import test from "node:test";
import {
  amountText,
  customerErrors,
  customerFields,
  customers,
  hundredths,
  invoiceTotals,
  lineAmount,
  newInvoice,
  newLine,
  updateDueDate,
  updateTerms,
} from "../src/blocks/application/wizard-invoice-model.ts";

test("switching and clearing a customer updates both tax ID and address", () => {
  const draft = newInvoice();
  const next = customerFields(customers[1].name);
  assert.equal(next.taxId, customers[1].taxId);
  assert.notEqual(next.address, draft.address);
  assert.deepEqual(customerFields("Demo local"), {
    customer: "Demo local",
    taxId: "",
    address: "",
  });
  assert.deepEqual(customerErrors(draft), {});
  const invalid = customerErrors({ ...draft, ...customerFields(""), number: "  " });
  assert.deepEqual(Object.keys(invalid).sort(), ["address", "customer", "number"]);
});

test("calendar changes follow terms and preserve manual dates across months", () => {
  const draft = newInvoice();
  assert.equal(updateTerms(draft, "Net 14").due, draft.due);
  assert.equal(updateTerms(draft, "Net 30").due, "2026-05-24");
  assert.equal(updateTerms(draft, "Net 7", "2028-02-22").due, "2028-02-29");
  assert.equal(updateTerms(draft, "Due on receipt").due, draft.issued);
  assert.equal(updateDueDate(draft, "2026-05-24").terms, "Net 30");
  const manual = { ...draft, ...updateDueDate(draft, "2026-06-20") };
  assert.equal(manual.terms, "Custom");
  assert.equal(updateTerms(manual, manual.terms, "2026-05-20").due, "2026-06-20");
  for (const due of ["2026-02-29", "2026-04-23", "2026-04-31", "bad date"])
    assert.ok(customerErrors({ ...draft, due }).due);
});

test("two sample lines and a percentage discount match the published review amounts", () => {
  const { lines, discount } = newInvoice();
  const totals = invoiceTotals(lines, discount);
  assert.deepEqual(totals, {
    subtotal: 670000,
    tax: 39600,
    discount: 20100,
    total: 689500,
    linesValid: true,
  });
  assert.equal(amountText(totals.total, "USD"), "$6,895.00");
  assert.equal(amountText(totals.total, "GBP"), "£6,895.00");
  assert.equal(invoiceTotals(lines.slice(0, 1), "10").total, 471600);
  const unit = { ...newLine(8), rate: "0.10", tax: 500 };
  assert.deepEqual(lineAmount(unit), { subtotal: 10, tax: 1 });
  assert.deepEqual(invoiceTotals([unit, { ...unit, id: 9 }], "2.50"), {
    subtotal: 20,
    tax: 2,
    discount: 1,
    total: 21,
    linesValid: true,
  });
  assert.equal(hundredths("12.34"), 1234);
});

test("empty lines, excessive precision, unsafe totals and invalid discounts cannot be sent", () => {
  const { lines } = newInvoice();
  for (const change of [
    { quantity: null },
    { quantity: 0 },
    { quantity: 1.5 },
    { rate: "0" },
    { rate: "8.009" },
    { rate: "-4" },
    { rate: "1e3" },
    { rate: "9007199254740991" },
    { tax: -25 },
  ]) {
    assert.equal(invoiceTotals([{ ...lines[0], ...change }], "3").total, null);
  }
  for (const value of ["NaN", "3.333", "-0.1", "101", ""])
    assert.equal(invoiceTotals(lines, value).total, null);
  assert.equal(invoiceTotals([], "0").total, null);
  assert.equal(invoiceTotals([lines[1]], "100").total, 0);
});
