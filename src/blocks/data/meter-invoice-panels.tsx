// Collection path follows free ReUI c-timeline-3, MIT (c) Keenthemes.
import { useId, useState } from "react";
import { Badge } from "@/components/reui/badge";
import {
  Timeline,
  TimelineContent,
  TimelineDate,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from "@/components/reui/timeline";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { DashboardDialog } from "../application/dash-shared";
import { Identity } from "./grid-base-common";
import { InvoiceDateField, InvoiceSelect } from "./grid-advanced-invoice-manager-controls";
import {
  invoiceBalance,
  invoiceCustomer,
  invoiceCustomers,
  invoiceDate,
  invoiceMoney,
  invoiceOwner,
  invoiceOwners,
} from "./grid-advanced-invoice-manager-model";
import { RecordDetails, RecordSheet } from "./ops-record";
import {
  createInvoice,
  dueLabel,
  invoiceDraft,
  paymentState,
  plans,
  statement,
  type BillingRecord,
  type CollectionChange,
} from "./meter-invoices-model";

type Panel = { returnTo: HTMLElement | null; close: () => void };
const collectors = invoiceOwners.map((owner) => ({ value: owner.id, label: owner.name }));

export function InvoiceForm({
  rows,
  save,
  returnTo,
  close,
}: Panel & { rows: BillingRecord[]; save: (invoice: BillingRecord) => void }) {
  const form = useId();
  const [draft, setDraft] = useState(invoiceDraft);
  const [error, setError] = useState("");
  return (
    <RecordSheet
      title="New invoice"
      description="Create an invoice for this local statement. No payment will be requested."
      returnTo={returnTo}
      close={close}
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form={form}>
            Create invoice
          </Button>
        </>
      }
    >
      <form
        className="grid gap-4"
        id={form}
        onSubmit={(event) => {
          event.preventDefault();
          const next = createInvoice(rows, draft);
          if (typeof next === "string") {
            setError(next);
            return;
          }
          save(next);
        }}
      >
        <InvoiceSelect
          field
          label="Customer"
          value={draft.customer}
          onChange={(customer) => setDraft({ ...draft, customer })}
          options={invoiceCustomers.map((customer) => ({
            value: customer.id,
            label: customer.name,
          }))}
        />
        <InvoiceSelect
          field
          label="Plan"
          value={draft.plan}
          onChange={(plan) => setDraft({ ...draft, plan })}
          options={plans.map((value) => ({ value, label: value }))}
        />
        <Field>
          <FieldLabel htmlFor={form + "amount"}>Amount (USD)</FieldLabel>
          <Input
            id={form + "amount"}
            value={draft.amount}
            inputMode="decimal"
            placeholder="0.00"
            onChange={(event) => {
              setDraft({ ...draft, amount: event.target.value });
              setError("");
            }}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={form + "memo"}>Memo</FieldLabel>
          <Input
            id={form + "memo"}
            value={draft.memo}
            maxLength={80}
            onChange={(event) => setDraft({ ...draft, memo: event.target.value })}
          />
        </Field>
        <InvoiceSelect
          field
          label="Collector"
          options={collectors}
          value={draft.owner}
          onChange={(owner) => setDraft({ ...draft, owner })}
        />
        <InvoiceDateField
          label="Due date"
          value={draft.due}
          min="2026-06-16"
          onChange={(due) => setDraft({ ...draft, due })}
        />
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </form>
    </RecordSheet>
  );
}

export function Assignment({
  selected,
  apply,
  close,
  returnTo,
}: Panel & { selected: BillingRecord[]; apply: (change: CollectionChange) => void }) {
  const [owner, setOwner] = useState(selected[0].owner);
  const [remind, setRemind] = useState(false);
  return (
    <DashboardDialog
      title="Update selected invoices"
      description={selected.length + " outstanding invoices. Reminders stay in this preview."}
      returnTo={returnTo}
      onClose={close}
    >
      <InvoiceSelect
        field
        label="Collector"
        options={collectors}
        value={owner}
        onChange={setOwner}
      />
      <label className="flex items-center gap-2 text-sm">
        <Checkbox checked={remind} onCheckedChange={(value) => setRemind(value === true)} />
        Queue payment reminders
      </label>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={close}>
          Cancel
        </Button>
        <Button onClick={() => apply({ type: "assign", owner, remind })}>Apply selected</Button>
      </div>
    </DashboardDialog>
  );
}

export function StatementSheet({ rows, returnTo, close }: Panel & { rows: BillingRecord[] }) {
  const summary = statement(rows);
  return (
    <RecordSheet
      title="June 2026 statement"
      description={rows.length + " invoices in this billing cycle."}
      close={close}
      returnTo={returnTo}
    >
      <RecordDetails
        items={[
          ["Outstanding balance", invoiceMoney(summary.total)],
          ["Current", invoiceMoney(summary.current)],
          ["Overdue", invoiceMoney(summary.overdue)],
          ["Collected", invoiceMoney(summary.paid)],
          ["Next payout", "Jun 30"],
        ]}
      />
      <h3 className="font-medium">Outstanding invoices</h3>
      <ul className="divide-y">
        {[...summary.late, ...summary.open].map((row) => (
          <li key={row.id} className="flex flex-wrap justify-between gap-2 py-2">
            <div>
              <p>{invoiceCustomer(row.customer).name}</p>
              <p className="text-xs text-muted-foreground">
                {row.id} · {dueLabel(row)}
              </p>
            </div>
            <span>{invoiceMoney(row.total, "USD", row.total % 100 !== 0)}</span>
          </li>
        ))}
      </ul>
    </RecordSheet>
  );
}

export function InvoiceDetails({
  row,
  close,
  returnTo,
  remind,
}: Panel & { row: BillingRecord; remind: () => void }) {
  const state = paymentState(row);
  const recovery = row.events.some((event) => event.type === "collections");
  const completion = invoiceBalance(row) ? (recovery ? 72 : state === "Past due" ? 38 : 20) : 100;
  const labels: Record<string, string> = {
    sent: "Invoice issued",
    reminder: "Reminder queued",
    payment: "Payment received",
    collections: "Recovery started",
    note: "Record updated",
  };
  return (
    <RecordSheet
      title={invoiceCustomer(row.customer).name}
      description={row.id + " · " + row.account + " · " + row.description}
      returnTo={returnTo}
      close={close}
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Close
          </Button>
          {invoiceBalance(row) > 0 && <Button onClick={remind}>Send reminder</Button>}
        </>
      }
    >
      <div className="space-y-3 rounded-lg border bg-muted/25 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-muted-foreground">Invoice amount</p>
          <Badge variant="outline">{state}</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <strong className="text-xl font-semibold">
            {invoiceMoney(row.total, "USD", row.total % 100 !== 0)}
          </strong>
          <Badge variant="secondary">{row.plan}</Badge>
          <span className="text-muted-foreground">{dueLabel(row)}</span>
        </div>
        <Progress aria-label="Collection progress" value={completion} />
        <p className="text-xs text-muted-foreground">
          {recovery ? "Recovery active" : "Collection path"} · {completion}% complete
        </p>
      </div>
      <h3 className="font-medium">Record Facts</h3>
      <RecordDetails
        items={[
          ["Invoice", row.id],
          ["Account", row.account],
          ["Issued", invoiceDate(row.issued)],
          ["Due", invoiceDate(row.due)],
          ["Payment", row.payment],
          ["Memo", row.description],
        ]}
      />
      <h3 className="font-medium">Collector</h3>
      <Identity
        name={invoiceOwner(row.owner).name}
        detail={"Billing owner · " + row.account}
        photo={false}
      />
      <h3 className="font-medium">Collection Path</h3>
      <Timeline value={row.events.length} className="ms-6">
        {row.events.map((entry, index) => (
          <TimelineItem key={entry.id} step={index + 1}>
            <TimelineHeader>
              <TimelineSeparator />
              <TimelineDate>{invoiceDate(entry.day)}</TimelineDate>
              <TimelineTitle>{labels[entry.type]}</TimelineTitle>
              <TimelineIndicator />
            </TimelineHeader>
            <TimelineContent>{entry.note}</TimelineContent>
          </TimelineItem>
        ))}
      </Timeline>
    </RecordSheet>
  );
}
