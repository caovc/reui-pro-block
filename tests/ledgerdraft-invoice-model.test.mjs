import { strict as assert } from "node:assert";
import test from "node:test";
import { receiptText } from "../src/blocks/application/editor-invoice-model.ts";
import {
  customerFields,
  newLine,
  updateTerms,
} from "../src/blocks/application/wizard-invoice-model.ts";
import {
  accounts,
  catalog,
  createDraft,
  currencies,
  invoiceStatus,
  lineChoice,
  methods,
  selectDueDate,
  taxOptions,
  terms,
} from "../src/blocks/data/ledgerdraft-model.ts";

test("Billing builder starts with the four-line subtotal, tax and discount in whole cents", () => {
  const draft = createDraft();
  assert.equal(invoiceStatus(draft).problemStep, null);
  assert.deepEqual(invoiceStatus(draft).totals, {
    subtotal: 236800,
    tax: 16896,
    discount: 11840,
    total: 241856,
    linesValid: true,
  });
  assert.deepEqual(currencies, ["USD", "EUR", "GBP"]);
  assert.deepEqual(methods, ["ACH transfer", "Card on file", "Wire transfer", "Manual collection"]);
  assert.deepEqual(terms, ["Due on receipt", "Net 7", "Net 14", "Net 30"]);
  assert.deepEqual(taxOptions, ["No tax", "5%", "8.25%", "10%"]);
  assert.deepEqual(
    catalog.map(({ name }) => name),
    ["Scale plan seats", "API usage overage", "Storage add-on", "Priority support"],
  );
});

test("Adding, repricing and replacing a product do not mutate an earlier snapshot", () => {
  const draft = createDraft();
  const extra = newLine(5, catalog[0]);
  const enlarged = { ...draft, lines: [...draft.lines, extra] };
  assert.equal(invoiceStatus(enlarged).totals.subtotal, 241700);
  assert.deepEqual(extra, {
    id: 5,
    product: "Scale plan seats",
    quantity: 1,
    rate: "49",
    tax: 825,
  });
  const switched = lineChoice(
    { ...extra, quantity: 3, rate: "24.99", tax: 500 },
    "Priority support",
  );
  assert.deepEqual(switched, {
    id: 5,
    product: "Priority support",
    quantity: 3,
    rate: "320",
    tax: 0,
  });
  assert.equal(lineChoice(switched, "Missing"), switched);
  assert.deepEqual(draft, createDraft());
  assert.equal(invoiceStatus({ ...draft, lines: [switched] }).totals.total, 91200);
});

test("Term presets, explicit due dates and an earlier due date stay consistent", () => {
  const draft = createDraft();
  assert.equal(updateTerms(draft, "Due on receipt").due, draft.issued);
  assert.equal(updateTerms(draft, "Net 30").due, "2026-07-16");
  assert.equal(updateTerms(draft, "Net 7", "2028-02-23").due, "2028-03-01");
  assert.deepEqual(selectDueDate(draft, "2026-06-23"), { terms: "Net 7", due: "2026-06-23" });
  assert.equal(selectDueDate(draft, "2026-08-15").terms, "Custom");
  const custom = { ...draft, ...selectDueDate(draft, "2026-06-27") };
  assert.equal(updateTerms(custom, custom.terms, "2026-06-20").due, "2026-06-27");
  assert.equal(invoiceStatus({ ...draft, due: "2026-06-15" }).problemStep, 1);
});

test("Validation stops at the first invalid panel and updates customer attribution", () => {
  const draft = createDraft();
  const invalid = { ...draft, ...customerFields("missing"), discount: "120", lines: [] };
  assert.equal(invoiceStatus(invalid).problemStep, 1);
  const account = { ...invalid, ...customerFields(accounts[1].name) };
  assert.equal(account.taxId, accounts[1].taxId);
  assert.equal(account.address, accounts[1].address);
  assert.equal(invoiceStatus(account).problemStep, 2);
  assert.equal(invoiceStatus({ ...account, lines: draft.lines }).problemStep, 3);
  for (const value of [{ number: " " }, { customer: " " }, { address: " " }]) {
    assert.equal(invoiceStatus({ ...draft, ...value }).problemStep, 1);
  }
});

test("Fractional seats, malformed rates, unsafe totals and invalid discounts block sending", () => {
  const draft = createDraft();
  for (const patch of [
    { quantity: null },
    { quantity: 0 },
    { quantity: 2.5 },
    { rate: "0" },
    { rate: "3.456" },
    { rate: "9007199254740991" },
  ]) {
    const invalid = { ...draft, lines: [{ ...draft.lines[0], ...patch }] };
    assert.equal(invoiceStatus(invalid).problemStep, 2);
    assert.equal(receiptText(invalid), null);
  }
  for (const discount of ["", "-1", "100.01", "9.991", "Infinity"]) {
    assert.equal(invoiceStatus({ ...draft, discount }).problemStep, 3);
  }
  const zero = { ...draft, lines: [draft.lines[3]], discount: "100" };
  assert.equal(invoiceStatus(zero).problemStep, 3);
  assert.equal(receiptText(zero), null);
});

test("Edited invoice rounds tax per line before discount and produces a local receipt", () => {
  const draft = createDraft();
  const edit = {
    ...draft,
    ...customerFields(accounts[1].name),
    number: "INV-20438",
    currency: "EUR",
    discount: "12.50",
    lines: [{ ...draft.lines[0], quantity: 3, rate: "24.99", tax: 500 }, ...draft.lines.slice(1)],
  };
  assert.deepEqual(invoiceStatus(edit).totals, {
    subtotal: 107097,
    tax: 5952,
    discount: 13387,
    total: 99662,
    linesValid: true,
  });
  const receipt = receiptText(edit);
  assert.match(receipt, /Local simulation/);
  assert.match(receipt, /INV-20438 · EUR/);
  assert.ok(receipt.includes(accounts[1].name));
  assert.match(receipt, /Scale plan seats · 3 × €24.99 · €74.97 · Tax €3.75/);
  assert.match(receipt, /Total due €996.62/);
});
