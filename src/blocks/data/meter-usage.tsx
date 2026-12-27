import { useState } from "react";
import { format } from "date-fns";
import { Building2, Copy, Database, Ellipsis, Eye, FileDown, Search } from "lucide-react";
import type { BlockProps } from "@/data/types";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";
import { IconStack } from "@/components/reui/icon-stack";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Empty, EmptyDescription, EmptyTitle } from "@/components/ui/empty";
import { MetricMenu } from "../application/metrics-gauge-menu";
import { DashboardDialog } from "../application/dash-shared";
import { invoiceCustomers, invoiceDate, invoiceMoney } from "./grid-advanced-invoice-manager-model";
import { domainSelectionColumn, type DomainColumn } from "./grid-advanced-model-grid";
import { NativeTable } from "./grid-base-engine";
import { LedgerColumns, LedgerFilters, LedgerGrid, LedgerPager } from "./ops-ledger-grid";
import { choiceField, copyLedgerId, initialRule, searchField, useLedger } from "./ops-ledger";
import { RecordDetails } from "./ops-record";
import { ExportEvents, MeterTree, UsagePeriod } from "./meter-usage-controls";
import {
  rates,
  scopeEvents,
  usageQuantity,
  type UsageEvent,
  type MeterScope,
} from "./meter-usage-model";

const period = { from: new Date(2026, 5, 9), to: new Date(2026, 5, 12) };
const filters = [
  searchField("customer", "Customer", <Search />),
  searchField("id", "Event"),
  choiceField("meter", "Meter", Object.keys(rates)),
  choiceField("plan", "Plan", ["Growth", "Scale", "Enterprise"]),
  choiceField("allowance", "Allowance", ["Within", "Over"]),
];
function Account({ event }: { event: UsageEvent }) {
  return (
    <div className="flex items-center gap-2">
      <IconTile size="sm" className="shrink-0 shadow-xs">
        <Building2 />
      </IconTile>
      <div className="min-w-0">
        <p className="truncate font-medium">{event.customer}</p>
        <p className="truncate text-xs text-muted-foreground">
          {event.account} · {event.plan}
        </p>
      </div>
    </div>
  );
}
function Inspector({
  event,
  returnTo,
  close,
}: {
  event: UsageEvent;
  returnTo: HTMLElement | null;
  close: () => void;
}) {
  const owner = invoiceCustomers.find((customer) => customer.name === event.customer)?.contact;
  return (
    <DashboardDialog
      title={event.id}
      description={event.meter + " usage recorded " + invoiceDate(event.date) + ", " + event.time}
      returnTo={returnTo}
      onClose={close}
    >
      <Account event={event} />
      <RecordDetails
        items={[
          ["Meter", event.meter + " · MTR-" + event.meter.replaceAll(" ", "-").toUpperCase()],
          ["Subscription", event.plan + " · " + event.cycle + " · " + event.subscription],
          ["Quantity", usageQuantity(event)],
          ["Amount", invoiceMoney(event.cents, "USD", true)],
          ["Allowance", event.allowance],
          ["Account Owner", owner],
        ]}
      />
      <div className="flex justify-end">
        <Button variant="outline" onClick={close}>
          Close
        </Button>
      </div>
    </DashboardDialog>
  );
}

export default function UsageLedger({ block }: BlockProps) {
  const [scope, setScope] = useState<MeterScope>("All Meters");
  const [range, setRange] = useState(period);
  const [active, setActive] = useState<{ event: UsageEvent; anchor: HTMLElement | null } | null>(
    null,
  );
  const [exporting, setExporting] = useState<HTMLElement | null>(null);
  const records = scopeEvents(
    scope,
    format(range.from, "yyyy-MM-dd"),
    format(range.to, "yyyy-MM-dd"),
  );
  const columns: DomainColumn<UsageEvent>[] = [
    { ...domainSelectionColumn<UsageEvent>((event) => event.id), size: 32 },
    {
      accessorKey: "id",
      header: "Event",
      size: 130,
      cell: ({ row: { original: event } }) => (
        <div className="space-y-1">
          <button
            className="block rounded-sm font-mono text-xs hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            onClick={(e) => setActive({ event, anchor: e.currentTarget })}
          >
            {event.id}
          </button>
          <p className="text-xs text-muted-foreground">
            {invoiceDate(event.date)}, {event.time}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "customer",
      header: "Customer",
      size: 245,
      cell: ({ row }) => <Account event={row.original} />,
    },
    {
      accessorKey: "subscription",
      header: "Subscription",
      size: 176,
      cell: ({ row: { original: event } }) => (
        <div className="space-y-0.5">
          <p className="font-medium">
            {event.plan} · {event.cycle}
          </p>
          <p className="text-xs text-muted-foreground">{event.subscription}</p>
        </div>
      ),
    },
    {
      id: "usage",
      accessorFn: (event) => (event.meter === "API Calls" ? event.usage * 1000 : event.usage),
      header: "Usage",
      size: 128,
      cell: ({ row: { original: event } }) => (
        <div className="space-y-0.5">
          <p className="text-muted-foreground">
            <span className="font-medium text-foreground">
              {usageQuantity(event).split(" ")[0]}
            </span>{" "}
            {rates[event.meter].unit}
          </p>
          <p className="text-xs text-muted-foreground">{event.meter}</p>
        </div>
      ),
    },
    {
      accessorKey: "cents",
      header: "Amount",
      size: 112,
      cell: ({ row: { original: event } }) => (
        <span
          className={event.allowance === "Over" ? "font-medium text-destructive" : "font-medium"}
        >
          {invoiceMoney(event.cents, "USD", true)}
        </span>
      ),
    },
    {
      accessorKey: "allowance",
      header: "Allowance",
      size: 118,
      cell: ({ row: { original: event } }) => (
        <Badge
          variant="outline"
          className={
            event.allowance === "Over"
              ? "text-destructive"
              : "text-emerald-800 dark:text-emerald-300"
          }
        >
          {event.allowance}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: () => null,
      enableSorting: false,
      enableHiding: false,
      size: 48,
      cell: ({ row: { original: event } }) => (
        <MetricMenu
          label={"Usage event actions for " + event.id}
          triggerIcon={Ellipsis}
          items={[
            {
              name: "View Event",
              icon: Eye,
              dialog: true,
              run: (anchor) => setActive({ event, anchor }),
            },
            { name: "Copy ID", icon: Copy, run: () => void copyLedgerId(event.id) },
          ]}
        />
      ),
    },
  ];
  const { table, rows, query, update, selected, resetPage } = useLedger({
    records,
    columns,
    pageSize: 10,
    order: [{ id: "id", desc: true }],
    initial: initialRule("customer"),
    fields: ({ id, customer, meter, plan, allowance }) => ({
      id,
      customer,
      meter,
      plan,
      allowance,
    }),
  });
  function reset() {
    setScope("All Meters");
    setRange(period);
    update(initialRule("customer"));
  }
  const narrowed =
    scope !== "All Meters" ||
    range !== period ||
    query.rules.some((rule) => rule.type === "group" || rule.value !== undefined);
  const reportRows = selected.length ? selected : rows;
  const label =
    scope + " · " + format(range.from, "MMM d, yyyy") + " to " + format(range.to, "MMM d, yyyy");

  return (
    <main
      aria-label={block.name}
      className="reui-reference mx-auto w-full min-w-0 max-w-[1320px] p-3 md:p-4"
    >
      <Frame className="min-w-0">
        <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2 px-3 py-1.5">
          <div className="space-y-0.5">
            <FrameTitle>
              <h1>Usage Ledger</h1>
            </FrameTitle>
            <Breadcrumb>
              <BreadcrumbList className="gap-1.5 text-xs">
                <BreadcrumbItem>Meters</BreadcrumbItem>
                <BreadcrumbSeparator>/</BreadcrumbSeparator>
                <BreadcrumbItem>{scope}</BreadcrumbItem>
                <BreadcrumbSeparator>/</BreadcrumbSeparator>
                <BreadcrumbItem>
                  <BreadcrumbPage className="text-muted-foreground">
                    <span role="status">
                      {rows.length} Events
                      {selected.length ? " · " + selected.length + " selected" : ""}
                    </span>
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <div className="flex min-w-0 flex-wrap gap-2">
            <UsagePeriod
              value={range}
              change={(value) => {
                setRange(value);
                resetPage();
              }}
            />
            <Button
              size="sm"
              disabled={!rows.length}
              onClick={(event) => setExporting(event.currentTarget)}
            >
              <FileDown />
              Export
            </Button>
          </div>
        </FrameHeader>
        <FramePanel className="grid min-w-0 p-0 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <aside className="min-w-0 border-b lg:border-e lg:border-b-0">
            <MeterTree
              value={scope}
              change={(value) => {
                setScope(value);
                resetPage();
              }}
            />
          </aside>
          <div className="min-w-0">
            <LedgerGrid table={table} empty="No usage events." dividers>
              <LedgerFilters fields={filters} query={query} update={update} clear={false}>
                {narrowed && (
                  <Button variant="outline" size="sm" onClick={reset}>
                    Clear
                  </Button>
                )}
                <LedgerColumns table={table} />
              </LedgerFilters>
              {rows.length ? (
                <>
                  <NativeTable />
                  <LedgerPager />
                </>
              ) : (
                <Empty className="min-h-72">
                  <IconStack>
                    <Database />
                  </IconStack>
                  <EmptyTitle>No usage events</EmptyTitle>
                  <EmptyDescription>
                    There are no events for this meter, period and filter combination.
                  </EmptyDescription>
                  <Button size="sm" variant="outline" onClick={reset}>
                    Reset filters
                  </Button>
                </Empty>
              )}
            </LedgerGrid>
          </div>
        </FramePanel>
      </Frame>
      {active && (
        <Inspector event={active.event} returnTo={active.anchor} close={() => setActive(null)} />
      )}
      {exporting && (
        <ExportEvents
          events={reportRows}
          label={label}
          returnTo={exporting}
          close={() => setExporting(null)}
        />
      )}
    </main>
  );
}
