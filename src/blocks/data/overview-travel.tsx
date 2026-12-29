import { ArrowUp, ArrowDown, Download, Plus, X } from "lucide-react";
import type { BlockProps } from "@/data/types";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { exportDashboard } from "../application/dash-shared-csv";
import { Choice, GridSearch } from "./grid-advanced-shared";
import { DomainGridSurface, useDomainGrid, type DomainColumn } from "./grid-advanced-model-grid";
import { ConfirmPeople, Initials } from "./members-controls";
import { euro, filters, trips, type OrderRow } from "./overview-travel-model";
import { useTravel, type TravelFlow } from "./overview-travel-state";
import {
  Issued,
  TravelActions,
  TravelBadge,
  TravelHeading,
  TravelTasks,
  Upcoming,
} from "./overview-travel-widgets";
import { EventView, OrderView } from "./overview-travel-details";
import { TravelWizard } from "./overview-travel-wizard";
import "../reference.css";

function Performance({ flow }: { flow: TravelFlow }) {
  const { orders, revenue, readiness, risk } = flow.summary;
  const items = [
    { name: "Orders", value: orders, prior: 18 },
    { name: "Revenue", value: revenue, prior: 92400 },
    { name: "Fulfillment", value: readiness, prior: 61 },
    { name: "At Risk", value: risk, prior: 2 },
  ];
  return (
    <Frame spacing="sm">
      <TravelHeading title="Performance" detail="Last 30 days against the prior 30" />
      <div className="grid grid-cols-2 gap-1 md:grid-cols-4">
        {items.map(({ name, value, prior }) => {
          const format = (n: number) =>
            name === "Revenue" ? euro(n) : n + (name === "Fulfillment" ? "%" : "");
          const delta =
            name === "Fulfillment" ? value - prior : Math.round((100 * (value - prior)) / prior);
          const better = name === "At Risk" ? delta < 0 : delta > 0;
          const Icon = delta >= 0 ? ArrowUp : ArrowDown;
          return (
            <FramePanel
              key={name}
              role="article"
              aria-label={name}
              className="grid min-w-0 gap-2 p-3 min-[390px]:p-4"
            >
              <h2 className="text-sm font-medium text-muted-foreground">{name}</h2>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="text-xl font-semibold tracking-tight wrap-anywhere min-[390px]:text-2xl">
                  {format(value)}
                </span>
                <Badge
                  variant={
                    delta === 0 ? "secondary" : better ? "success-light" : "destructive-light"
                  }
                >
                  <Icon />
                  {Math.abs(delta)}
                  {name === "Fulfillment" ? " pts" : "%"}
                  <span className="sr-only">
                    {" "}
                    {delta === 0 ? "unchanged from" : better ? "better than" : "worse than"} the
                    prior 30 days
                  </span>
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">Prior 30 days: {format(prior)}</p>
            </FramePanel>
          );
        })}
      </div>
    </Frame>
  );
}

function orderColumns(flow: TravelFlow): DomainColumn<OrderRow>[] {
  return [
    {
      id: "order",
      accessorKey: "name",
      header: "Order",
      size: 255,
      meta: { autoSize: true, cellClassName: "py-1.5" },
      cell: ({ row: { original: row } }) => (
        <Button
          id={"travel-" + row.id}
          variant="link"
          aria-label={"Open " + row.id}
          className="flex h-auto w-full min-w-0 justify-start gap-2 p-0 text-start text-foreground hover:no-underline"
          onClick={(event) => {
            event.stopPropagation();
            flow.open(row.id, event.currentTarget);
          }}
        >
          <Initials name={row.name} />
          <span className="grid min-w-0 gap-0.5">
            <span className="truncate">{row.name}</span>
            <span className="text-xs font-normal text-muted-foreground">
              {row.id} · {row.travelers} {row.travelers === 1 ? "traveler" : "travelers"}
            </span>
          </span>
        </Button>
      ),
    },
    {
      id: "event",
      header: "Event",
      accessorFn: (row) => trips[row.trip].name,
      size: 186,
      cell: ({ row: { original: row } }) => (
        <div className="grid gap-0.5">
          <p className="truncate font-medium" title={trips[row.trip].name}>
            {trips[row.trip].name}
            <span className="sr-only">, {trips[row.trip].country}</span>
          </p>
          <p className="text-xs text-muted-foreground">{trips[row.trip].date}</p>
        </div>
      ),
    },
    {
      accessorKey: "total",
      header: "Total",
      size: 92,
      meta: { cellClassName: "text-end font-medium tabular-nums" },
      cell: ({ row }) => euro(row.original.total),
    },
    {
      id: "fulfilled",
      header: "Fulfillment",
      accessorFn: (row) => row.issuedCount / row.lines.length,
      size: 119,
      cell: ({ row: { original: row } }) => (
        <Issued issued={row.issuedCount} items={row.lines.length} atRisk={row.atRisk} />
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      size: 101,
      cell: ({ row }) => <TravelBadge order={row.original} />,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      size: 54,
      enableSorting: false,
      cell: ({ row }) => <TravelActions flow={flow} order={row.original} />,
    },
  ];
}

export default function TravelOverview(_props: BlockProps) {
  const flow = useTravel();
  const { panel, selected, fallback, controls, trip } = flow;
  const table = useDomainGrid({
    data: flow.data,
    columns: orderColumns(flow),
    pagination: flow.pagination,
    onPaginationChange: flow.page,
    sorting: flow.sorting,
    onSortingChange: (next) => {
      flow.sort(next);
      flow.first();
    },
  });
  function exportOrders() {
    exportDashboard(
      "travel-orders",
      table.getSortedRowModel().rows.map(({ original: row }) => ({
        Order: row.id,
        Customer: row.name,
        Travelers: row.travelers,
        Event: trips[row.trip].name,
        Location: trips[row.trip].country,
        Total: row.total,
        Issued: row.issuedCount,
        Items: row.lines.length,
        Status: row.status,
        Balance: row.due,
      })),
    );
  }
  return (
    <main
      aria-label="Travel operations"
      className="reui-reference mx-auto grid w-full max-w-[82rem] min-w-0 gap-4 bg-background px-4 py-5 text-sm text-foreground"
    >
      <header className="mb-1 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Operations</h1>
          <p className="text-muted-foreground">Orders, events and tasks for Oct 19</p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" disabled={!flow.data.length} onClick={exportOrders}>
            <Download />
            Export
          </Button>
          <Button
            ref={fallback}
            size="sm"
            aria-label="New Order"
            className="max-sm:size-7 max-sm:p-0"
            onClick={(event) => flow.show({ kind: "new" }, event.currentTarget)}
          >
            <Plus />
            <span className="hidden sm:inline">New Order</span>
          </Button>
        </div>
      </header>
      <Performance flow={flow} />
      <div className="grid min-w-0 gap-4 lg:grid-cols-[2fr_1fr]">
        <Frame
          role="region"
          aria-label="Recent Orders"
          id="travel-orders"
          tabIndex={-1}
          spacing="sm"
          className="min-w-0"
        >
          <TravelHeading
            title="Recent Orders"
            detail={
              flow.data.length +
              (flow.data.length === 1 ? " order" : " orders") +
              " in the last 30 days"
            }
          >
            <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
              <div className="w-full min-w-0 sm:w-52">
                <GridSearch
                  label="Search orders by customer, order or event"
                  placeholder="Search orders"
                  value={flow.search}
                  onChange={flow.setSearch}
                />
              </div>
              <Choice
                label="Filter orders by status"
                options={filters}
                value={flow.filter}
                onChange={flow.setFilter}
                className="min-w-36"
              />
            </div>
          </TravelHeading>
          <FramePanel className="min-w-0 p-0">
            {trip >= 0 && (
              <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2">
                <Badge variant="secondary">{trips[trip].name}</Badge>
                <Button variant="ghost" size="sm" onClick={() => flow.applyEvent(-1)}>
                  <X />
                  Clear event
                </Button>
              </div>
            )}
            <DomainGridSurface
              table={table}
              layout={{ dense: true, headerBorder: true }}
              className="[&_thead_th:not(:last-child)]:border-e [&_tbody_td]:py-1.5"
              scrollArea="horizontal"
              onRowClick={(row) => flow.open(row.id, document.getElementById("travel-" + row.id))}
              paginationControls={{ sizes: [5, 10, 20, 50], className: "sm:py-1.5" }}
            />
          </FramePanel>
        </Frame>
        <aside className="grid min-w-0 content-start gap-4">
          <Upcoming flow={flow} />
          <TravelTasks flow={flow} />
        </aside>
      </div>
      {panel?.kind === "new" && <TravelWizard controls={controls} create={flow.create} />}
      {panel?.kind === "event" && <EventView flow={flow} trip={panel.trip} />}
      {panel?.kind === "order" && selected && <OrderView flow={flow} order={selected} />}
      {panel?.kind === "cancel" && selected && (
        <ConfirmPeople
          controls={controls}
          title="Cancel order?"
          description={
            selected.id +
            " will be removed from active bookings and revenue in this demo. No refund or email will be sent."
          }
          accept="Cancel order"
          onAccept={() => flow.change(selected.id, "cancel")}
        />
      )}
    </main>
  );
}
