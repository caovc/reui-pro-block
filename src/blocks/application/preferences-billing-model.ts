import { billingOwner, ownerErrors, paymentErrors } from "./wizard-billing-model.ts";
import { amountText } from "./wizard-invoice-model.ts";
import { fundingSources } from "./wizard-transfer-model.ts";

export const initialBilling = {
  email: "billing@bricklane.example",
  company: "Birch Studio GmbH",
  region: "Berlin, Germany",
};
export type BillingDetails = typeof initialBilling;
export const demoCard = fundingSources.find((item) => item.id === "debit")!;
export const renewalDay = "May 3, 2026";
export const editorRate = 2400;

export function billingIssues(details: BillingDetails) {
  const values = { ...billingOwner, billingEmail: details.email, company: details.company };
  return {
    email: paymentErrors(values).billingEmail,
    company: ownerErrors(values).company,
    region: details.region.trim() ? undefined : "Enter a billing region.",
  };
}

export function estimateCharge(seats: number | null) {
  return seats !== null && Number.isInteger(seats) && seats >= 3 && seats <= 99
    ? seats * editorRate
    : null;
}

export function usageRows(seats: number) {
  return [
    { label: "Seats", description: "Active editors", value: 3, limit: seats },
    { label: "Tracked records", description: "Used this month", value: 218_430, limit: 300_000 },
    { label: "Automation credits", description: "Used this month", value: 1_280, limit: 2_000 },
  ];
}

const invoices: [string, string, number][] = [
  ["INV-4208", "Apr 2026", 0],
  ["INV-4079", "Mar 2026", 9_600],
  ["INV-3912", "Feb 2026", 7_200],
  ["INV-3784", "Jan 2026", 7_200],
  ["INV-3642", "Dec 2025", 7_200],
  ["INV-3501", "Nov 2025", 4_800],
];
export const history = invoices.map(([invoice, period, cents]) => ({
  invoice,
  period,
  date: period.replace(" ", " 2, "),
  total: amountText(cents, "USD"),
  status: cents === 0 ? "Credited" : "Paid",
}));
export type Receipt = (typeof history)[number];
