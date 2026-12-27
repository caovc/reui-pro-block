import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { planningMoney } from "./grid-advanced-planning-common";
import { MiniTrend } from "./sparkline-primitives";
import { fillRate, stockMetrics, type StockRow } from "./stock-metrics";
import type { Draft } from "./stock-model";
import type { StockView } from "./stock-seed";

const colors = ["bg-emerald-500", "bg-amber-400", "bg-red-600"];

export function StockSnapshot({ view, rows }: { view: StockView; rows: StockRow[] }) {
  const reorder = view === "reorder";
  const { count, parts, value } = stockMetrics(rows, reorder);
  const legend = reorder
    ? ["Below reorder", "Out of stock", "Open POs covering"]
    : ["In stock", "Low stock", "Out of stock"];
  const title = reorder
    ? "At-risk inventory value"
    : view === "ledger"
      ? "Total Stock Value"
      : "Total Asset Value";
  const content = (
    <div className="grid min-w-0 items-center gap-1 sm:grid-cols-[1fr_auto_2fr] sm:gap-6">
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground">{title}</p>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {view === "health" ? planningMoney(value) : planningMoney(value).replace(/\.00$/, "")}
        </p>
      </div>
      <Separator orientation="vertical" className="hidden sm:block sm:self-stretch" />
      <div className="grid min-w-0 gap-2">
        <div className="inline-flex items-baseline gap-1 text-xs text-muted-foreground">
          <strong
            className={cn(
              "font-semibold text-foreground tabular-nums",
              reorder ? "text-2xl" : "text-xl",
            )}
          >
            {count}
          </strong>
          {reorder ? "SKUs needing action" : view === "ledger" ? "SKUs" : "products"}
        </div>
        <div
          role="img"
          aria-label={
            (reorder ? "Reorder queue" : "Stock health") +
            ": " +
            legend.map((label, index) => parts[index] + " " + label.toLowerCase()).join(", ")
          }
          className="flex h-1.5 overflow-hidden rounded-full bg-muted gap-0.5"
        >
          {parts.map(
            (part, index) =>
              part > 0 && (
                <span
                  key={legend[index]}
                  className={colors[(index + (reorder ? 1 : 0)) % 3]}
                  style={{ flex: part }}
                />
              ),
          )}
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
          {legend.map((label, index) => (
            <li key={label} className="flex items-center gap-1">
              <span
                className={cn(
                  "me-0.5 size-2 rounded-full",
                  colors[(index + (reorder ? 1 : 0)) % 3],
                )}
              />
              {label}: <strong className="font-semibold text-foreground">{parts[index]}</strong>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
  return reorder ? (
    <Frame>
      <FramePanel>{content}</FramePanel>
    </Frame>
  ) : (
    <Card className={cn("p-4", view === "ledger" && "shadow-xs")}>{content}</Card>
  );
}

export function LedgerMetrics({ rows, drafts }: { rows: StockRow[]; drafts: Draft[] }) {
  const { count, parts, value } = stockMetrics(rows);
  const due = rows.filter((row) => row.expected).length;
  const fill = fillRate(rows);
  const planCents = 22_680_000;
  const difference = 100 * (value / planCents - 1);
  const metrics = [
    {
      title: "Stock Value",
      detail: "On-hand cost",
      value: new Intl.NumberFormat("en-US", {
        notation: "compact",
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }).format(value / 100),
      badge: (difference >= 0 ? "+" : "") + difference.toFixed(1) + "%",
      suffix: "vs plan",
      tone: difference < 0 ? "warning-light" : "success-light",
      series: [211, 215, 214, 220, 223, 221, 228, 232, value / 100000],
      color: "#00bb83",
    },
    {
      title: "Reorder Risk",
      detail: "Below point",
      value: parts[1],
      badge: ((100 * parts[1]) / count).toFixed(1) + "%",
      suffix: "SKUs",
      tone: "warning-light",
      series: [3, 1, 3, 4, 3, 6, 5, 4, parts[1]],
      color: "#f59e0b",
    },
    {
      title: "Fill Rate",
      detail: "Order ready",
      value: fill.toFixed(1) + "%",
      badge:
        new Intl.NumberFormat("en-US", {
          signDisplay: "always",
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        }).format(fill - 88) + "%",
      suffix: "7 days",
      tone: fill >= 88 ? "success-light" : "warning-light",
      series: [88, 88.5, 87.9, 88.6, 89.2, 88.9, 89.6, 90.2, fill],
      color: "#00bb83",
    },
    {
      title: "Open POs",
      detail: "Inbound cover",
      value: due + drafts.length,
      badge: due + " due",
      suffix: "this week",
      tone: "secondary",
      series: [1, 2, 1, 3, 4, 2, 4, 5, due + drafts.length],
      color: "#4388ff",
    },
  ] as const;
  return (
    <section aria-label="Inventory Metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((metric) => (
        <Card key={metric.title} className="gap-4 p-4">
          <div>
            <h2 className="text-sm font-medium">{metric.title}</h2>
            <p className="text-xs text-muted-foreground">{metric.detail}</p>
          </div>
          <div className="flex flex-col justify-between gap-3 min-[480px]:flex-row min-[480px]:items-end">
            <div className="space-y-1.5">
              <p className="text-2xl font-semibold tabular-nums">{metric.value}</p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Badge radius="full" variant={metric.tone}>
                  {metric.badge}
                </Badge>
                {metric.suffix}
              </div>
            </div>
            <div className="ms-auto w-24">
              <MiniTrend
                values={[...metric.series]}
                label={metric.title + " trend"}
                height={36}
                color={metric.color}
                curve="linear"
              />
            </div>
          </div>
        </Card>
      ))}
    </section>
  );
}
