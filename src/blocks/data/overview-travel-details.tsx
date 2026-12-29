import { CreditCard, X } from "lucide-react";
import { Alert, AlertTitle, AlertAction, AlertDescription } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel, FrameFooter } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetClose,
  SheetFooter,
  SheetDescription,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Initials } from "./members-controls";
import { DirectoryDetails, DetailRows } from "./members-details";
import {
  Issued,
  TravelActions,
  TravelBadge,
  TravelHeading,
  TravelTasks,
} from "./overview-travel-widgets";
import { euro, tiers, trips, travelTotals, type OrderRow } from "./overview-travel-model";
import type { TravelFlow } from "./overview-travel-state";

function Fulfillment({
  issued,
  items,
  atRisk = false,
  event = false,
}: {
  issued: number;
  items: number;
  atRisk?: boolean;
  event?: boolean;
}) {
  return (
    <TravelHeading
      title={event ? "Readiness" : "Fulfillment"}
      detail={issued + " of " + items + " items issued"}
    >
      <div className="w-32">
        <Issued issued={issued} items={items} atRisk={atRisk} />
      </div>
    </TravelHeading>
  );
}

export function EventView({ flow, trip }: { flow: TravelFlow; trip: number }) {
  const event = trips[trip];
  const rows = flow.rows
    .filter((row) => row.trip === trip && !row.cancelled)
    .sort((a, b) => Number(a.status === "Fulfilled") - Number(b.status === "Fulfilled"));
  const totals = travelTotals(rows);
  return (
    <DirectoryDetails
      member
      controls={flow.controls}
      title={event.name + ", " + event.country}
      description={event.city}
      actions={
        <>
          <Button variant="outline" onClick={flow.controls.close}>
            Close
          </Button>
          <Button
            onClick={() => {
              flow.applyEvent(trip);
              flow.controls.close();
              requestAnimationFrame(() => document.getElementById("travel-orders")?.focus());
            }}
          >
            Show Orders
          </Button>
        </>
      }
      status={
        <p className="text-sm text-muted-foreground">
          {event.date} · {event.city} · In {event.days} days
        </p>
      }
    >
      <div className="grid min-w-0 gap-4 p-4">
        <Frame spacing="sm">
          <Fulfillment issued={totals.issued} items={totals.items} event />
          <FramePanel>
            <DetailRows
              rows={[
                ["Orders", totals.orders],
                ["Travelers", totals.travelers],
                ["At risk", totals.risk],
                ["Revenue", euro(totals.revenue)],
              ]}
            />
          </FramePanel>
        </Frame>
        <Frame spacing="sm">
          <TravelHeading title="Orders" detail="Open one to fulfill its items" />
          <FramePanel className="p-0">
            <ul className="divide-y">
              {rows.map((row) => (
                <li key={row.id}>
                  <Button
                    variant="ghost"
                    aria-label={"Open " + row.id}
                    className="grid h-auto w-full min-w-0 gap-2 rounded-none px-3 py-2 text-sm focus-visible:ring-inset"
                    onClick={() => flow.open(row.id)}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Initials name={row.name} size="sm" />
                      <span className="grid min-w-0 flex-1 text-start">
                        <span className="truncate">{row.name}</span>
                        <span className="text-xs font-normal text-muted-foreground">{row.id}</span>
                      </span>
                      {euro(row.total)}
                    </span>
                    <span className="flex items-center justify-between gap-2">
                      <Issued
                        issued={row.issuedCount}
                        items={row.lines.length}
                        atRisk={row.atRisk}
                      />
                      <TravelBadge order={row} />
                    </span>
                  </Button>
                </li>
              ))}
            </ul>
            {!rows.length && <p className="p-3 text-sm">No active orders.</p>}
          </FramePanel>
        </Frame>
        <TravelTasks flow={flow} trip={trip} />
      </div>
    </DirectoryDetails>
  );
}

function OrderInfo({ order }: { order: OrderRow }) {
  const trip = trips[order.trip];
  const date = new Date(Date.UTC(2026, 9, 19 + Math.min(0, Number(order.id.slice(4)) - 4128)));
  return (
    <div className="grid gap-4">
      <Frame spacing="sm">
        <TravelHeading title="Trip" />
        <FramePanel>
          <DetailRows
            rows={[
              ["Event", trip.name + ", " + trip.country],
              ["Dates", trip.date],
              ["Location", trip.city + ", " + trip.country],
              ["Package", tiers[order.tier]],
              [
                "Party",
                order.travelers +
                  " traveler" +
                  (order.travelers === 1 ? "" : "s") +
                  ", " +
                  order.rooms +
                  " room" +
                  (order.rooms === 1 ? "" : "s"),
              ],
            ]}
          />
        </FramePanel>
      </Frame>
      <Frame spacing="sm">
        <TravelHeading title="Payment" />
        <FramePanel>
          <DetailRows
            rows={[
              ["Order total", euro(order.total)],
              ["Deposit, 30%", euro(order.deposit)],
              ["Paid", euro(order.paid)],
              ["Balance", euro(order.due)],
            ]}
          />
        </FramePanel>
      </Frame>
      <Frame spacing="sm">
        <TravelHeading title="Customer" />
        <FramePanel>
          <DetailRows
            rows={[
              ["Lead traveler", order.name],
              ["Email", order.email],
              [
                "Ordered",
                date.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  timeZone: "UTC",
                }),
              ],
            ]}
          />
        </FramePanel>
      </Frame>
    </div>
  );
}

function OrderItems({ flow, order }: { flow: TravelFlow; order: OrderRow }) {
  const pending = order.status === "Pending";
  return (
    <div className="grid min-w-0 gap-4">
      {pending && (
        <Alert variant="warning">
          <CreditCard />
          <AlertTitle>Awaiting Deposit</AlertTitle>
          <AlertDescription>
            Items unlock once the {euro(order.deposit)} deposit is in. Local demo only.
          </AlertDescription>
          <AlertAction>
            <Button size="sm" onClick={() => flow.change(order.id, "deposit")}>
              Record Deposit
            </Button>
          </AlertAction>
        </Alert>
      )}
      <Frame spacing="sm" className="min-w-0">
        <Fulfillment issued={order.issuedCount} items={order.lines.length} atRisk={order.atRisk} />
        <FramePanel className="p-0">
          <ul className="divide-y">
            {order.lines.map((line, index) => (
              <li key={line.label}>
                <label className="flex min-w-0 items-center gap-2 px-3 py-2 text-sm has-disabled:cursor-not-allowed">
                  <Checkbox
                    aria-label={line.label + " " + line.units + " x " + euro(line.price)}
                    disabled={pending || order.cancelled}
                    checked={order.issued.includes(index)}
                    onCheckedChange={() => flow.change(order.id, { item: index })}
                  />
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="font-medium">{line.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {line.units} x {euro(line.price)}
                    </span>
                  </span>
                  <span>{euro(line.price * line.units)}</span>
                </label>
              </li>
            ))}
          </ul>
        </FramePanel>
        <FrameFooter className="flex-row justify-between gap-2 px-3 py-2 text-sm">
          <span className="text-muted-foreground">Order total</span>
          <span className="font-medium">{euro(order.total)}</span>
        </FrameFooter>
      </Frame>
    </div>
  );
}

export function OrderView({ flow, order }: { flow: TravelFlow; order: OrderRow }) {
  const event = trips[order.trip];
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) flow.controls.close();
      }}
    >
      <SheetContent
        showCloseButton={false}
        className="reui-reference max-w-sm gap-0 rounded-s-xl data-[side=right]:w-full"
        onCloseAutoFocus={flow.controls.restore}
      >
        <SheetHeader className="shrink-0 gap-3 px-4 py-4 sm:px-5">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="me-auto">
              {order.id}
            </Badge>
            <TravelActions flow={flow} order={order} detail />
            <SheetClose asChild>
              <Button variant="ghost" size="icon-xs" aria-label="Close">
                <X />
              </Button>
            </SheetClose>
          </div>
          <div className="flex items-start gap-3">
            <Initials name={order.name} className="size-10" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <SheetTitle className="min-w-0 wrap-anywhere">{order.name}</SheetTitle>
                <TravelBadge order={order} />
              </div>
              <SheetDescription className="mt-0.5">
                {event.name}
                <span className="sr-only">, {event.country}</span> · {tiers[order.tier]} ·{" "}
                {order.travelers} {order.travelers === 1 ? "traveler" : "travelers"}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>
        <Tabs defaultValue="Items" className="min-h-0 min-w-0 flex-1 gap-0">
          <TabsList
            variant="line"
            aria-label="Order information"
            className="h-auto w-full shrink-0 justify-start gap-5 border-b px-5 py-0"
          >
            <TabsTrigger value="Items" className="h-auto flex-none gap-1 px-0 py-2">
              Items{" "}
              <Badge variant="outline" size="sm">
                {order.lines.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="Details" className="h-auto flex-none px-0 py-2">
              Details
            </TabsTrigger>
          </TabsList>
          <TabsContent className="min-h-0 min-w-0 overflow-y-auto px-4 py-4 sm:px-5" value="Items">
            <OrderItems flow={flow} order={order} />
          </TabsContent>
          <TabsContent
            className="min-h-0 min-w-0 overflow-y-auto px-4 py-4 sm:px-5"
            value="Details"
          >
            <OrderInfo order={order} />
          </TabsContent>
        </Tabs>
        <div
          role="status"
          className="shrink-0 px-4 pb-2 text-xs text-muted-foreground empty:hidden"
        >
          {flow.orderNotice}
        </div>
        <SheetFooter className="shrink-0 flex-row flex-wrap items-center gap-2 border-t px-4 py-3">
          <span className="me-auto text-sm tabular-nums">
            {order.cancelled ? "Cancelled" : order.due ? euro(order.due) + " due" : "Paid in full"}
          </span>
          <Button size="sm" variant="outline" onClick={flow.controls.close}>
            Close
          </Button>
          {order.status === "Pending" && (
            <Button size="sm" onClick={() => flow.change(order.id, "deposit")}>
              Record Deposit
            </Button>
          )}
          {order.status === "Confirmed" && (
            <Button size="sm" onClick={() => flow.change(order.id, "fulfill")}>
              Mark Fulfilled
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
