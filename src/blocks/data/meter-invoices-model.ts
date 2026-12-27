import {
  canSaveInvoice,
  invoiceBalance,
  invoiceCustomer,
  invoiceCustomers,
  invoiceDaySpan,
  invoiceOwner,
  invoiceOwners,
  invoicePaid,
  invoiceShift,
  type Invoice,
  type InvoiceEvent,
} from "./grid-advanced-invoice-manager-model.ts";

// The operator preview is a June statement. Keep the shared manager's demo
// clock separate so that aging stays relative to this billing cycle.
export const statementDate = "2026-06-16";
export const plans = ["Growth", "Scale", "Enterprise"] as const;
export type BillingRecord = Invoice & {
  plan: string;
  account: string;
  payment: string;
};
export type InvoiceDraft = {
  customer: string;
  owner: string;
  plan: string;
  amount: string;
  due: string;
  memo: string;
};
export const invoiceDraft: InvoiceDraft = {
  customer: invoiceCustomers[0].id,
  owner: invoiceOwners[0].id,
  plan: plans[0],
  amount: "",
  due: "2026-06-30",
  memo: "June seats",
};

function makeInvoice(index: number, draft: InvoiceDraft, paid = false): BillingRecord {
  const customer = invoiceCustomers.findIndex((item) => item.id === draft.customer);
  const collector = invoiceOwners.find((item) => item.id === draft.owner);
  const account = "ACC-" + (5220 + customer);
  const total = Math.round(Number(draft.amount) * 100);
  const issued = index >= 16 ? statementDate : invoiceShift(draft.due, -14);
  const events: InvoiceEvent[] = [
    { id: "sent", type: "sent", day: issued, note: draft.memo.trim() },
  ];
  if (paid)
    events.push({
      id: "payment",
      type: "payment",
      day: draft.due,
      amount: total,
      note: "Balance received.",
    });
  else if (draft.due < statementDate)
    events.push({
      id: "reminder",
      type: "reminder",
      day: draft.due,
      note: "Follow-up added for the collector.",
    });
  const id = "INV-" + (45610 + index);
  return {
    id,
    number: id,
    account,
    total,
    issued,
    events,
    customer: draft.customer,
    owner: draft.owner,
    plan: draft.plan,
    due: draft.due,
    contact: collector ? collector.name + " · " + account : "",
    description: draft.memo.trim(),
    stage: "open",
    currency: "USD",
    automatic: true,
    payment: ["Card ending 0429", "Card ending 6504", "Bank transfer", "Account credit"][
      customer % 4
    ],
  };
}

export function statementInvoices() {
  const amounts = [
    860, 720, 2450, 4890, 3140, 2010, 8210, 3900, 2950, 4420, 7980, 6410, 8640, 2980, 7530, 11500,
  ];
  const offsets = [-18, -6, 3, 6, 9, 12, 13, 14, 14, -2, -3, -4, -5, -9, -10, -11];
  return amounts.map((amount, index) =>
    makeInvoice(
      index,
      {
        customer: invoiceCustomers[index % invoiceCustomers.length].id,
        owner: invoiceOwners[Math.floor(index / 2) % invoiceOwners.length].id,
        plan: index % 6 === 4 ? "Enterprise" : index % 3 === 0 ? "Scale" : "Growth",
        amount: String(amount),
        due: invoiceShift(statementDate, offsets[index]),
        memo:
          index === 0
            ? "May seat usage"
            : index === 1
              ? "May usage overage"
              : index % 2 === 0
                ? "June seats"
                : "June usage",
      },
      index >= 9,
    ),
  );
}

export function createInvoice(rows: BillingRecord[], draft: InvoiceDraft): BillingRecord | string {
  if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(draft.amount) || Number(draft.amount) <= 0)
    return "Enter an amount above zero with up to two decimal places.";
  if (!draft.memo.trim()) return "Enter a memo.";
  if (!plans.some((name) => name === draft.plan)) return "Choose a plan.";
  const next = makeInvoice(rows.length, draft);
  if (!canSaveInvoice(next, rows)) return "Check your customer, collector and due date.";
  return next;
}

export function paymentState(row: BillingRecord) {
  if (row.stage === "void") return "Void";
  if (!invoiceBalance(row)) return "Paid";
  return row.due < statementDate ? "Past due" : "Open";
}
export function dueLabel(row: BillingRecord) {
  const status = paymentState(row);
  if (status === "Void" || status === "Paid") return status;
  const days = invoiceDaySpan(statementDate, row.due);
  return days < 0 ? -days + "d overdue" : days === 0 ? "Due today" : "Due in " + days + "d";
}
export function statement(rows: BillingRecord[]) {
  const late = rows.filter((row) => paymentState(row) === "Past due");
  const open = rows.filter((row) => paymentState(row) === "Open");
  const total = (items: BillingRecord[]) =>
    items.reduce((sum, item) => sum + invoiceBalance(item), 0);
  return {
    open,
    late,
    current: total(open),
    overdue: total(late),
    total: total(rows),
    paid: rows.reduce((sum, item) => sum + invoicePaid(item), 0),
    oldest: Math.max(0, ...late.map((row) => invoiceDaySpan(row.due, statementDate))),
  };
}

export type CollectionChange =
  | { type: "assign"; owner: string; remind: boolean }
  | { type: "void" | "remind" | "recover" };

export function changeInvoices(
  rows: BillingRecord[],
  ids: string[],
  change: CollectionChange,
): BillingRecord[] {
  return rows.map((row) => {
    if (!ids.includes(row.id) || !invoiceBalance(row)) return row;
    const events = row.events.slice();
    function add(type: InvoiceEvent["type"], note: string) {
      events.push({ id: "event-" + events.length, type, day: statementDate, note });
    }
    if (change.type === "void") {
      add("note", "Invoice voided. No payment will be collected.");
      return { ...row, stage: "void", events };
    }
    if (change.type === "recover") {
      if (paymentState(row) !== "Past due" || events.some((event) => event.type === "collections"))
        return row;
      add("collections", "Recovery started in this preview.");
    }
    if (change.type === "assign") {
      const owner = invoiceOwners.find((item) => item.id === change.owner);
      if (!owner) return row;
      if (row.owner !== owner.id) add("note", "Assigned to " + owner.name + ".");
      if (change.remind) add("reminder", "Local reminder queued for " + owner.name + ".");
      return { ...row, owner: owner.id, contact: owner.name + " · " + row.account, events };
    }
    if (change.type === "remind")
      add("reminder", "Local reminder queued for " + invoiceOwner(row.owner).name + ".");
    return { ...row, events };
  });
}

export function invoiceExport(row: BillingRecord) {
  return {
    Customer: invoiceCustomer(row.customer).name,
    Account: row.account,
    Invoice: row.id,
    Plan: row.plan,
    USD: (row.total / 100).toFixed(2),
    Due: row.due,
    Status: paymentState(row),
    Collector: invoiceOwner(row.owner).name,
    Memo: row.description,
  };
}
