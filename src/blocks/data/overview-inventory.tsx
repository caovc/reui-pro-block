import { useOverview } from "./overview-stock-state";
import { ClipboardList, Download, Ellipsis, Plus, RefreshCw } from "lucide-react";
import type { BlockProps } from "@/data/types";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { DashboardPath } from "../application/dash-shared";
import { MetricMenu } from "../application/metrics-gauge-menu";
import { HealthSegments, SparkDelta } from "./sparkline-primitives";
import { compactStock } from "./overview-stock-model";
import {
  OverviewHeader,
  MovementBadge,
  PeriodPicker,
  ActivityTools,
  type StockOverview,
} from "./overview-stock";
import { InventoryPace } from "./overview-stock-plots";
import { ProductIcon, OverviewTable } from "./overview-stock-cells";
import { StockPanels } from "./overview-stock-panels";
import "../reference.css";

function Snapshot({ stock }: { stock: StockOverview }) {
  const { count, parts, stats } = stock.summary;
  const statuses = ["In stock", "Low", "Out", "Backordered"];
  const colors = [
    "var(--color-emerald-500)",
    "var(--color-amber-400)",
    "var(--color-red-500)",
    "var(--color-sky-500)",
  ];
  const data = statuses.map((label, index) => ({
    label,
    color: colors[index],
    value: parts[index],
  }));
  return (
    <>
      <Frame className="min-w-0" spacing="sm">
        <OverviewHeader
          title="Inventory Snapshot"
          detail="Generated Jun 25, 2026 from Main Warehouse feed."
        >
          <Button
            variant="outline"
            size="sm"
            onClick={(event) => stock.show({ kind: "report" }, event.currentTarget)}
          >
            <RefreshCw />
            Generate report
          </Button>
        </OverviewHeader>
        <FramePanel className="grid grid-cols-2 p-0 md:grid-cols-4">
          {stats.map((stat) => (
            <div
              role="article"
              aria-label={stat.name}
              key={stat.name}
              className="grid min-w-0 gap-2 border-border p-3 odd:border-e min-[380px]:p-5 max-md:[&:nth-child(-n+2)]:border-b md:not-last:border-e"
            >
              <div className="mb-2">
                <h2 className="font-semibold">{stat.name}</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">{stat.detail}</p>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-2xl font-semibold tracking-tight min-[380px]:text-3xl">
                  {compactStock(stat.value, stat.money)}
                </span>
                <MovementBadge stat={stat} />
              </div>
              <p className="text-xs text-muted-foreground">
                Last{" "}
                {stock.period === "Last 30 days"
                  ? "month"
                  : stock.period === "Last 7 days"
                    ? "week"
                    : "quarter"}
                :{" "}
                <span className="font-medium text-foreground">
                  {compactStock(stat.previous, stat.money)}
                </span>
              </p>
            </div>
          ))}
        </FramePanel>
      </Frame>
      <Frame dense className="min-w-0">
        <OverviewHeader
          title="Stock Health"
          detail={compactStock(count) + " SKUs by availability"}
        />
        <FramePanel className="grid gap-3 p-4">
          <HealthSegments height={10} label="SKU availability" parts={data} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {data.map((item) => (
              <div key={item.label} className="space-y-1">
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="size-2 rounded-full" style={{ backgroundColor: item.color }} />
                  {item.label}
                </p>
                <p className="text-base font-semibold">{compactStock(item.value)}</p>
              </div>
            ))}
          </div>
        </FramePanel>
      </Frame>
    </>
  );
}

const sellThrough: Record<string, number> = {
  "SKU-00574": 31,
  "SKU-00533": 22,
  "SKU-00560": 21,
  "SKU-00604": 18,
  "SKU-00591": -12,
  "SKU-00622": 9,
};
function LowStock({ stock }: { stock: StockOverview }) {
  const alerts = stock.rows
    .filter((row) => row.status !== "In stock")
    .sort((a, b) => Math.abs(sellThrough[b.sku] ?? 0) - Math.abs(sellThrough[a.sku] ?? 0))
    .slice(0, 6);
  return (
    <Frame dense className="min-w-0">
      <OverviewHeader title="Low Stock" detail="Fastest sellers below reorder point">
        <Button
          variant="outline"
          size="sm"
          onClick={(event) => stock.show({ kind: "alerts" }, event.currentTarget)}
        >
          View all
        </Button>
      </OverviewHeader>
      <FramePanel className="divide-y p-0">
        {alerts.length === 0 && (
          <p className="p-4 text-sm text-muted-foreground">All tracked items are in stock.</p>
        )}
        {alerts.map((row) => {
          const rate = sellThrough[row.sku] ?? 6;
          return (
            <Button
              key={row.id}
              variant="ghost"
              aria-label={"View " + row.name + " (" + row.sku + ")"}
              className="flex h-auto min-h-[58px] w-full max-w-full justify-start gap-2 rounded-none px-3 py-2 text-start focus-visible:ring-inset"
              onClick={(event) => stock.request("view", [row], event.currentTarget)}
            >
              <ProductIcon category={row.category} sku={row.sku} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{row.name}</span>
                <span className="block truncate text-xs font-normal text-muted-foreground">
                  {row.onHand} on hand · reorder at {row.point}
                </span>
              </span>
              <SparkDelta direction={rate < 0 || row.onHand === 0 ? "down" : "up"}>
                {row.onHand === 0 ? "Stockout" : Math.abs(rate) + "% sell-through"}
              </SparkDelta>
            </Button>
          );
        })}
      </FramePanel>
    </Frame>
  );
}

export default function InventoryOverview(_props: BlockProps) {
  const stock = useOverview(false);
  const { fallback } = stock;
  return (
    <main
      aria-label="Inventory dashboard"
      className="reui-reference mx-auto grid w-full max-w-[83rem] min-w-0 gap-3 bg-background px-4 py-3 text-sm text-foreground"
    >
      <h1 className="sr-only">Inventory</h1>
      <header className="mb-1 flex flex-wrap items-center justify-between gap-1">
        <DashboardPath
          links={[
            {
              name: "Home",
              go: () => {
                stock.filterCategory("");
                stock.setPeriod("Last 30 days");
              },
            },
            { name: "Operations", go: () => document.getElementById("inventory-items")?.focus() },
          ]}
          current="Inventory"
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <PeriodPicker stock={stock} />
          <Button
            ref={fallback}
            size="sm"
            aria-label="New PO"
            className="max-sm:size-7 max-sm:p-0"
            onClick={(event) => stock.request("order", stock.rows.slice(0, 1), event.currentTarget)}
          >
            <Plus />
            <span className="hidden sm:inline">New PO</span>
          </Button>
          <MetricMenu
            label="More inventory actions"
            triggerIcon={Ellipsis}
            items={[
              { name: "Export summary", icon: Download, run: stock.report },
              {
                name: "Start cycle count",
                icon: ClipboardList,
                separator: true,
                dialog: true,
                run: (from) => stock.show({ kind: "count" }, from),
              },
            ]}
          />
        </div>
      </header>
      <ActivityTools stock={stock} />
      <Snapshot stock={stock} />
      <div className="grid min-w-0 gap-3 lg:grid-cols-[2fr_1fr]">
        <InventoryPace stock={stock} />
        <LowStock stock={stock} />
      </div>
      <div id="inventory-items" tabIndex={-1} className="min-w-0">
        <OverviewTable stock={stock} />
      </div>
      <StockPanels stock={stock} />
    </main>
  );
}
