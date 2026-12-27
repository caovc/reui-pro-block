// Statement and action alert use the free ReUI c-alert-4 composition, MIT (c) Keenthemes.
import { useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Ban,
  Building2,
  Download,
  Ellipsis,
  Eye,
  Mail,
  Plus,
  ReceiptText,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import type { BlockProps } from "@/data/types";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { createFilterQuery } from "@/components/reui/filters/filters-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { exportDashboard } from "../application/dash-shared-csv";
import { MetricMenu } from "../application/metrics-gauge-menu";
import { ExampleConfirmation } from "../application/preferences-keys-confirm";
import { InvoiceCustomerCell } from "./grid-advanced-invoice-manager-controls";
import {
  invoiceBalance,
  invoiceCustomer,
  invoiceDate,
  invoiceMoney,
  invoiceOwner,
  invoiceOwners,
} from "./grid-advanced-invoice-manager-model";
import { domainSelectionColumn, type DomainColumn } from "./grid-advanced-model-grid";
import GridBlock from "./grid";
import { NativeTable } from "./grid-base-engine";
import { choiceField, initialRule, searchField, useLedger } from "./ops-ledger";
import { LedgerFilters, LedgerGrid, LedgerPager } from "./ops-ledger-grid";
import { Assignment, InvoiceDetails, InvoiceForm, StatementSheet } from "./meter-invoice-panels";
import {
  changeInvoices,
  dueLabel,
  invoiceExport,
  paymentState,
  plans,
  statement,
  statementInvoices,
  type BillingRecord,
  type CollectionChange,
} from "./meter-invoices-model";

type Panel = {
  kind: "create" | "statement" | "details" | "assign" | "void" | "recovery";
  anchor: HTMLElement | null;
  id?: string;
};
const filters = [
  searchField("customer", "Customer", <Building2 />),
  choiceField("status", "Status", ["Open", "Past due", "Paid", "Void"]),
  choiceField("plan", "Plan", plans),
  choiceField(
    "collector",
    "Collector",
    invoiceOwners.map((owner) => owner.name),
  ),
];

function money(cents: number) {
  return invoiceMoney(cents, "USD", cents % 100 !== 0);
}

export default function InvoiceLedger({ block }: BlockProps) {
  const [customers, setCustomers] = useState(false);
  const navigation = useRef<HTMLButtonElement>(null);
  const navigating = useRef(false);
  function switchView() {
    navigating.current = true;
    setCustomers((value) => !value);
  }
  useLayoutEffect(() => {
    if (navigating.current) {
      navigation.current?.focus();
      navigating.current = false;
    }
  }, [customers]);
  const [items, setItems] = useState(statementInvoices);
  const [panel, setPanel] = useState<Panel | null>(null);
  const fallback = useRef<HTMLButtonElement>(null);
  const summary = statement(items);
  const active = items.find((item) => item.id === panel?.id);
  const close = () => setPanel(null);
  function apply(ids: string[], change: CollectionChange) {
    setItems((current) => changeInvoices(current, ids, change));
    toast.success(
      change.type === "void"
        ? "Invoice voided"
        : change.type === "remind"
          ? "Reminder queued locally"
          : change.type === "recover"
            ? "Recovery started locally"
            : "Selected invoices updated",
    );
  }
  function details(item: BillingRecord, anchor: HTMLElement | null) {
    setPanel({ kind: "details", id: item.id, anchor });
  }
  const columns: DomainColumn<BillingRecord>[] = [
    { ...domainSelectionColumn<BillingRecord>((row) => row.id), size: 43 },
    {
      id: "customer",
      header: "Customer",
      size: 337,
      accessorFn: (row) => invoiceCustomer(row.customer).name,
      cell: ({ row }) => (
        <InvoiceCustomerCell
          invoice={row.original}
          openCount={1}
          onOpen={(anchor) => details(row.original, anchor)}
        />
      ),
    },
    {
      accessorKey: "id",
      header: "Invoice",
      size: 189,
      cell: ({ row: { original: item } }) => (
        <div>
          <div className="font-medium">{item.id}</div>
          <p className="truncate text-xs text-muted-foreground" title={item.description}>
            {item.description}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "plan",
      header: "Plan",
      size: 119,
      cell: ({ row }) => (
        <Badge variant="outline" className="gap-1 font-normal">
          <i
            className={cn(
              "size-1.5 rounded-full",
              row.original.plan === "Growth"
                ? "bg-sky-500"
                : row.original.plan === "Scale"
                  ? "bg-emerald-500"
                  : "bg-violet-500",
            )}
          />
          {row.original.plan}
        </Badge>
      ),
    },
    {
      accessorKey: "total",
      header: "Amount",
      size: 230,
      cell: ({ row }) => (
        <div>
          <p className="font-medium tabular-nums">{money(row.original.total)}</p>
          <p className="text-xs text-muted-foreground">{row.original.payment}</p>
        </div>
      ),
    },
    {
      accessorKey: "due",
      header: "Due",
      size: 153,
      cell: ({ row: { original: item } }) => (
        <div>
          <p
            className={cn(
              paymentState(item) === "Past due"
                ? "text-destructive"
                : paymentState(item) === "Open" &&
                    item.due <= "2026-06-22" &&
                    "text-amber-600 dark:text-amber-400",
            )}
          >
            {dueLabel(item)}
          </p>
          <p className="text-xs text-muted-foreground">{invoiceDate(item.due)}</p>
        </div>
      ),
    },
    {
      id: "status",
      accessorFn: paymentState,
      header: "Status",
      size: 130,
      cell: ({ row }) => {
        const state = paymentState(row.original);
        return (
          <Badge
            variant={
              state === "Past due"
                ? "destructive-light"
                : state === "Paid"
                  ? "success-light"
                  : state === "Open"
                    ? "focus-light"
                    : "secondary"
            }
          >
            {state}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      header: () => null,
      size: 60,
      enableHiding: false,
      enableSorting: false,
      cell: ({ row: { original: item } }) => (
        <MetricMenu
          label={"Invoice actions for " + item.id}
          triggerIcon={Ellipsis}
          items={[
            {
              name: "View invoice",
              icon: Eye,
              dialog: true,
              run: (anchor) => details(item, anchor),
            },
            {
              name: "Send reminder",
              icon: Mail,
              disabled: !invoiceBalance(item),
              run: () => apply([item.id], { type: "remind" }),
            },
            {
              name: "Void invoice",
              icon: Ban,
              separator: true,
              destructive: true,
              dialog: true,
              disabled: !invoiceBalance(item),
              run: (anchor) => setPanel({ kind: "void", anchor, id: item.id }),
            },
          ]}
        />
      ),
    },
  ];
  const ledger = useLedger({
    columns,
    records: items,
    pageSize: 6,
    order: [],
    initial: initialRule("customer"),
    fields: (row) => ({
      customer: invoiceCustomer(row.customer).name,
      status: paymentState(row),
      plan: row.plan,
      collector: invoiceOwner(row.owner).name,
    }),
  });
  const { table, query, update, selected, clearSelection } = ledger;
  const outstanding = summary.open.length + summary.late.length;
  const selectedOpen = selected.filter((item) => invoiceBalance(item) > 0);
  const exportRows = selected.length ? selected : ledger.rows;
  const pending = summary.late.filter(
    (row) => !row.events.some((event) => event.type === "collections"),
  );
  function pastDue() {
    update(initialRule("status", "is", "Past due"));
  }
  if (customers) {
    return (
      <main
        aria-label="Billing customers"
        className="reui-reference mx-auto flex w-full min-w-0 max-w-[1320px] flex-col gap-4 p-3 md:p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg font-semibold">Billing customers</h1>
          <Button ref={navigation} variant="outline" size="sm" onClick={switchView}>
            <ArrowLeft /> Back to invoices
          </Button>
        </div>
        <GridBlock block={block} />
      </main>
    );
  }
  return (
    <main
      aria-label={block.name}
      className="reui-reference mx-auto flex w-full min-w-0 max-w-[1320px] flex-col gap-4 px-3 py-3 text-sm md:px-4 md:py-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-lg font-semibold tracking-tight">Billing</h1>
            <Badge variant={outstanding ? "warning-light" : "success-light"}>
              {money(summary.total)} outstanding
            </Badge>
          </div>
          <p className="text-muted-foreground">
            June 2026 statement · {outstanding} invoices outstanding
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          disabled={!exportRows.length}
          onClick={() => exportDashboard("invoice-ledger", exportRows.map(invoiceExport))}
        >
          <Download /> Export
        </Button>
      </header>
      <Card className="gap-0 overflow-hidden py-0 shadow-none">
        <div className="grid gap-5 px-5 py-4 lg:grid-cols-[3fr_2fr]">
          <div className="flex items-start gap-3">
            <IconTile size="sm" className="shrink-0 text-muted-foreground">
              <ReceiptText />
            </IconTile>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-medium">June 2026</h2>
                <Badge variant={summary.late.length ? "warning-light" : "success-light"}>
                  {summary.late.length ? "Action needed" : "Up to date"}
                </Badge>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Outstanding balance
                </p>
                <p className="text-2xl font-semibold tabular-nums">{money(summary.total)}</p>
              </div>
              <p className="text-muted-foreground">
                {items.length} invoices this billing cycle
                {summary.oldest ? ", oldest past due " + summary.oldest + " days" : ""}.
              </p>
            </div>
          </div>
          <dl className="grid grid-cols-2 items-center gap-3 max-lg:border-t max-lg:pt-4 lg:border-s lg:ps-5">
            {[
              ["Current", money(summary.current)],
              ["Overdue", money(summary.overdue)],
              ["Collected", money(summary.paid)],
              ["Next payout", "Jun 30"],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {label}
                </dt>
                <dd className="mt-0.5 font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/40 px-5 py-2.5">
          <p className="text-muted-foreground">Statement closes June 30 · auto-collection on.</p>
          <Button
            variant="outline"
            size="sm"
            onClick={(event) => setPanel({ kind: "statement", anchor: event.currentTarget })}
          >
            View statement
          </Button>
        </div>
      </Card>
      {!!summary.late.length && (
        <Alert variant="warning" className="rounded-xl">
          <TriangleAlert />
          <AlertTitle>Past due recovery</AlertTitle>
          <AlertDescription>
            {money(summary.overdue)} overdue across {summary.late.length}{" "}
            {summary.late.length === 1 ? "invoice" : "invoices"}, oldest {summary.oldest} days past
            due.
          </AlertDescription>
          <AlertAction className="flex-wrap">
            <Button size="sm" variant="outline" onClick={pastDue}>
              View past due
            </Button>
            <Button
              size="sm"
              disabled={!pending.length}
              onClick={(event) => setPanel({ kind: "recovery", anchor: event.currentTarget })}
            >
              {pending.length ? "Start recovery" : "Recovery active"}
            </Button>
          </AlertAction>
        </Alert>
      )}
      <LedgerGrid table={table} empty="No invoices match your filters.">
        <section className="min-w-0 overflow-hidden rounded-xl border">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3">
            <div>
              <h2 className="text-base font-medium">Invoice Ledger</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {summary.open.length} open · {summary.late.length} past due
              </p>
            </div>
            <Button
              size="sm"
              ref={fallback}
              onClick={(event) => setPanel({ kind: "create", anchor: event.currentTarget })}
            >
              <Plus /> New invoice
            </Button>
          </div>
          <LedgerFilters label="Filter invoices" query={query} update={update} fields={filters} />
          {!!selected.length && (
            <div className="flex flex-wrap items-center gap-2 border-b bg-muted/35 px-3 py-2">
              <span className="me-auto">
                {selected.length} selected · {selectedOpen.length} outstanding
              </span>
              <Button size="sm" variant="outline" onClick={clearSelection}>
                Clear selection
              </Button>
              <Button
                size="sm"
                disabled={!selectedOpen.length}
                onClick={(event) => setPanel({ kind: "assign", anchor: event.currentTarget })}
              >
                Update selected
              </Button>
            </div>
          )}
          <NativeTable />
          <div className="border-t">
            <LedgerPager />
          </div>
        </section>
      </LedgerGrid>
      <Button
        ref={navigation}
        className="self-start text-muted-foreground"
        variant="ghost"
        size="sm"
        onClick={switchView}
      >
        <Building2 /> Manage customers
      </Button>
      {panel?.kind === "create" && (
        <InvoiceForm
          rows={items}
          close={close}
          returnTo={panel.anchor}
          save={(row) => {
            setItems((previous) => [row, ...previous]);
            update(createFilterQuery());
            table.setSorting([]);
            close();
            toast.success("Created " + row.id);
          }}
        />
      )}
      {panel?.kind === "details" && active && (
        <InvoiceDetails
          row={active}
          returnTo={panel.anchor}
          close={close}
          remind={() => apply([active.id], { type: "remind" })}
        />
      )}
      {panel?.kind === "statement" && (
        <StatementSheet rows={items} close={close} returnTo={panel.anchor} />
      )}
      {panel?.kind === "assign" && !!selectedOpen.length && (
        <Assignment
          selected={selectedOpen}
          returnTo={panel.anchor}
          close={close}
          apply={(change) => {
            apply(
              selectedOpen.map((row) => row.id),
              change,
            );
            clearSelection();
            close();
            fallback.current?.focus();
          }}
        />
      )}
      {panel?.kind === "void" && active && (
        <ExampleConfirmation
          title="Void invoice?"
          description={
            active.id +
            " will be excluded from the outstanding balance. This changes the local preview only."
          }
          label="Void invoice"
          destructive
          anchor={panel.anchor}
          fallback={fallback}
          close={close}
          apply={() => {
            apply([active.id], { type: "void" });
            clearSelection();
          }}
        />
      )}
      {panel?.kind === "recovery" && (
        <ExampleConfirmation
          title="Start recovery?"
          description={
            "Queue follow-up for " +
            pending.length +
            " past due invoices. No messages or payment requests will be sent."
          }
          label="Start recovery"
          anchor={null}
          fallback={fallback}
          close={close}
          apply={() => {
            apply(
              pending.map((row) => row.id),
              { type: "recover" },
            );
            pastDue();
          }}
        />
      )}
    </main>
  );
}
