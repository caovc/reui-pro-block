import { type ReactNode } from "react";
import { format, parseISO } from "date-fns";
import { ArrowLeftRight, Box, PackageCheck } from "lucide-react";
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { planningMoney } from "./grid-advanced-planning-common";
import { StockBadge, StockIdentity } from "./stock-cells";
import type { StockRow } from "./stock-metrics";
import { draftCost, type StockBook } from "./stock-model";
import type { StockView } from "./stock-seed";

function Facts({ items, dense = false }: { items: [string, ReactNode][]; dense?: boolean }) {
  return (
    <dl className={cn("grid gap-4", dense && "gap-2.5")}>
      {items.map(([label, value]) => (
        <div
          key={label}
          className={cn("flex justify-between gap-3", dense && "grid grid-cols-[2fr_3fr]")}
        >
          <dt className="text-muted-foreground">{label}</dt>
          <dd
            className={cn(
              "min-w-0 text-end font-medium wrap-anywhere",
              dense && "text-start font-normal",
            )}
          >
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

// Activity layout adapted from ReUI c-timeline-4 (MIT © Keenthemes).
function LedgerDetail({ book, row }: { book: StockBook; row: StockRow }) {
  const movements = book.movements.filter((move) => move.lotId === row.id);
  const split = Math.floor(row.onHand * 0.58);
  const second = Math.floor(row.onHand * 0.28);
  const sections = "space-y-3 px-5 py-4";
  const sectionTitle = "text-xs font-medium text-muted-foreground uppercase tracking-wide";
  return (
    <div className="divide-y">
      <div className={sections}>
        <div className="flex items-baseline justify-between">
          <strong className="text-4xl font-semibold">{row.available}</strong>
          <span className="text-xs text-muted-foreground">available</span>
        </div>
        <div className="flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
          <span>On hand {row.onHand}</span>
          <span>Allocated {row.allocated}</span>
          <span>Value {planningMoney(row.onHand * row.costCents).replace(/\.00$/, "")}</span>
        </div>
      </div>
      <div className={sections}>
        <h3 className={sectionTitle}>Lots</h3>
        {row.onHand === 0 ? (
          <p className="text-sm text-muted-foreground">No units on hand.</p>
        ) : (
          [split, second, row.onHand - split - second].map(
            (units, i) =>
              units > 0 && (
                <div
                  key={i}
                  className="flex flex-wrap justify-between gap-1 text-xs text-muted-foreground"
                >
                  <div>
                    <p className="mb-0.5 font-mono text-foreground">
                      LOT-{22 - i * 3}
                      {["A", "C", "B"][i]}
                    </p>
                    {row.location}
                  </div>
                  <span>
                    {units} units · {planningMoney(row.costCents)}
                  </span>
                </div>
              ),
          )
        )}
      </div>
      <div className={sections}>
        <h3 className={sectionTitle}>Details</h3>
        <Facts
          dense
          items={[
            [
              "Bin",
              <span key="bin" className="font-mono text-xs">
                {row.bin}
              </span>,
            ],
            ["Supplier", row.supplier],
            ["Reorder point", row.point + " units"],
            ["Safety stock", Math.ceil(row.point * 0.4) + " units"],
            ["Lead time", row.leadDays + " days"],
            ["Unit cost", planningMoney(row.costCents) + " avg"],
            [
              "UPC",
              <span key="upc" className="font-mono text-xs">
                {row.sku.replace(/\D/g, "").padStart(12, "0")}
              </span>,
            ],
          ]}
        />
      </div>
      <div className={sections}>
        <h3 className={sectionTitle}>Movements</h3>
        <Timeline value={0}>
          {movements.map((move, i) => {
            const Icon = move.label.startsWith("Transfer")
              ? ArrowLeftRight
              : move.units > 0
                ? PackageCheck
                : Box;
            return (
              <TimelineItem step={i + 1} key={i}>
                <TimelineHeader>
                  <TimelineSeparator />
                  <TimelineIndicator className="flex size-5 items-center justify-center bg-background">
                    <Icon
                      className={cn(
                        "size-3",
                        move.units > 0 ? "text-emerald-600" : "text-amber-600",
                      )}
                    />
                  </TimelineIndicator>
                  <div className="flex justify-between gap-1">
                    <TimelineTitle>{move.label}</TimelineTitle>
                    <TimelineDate className="shrink-0 text-xs" dateTime={move.day}>
                      {format(parseISO(move.day), "MMM d")}
                    </TimelineDate>
                  </div>
                </TimelineHeader>
                <TimelineContent>
                  {(move.units > 0 ? "+" : "") + move.units} units · {move.balance} on hand in{" "}
                  {row.bin}.
                  <div className="mt-2 flex items-center gap-1.5 text-xs">
                    <Avatar className="size-5">
                      <AvatarFallback className="text-[10px]">BL</AvatarFallback>
                    </Avatar>
                    Bricklane team
                  </div>
                </TimelineContent>
              </TimelineItem>
            );
          })}
        </Timeline>
      </div>
    </div>
  );
}

export function StockDetails({
  book,
  row,
  view,
}: {
  book: StockBook;
  row: StockRow;
  view: StockView;
}) {
  if (view === "ledger") return <LedgerDetail row={row} book={book} />;
  return (
    <>
      <div className="border-b px-4 py-5">
        <StockIdentity row={row} view={view} />
      </div>
      <div className="p-4">
        <Facts
          items={
            view === "reorder"
              ? [
                  ["Status", <StockBadge key="state" status={row.urgency} />],
                  ["Available", row.available],
                  ["Reorder point", row.point],
                  [
                    "Deficit",
                    <span key="deficit" className="text-destructive">
                      {row.deficit}
                    </span>,
                  ],
                  ["Suggested PO qty", row.suggested],
                  ["Supplier", row.supplier],
                  ["Lead time", row.leadDays + " days"],
                  [
                    "Days of cover",
                    <span
                      key="cover"
                      className={cn(row.cover < row.leadDays && "text-destructive")}
                    >
                      {row.cover} days
                    </span>,
                  ],
                ]
              : [
                  ["Status", <StockBadge key="state" status={row.status} />],
                  ["Category", row.category],
                  ["Supplier", row.supplier],
                  ["Price", planningMoney(row.costCents)],
                  ["On hand", row.onHand],
                  ["Inbound", row.inbound],
                  ["Outbound", row.outbound],
                  ["Net change", row.delta],
                  ["Reorder point", row.point],
                  ["Updated", format(parseISO(row.updated), "dd MMM, yyyy")],
                ]
          }
        />
      </div>
    </>
  );
}

export function StockDrafts({ book }: { book: StockBook }) {
  return (
    <div className="grid gap-3 p-4">
      {book.drafts.map((order) => (
        <Card className="gap-2 p-3" key={order.reference}>
          <div className="flex flex-wrap justify-between gap-1 font-medium">
            <h3>{order.reference}</h3>
            {planningMoney(draftCost(order))}
          </div>
          <p className="text-xs text-muted-foreground">
            {order.supplier} · {order.location}
          </p>
          <ul className="divide-y border-t">
            {order.lines.map((line) => (
              <li className="flex flex-wrap justify-between gap-2 py-2" key={line.lotId}>
                {book.lots.find((lot) => lot.id === line.lotId)?.sku}
                <span>{line.units} units</span>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}
