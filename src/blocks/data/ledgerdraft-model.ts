// Extend the existing invoice wizard calculations and demo customers. No payment or mail API.
import { previewInvoice } from "../application/editor-invoice-model.ts";
import {
  customerErrors,
  customerFields,
  customers,
  invoiceCurrencies,
  taxes,
  newLine,
  paymentTerms,
  updateDueDate,
  type BillingLine,
  type InvoiceDraft,
} from "../application/wizard-invoice-model.ts";
import { invoiceCustomers } from "./grid-advanced-invoice-manager-model.ts";

export const steps = [
  { title: "Customer", description: "Billable account and invoice reference." },
  { title: "Line Items", description: "Seats, usage, storage, and support add-ons." },
  { title: "Tax And Discount", description: "Set the discount and confirm per-line tax." },
  { title: "Review And Send", description: "Confirm the invoice, then send it to the customer." },
];

export const accounts = customers.slice(0, 3).map((account, index) => ({
  ...account,
  email: "billing@" + invoiceCustomers[index].id + ".example",
  label: ["ACC-3092 · Scale", "ACC-3088 · Growth", "ACC-3104 · Enterprise"][index],
}));

export const currencies = invoiceCurrencies.filter((value) => value !== "CAD");
export const terms = paymentTerms.slice(0, 4);
export const methods = ["ACH transfer", "Card on file", "Wire transfer", "Manual collection"];

export function taxLabel(rate: number) {
  return rate ? rate / 100 + "%" : "No tax";
}

export const rates = taxes.filter((tax) => [0, 500, 825, 1000].includes(tax));
export const taxOptions = rates.map(taxLabel);

export const catalog = [
  { name: "Scale plan seats", rate: "49", tax: 825, detail: "One seat for the billing period" },
  { name: "API usage overage", rate: "38", tax: 825, detail: "Additional API requests" },
  { name: "Storage add-on", rate: "24", tax: 825, detail: "Extra storage capacity" },
  { name: "Priority support", rate: "320", tax: 0, detail: "Priority access to the support team" },
];

export function createDraft(number = "INV-20437"): InvoiceDraft {
  return {
    ...customerFields(accounts[0].name),
    number,
    po: "PO-4471",
    currency: "USD",
    issued: "2026-06-16",
    due: "2026-06-30",
    terms: "Net 14",
    collection: methods[0],
    lines: [28, 14, 6, 1].map((quantity, index) => newLine(index + 1, catalog[index], quantity)),
    memo: "",
    footer: "",
    discount: "5",
  };
}

export function selectDueDate(draft: InvoiceDraft, due: string) {
  const change = updateDueDate(draft, due);
  return terms.includes(change.terms) ? change : { due, terms: "Custom" };
}

export function lineChoice(line: BillingLine, value: string) {
  const product = catalog.find(({ name }) => name === value);
  return product ? { ...line, product: product.name, rate: product.rate, tax: product.tax } : line;
}

export function accountErrors(draft: InvoiceDraft) {
  const errors = customerErrors(draft);
  if (!accounts.some(({ name }) => name === draft.customer)) {
    errors.customer = "Choose a customer from the list.";
    delete errors.address;
  }
  return errors;
}

export function invoiceStatus(draft: InvoiceDraft) {
  const errors = accountErrors(draft);
  const { totals, error } = previewInvoice(draft);
  const itemsError = !draft.lines.length
    ? "Add at least one item."
    : !totals.linesValid
      ? "Use whole quantities of at least 1 and positive rates with up to two decimals."
      : "";
  const discountError =
    totals.discount === null
      ? "Enter a discount from 0 to 100 with up to two decimals."
      : totals.total === 0
        ? (error ?? "")
        : "";
  const problemStep = Object.keys(errors).length ? 1 : itemsError ? 2 : discountError ? 3 : null;
  return { errors, totals, itemsError, discountError, problemStep };
}

export type DraftFields = {
  draft: InvoiceDraft;
  update: (patch: Partial<InvoiceDraft>) => void;
};
