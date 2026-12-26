import {
  invoiceCurrencies,
  invoiceCustomers,
  invoiceDateIsValid,
  invoiceDaySpan,
  invoiceMoney,
  invoiceShift,
  type InvoiceCurrency,
} from "../data/grid-advanced-invoice-manager-model.ts";

export { invoiceCurrencies };
export const customers = invoiceCustomers.slice(0, 5).map(({ name, id }, index) => ({
  name,
  taxId: "DEMO-" + id.toUpperCase(),
  address: [
    "25 Orchard Lane, Portland, OR",
    "8 Harbor Road, Newport, RI",
    "73 Oak Avenue, Austin, TX",
    "16 Westpark Street, Boston, MA",
    "44 Lake Street, Chicago, IL",
  ][index],
}));
export const paymentTerms = ["Due on receipt", "Net 7", "Net 14", "Net 30", "Net 60", "Custom"];
export const collectionOptions = ["ACH transfer", "Bank transfer", "Payment link", "Check"];
export const taxes = [0, 500, 725, 825, 1000, 2000];
export const products = [
  {
    name: "Implementation retainer",
    rate: "4800",
    tax: 825,
    detail: "Planning, configuration and launch support.",
  },
  {
    name: "Priority support block",
    rate: "950",
    tax: 0,
    detail: "A block of reserved support hours.",
  },
  {
    name: "Training session",
    rate: "400",
    tax: 500,
    detail: "An instructor-led workshop for one team.",
  },
  { name: "Data migration", rate: "1500", tax: 1000, detail: "Data checks and migration support." },
  { name: "Design review", rate: "175", tax: 0, detail: "A review of the release candidate." },
];

export type BillingLine = {
  id: number;
  product: string;
  quantity: number | null;
  rate: string;
  tax: number;
};

export type InvoiceDraft = {
  customer: string;
  taxId: string;
  address: string;
  number: string;
  po: string;
  issued: string;
  due: string;
  currency: InvoiceCurrency;
  terms: string;
  collection: string;
  lines: BillingLine[];
  memo: string;
  footer: string;
  discount: string;
};

export function customerFields(customer: string) {
  const account = customers.find((item) => item.name === customer);
  return { customer, taxId: account?.taxId ?? "", address: account?.address ?? "" };
}

export function newLine(id: number, item = products[2], quantity = 1): BillingLine {
  return { id, product: item.name, quantity, rate: item.rate, tax: item.tax };
}

export function newInvoice(): InvoiceDraft {
  return {
    ...customerFields(customers[0].name),
    number: "INV-2048",
    po: "PO-7418",
    issued: "2026-04-24",
    due: "2026-05-08",
    currency: "USD",
    terms: "Net 14",
    collection: collectionOptions[0],
    lines: [newLine(1, products[0]), newLine(2, products[1], 2)],
    memo: "Thank you for working with us. Please include the invoice number with your payment.",
    footer: "This is a sample invoice for your records.",
    discount: "3",
  };
}

export function updateTerms(draft: InvoiceDraft, terms: string, issued = draft.issued) {
  const days = terms === "Due on receipt" ? 0 : Number(terms.slice(4));
  const due = terms === "Custom" ? draft.due : invoiceShift(issued, days);
  return { terms, issued, due };
}

export function updateDueDate(draft: InvoiceDraft, due: string) {
  const days = invoiceDaySpan(draft.issued, due);
  const match = days === 0 ? "Due on receipt" : "Net " + days;
  return { terms: paymentTerms.includes(match) ? match : "Custom", due };
}

export function customerErrors(draft: InvoiceDraft) {
  const errors: Partial<Record<"customer" | "number" | "address" | "due", string>> = {};
  if (!draft.customer.trim()) errors.customer = "Choose or enter a customer.";
  if (!draft.number.trim()) errors.number = "Enter an invoice number.";
  if (!draft.address.trim()) errors.address = "Enter the billing address.";
  if (
    !invoiceDateIsValid(draft.issued) ||
    !invoiceDateIsValid(draft.due) ||
    draft.due < draft.issued
  ) {
    errors.due = "Choose a due date on or after the issue date.";
  }
  return errors;
}

export function amountText(cents: number, currency: InvoiceCurrency) {
  return invoiceMoney(cents, currency, true);
}

export function hundredths(raw: string) {
  const match = /^(\d+)(?:\.(\d{0,2}))?$/.exec(raw.trim());
  if (!match) return null;
  const value = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(value) ? value : null;
}

// Split whole and fractional parts before multiplying. Rounding occurs once per
// tax line and once on the order discount, always in integer currency units.
function basisPointAmount(cents: number, bps: number) {
  return Math.trunc(cents / 10000) * bps + Math.round(((cents % 10000) * bps) / 10000);
}

export function lineAmount(line: BillingLine) {
  const rate = hundredths(line.rate);
  const quantity = line.quantity;
  if (
    !quantity ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    !rate ||
    !taxes.includes(line.tax)
  )
    return null;
  const subtotal = quantity * rate;
  if (!Number.isSafeInteger(subtotal)) return null;
  const tax = basisPointAmount(subtotal, line.tax);
  return Number.isSafeInteger(subtotal + tax) ? { subtotal, tax } : null;
}

export function invoiceTotals(lines: BillingLine[], discountText: string) {
  const bps = hundredths(discountText);
  const discountValid = bps !== null && bps <= 10000;
  let subtotal = 0,
    tax = 0;
  let linesValid = lines.length > 0;
  for (const line of lines) {
    const amount = lineAmount(line);
    if (!amount) {
      linesValid = false;
      continue;
    }
    subtotal += amount.subtotal;
    tax += amount.tax;
  }
  linesValid = linesValid && Number.isSafeInteger(subtotal + tax);
  const discount = discountValid ? basisPointAmount(subtotal, bps) : null;
  const total = discount !== null && linesValid ? subtotal - discount + tax : null;
  return { subtotal, tax, discount, total, linesValid };
}
