import assert from "node:assert/strict";
import test from "node:test";
import { previewInvoice, receiptText } from "../src/blocks/application/editor-invoice-model.ts";
import {
  customerFields,
  customers,
  newInvoice,
  newLine,
  products,
  updateTerms,
} from "../src/blocks/application/wizard-invoice-model.ts";

test("local invoice shows full-line tax separately from the order discount and reconciles the receipt", () => {
  const draft = newInvoice();
  const { error, totals } = previewInvoice(draft);
  assert.equal(error, undefined);
  assert.deepEqual(
    { subtotal: totals.subtotal, tax: totals.tax, discount: totals.discount, total: totals.total },
    { subtotal: 670000, tax: 39600, discount: 20100, total: 689500 },
  );
  assert.match(receiptText(draft), /Total due \$6,895\.00/);
  const adjusted = {
    ...draft,
    discount: "10",
    lines: [...draft.lines, newLine(3, products[2], 2)],
  };
  const next = previewInvoice(adjusted);
  assert.equal(next.totals.total, 718600);
  assert.equal(next.totals.tax, 43600);
  assert.match(receiptText(adjusted), /Training session · 2 × \$400.00/);
});

test("switching customer and terms updates the receipt without altering a previous draft", () => {
  const first = newInvoice();
  const next = { ...first, ...customerFields(customers[1].name), ...updateTerms(first, "Net 30") };
  const receipt = receiptText(next);
  assert.ok(receipt.includes(customers[1].name));
  assert.ok(receipt.includes(customers[1].taxId));
  assert.ok(receipt.includes(customers[1].address));
  assert.ok(!receipt.includes(first.taxId));
  assert.ok(receipt.includes("2026-05-24"));
  assert.equal(first.due, "2026-05-08");
});

test("incomplete fields, malformed rates and zero balances do not generate an invoice receipt", () => {
  const draft = newInvoice();
  for (const update of [
    { customer: "" },
    { address: "" },
    { number: " " },
    { due: "2026-01-01" },
    { lines: [] },
    { discount: "100.01" },
    { lines: [{ ...draft.lines[0], rate: "2.005" }] },
    { discount: "100", lines: [newLine(4, products[1])] },
  ]) {
    const next = { ...draft, ...update };
    assert.ok(previewInvoice(next).error);
    assert.equal(receiptText(next), null);
  }
});
