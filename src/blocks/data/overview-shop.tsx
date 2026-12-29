import { useOverview } from "./overview-stock-state";
import { useState } from "react";
import { Bell, Download, Ellipsis, FileChartColumn, Pin, PinOff, Plus, Trash2 } from "lucide-react";
import type { BlockProps } from "@/data/types";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";
import { MetricMenu } from "../application/metrics-gauge-menu";
import { MetricAlert, RemoveMetric, RestoreMetric } from "../application/metrics-overview-actions";
import {
  matchesRule,
  orderMetrics,
  type MetricPreferences,
} from "../application/metrics-overview-model";
import { DashboardDialog } from "../application/dash-shared";
import { exportDashboard } from "../application/dash-shared-csv";
import { DetailRows } from "./members-details";
import { SparkDelta } from "./sparkline-primitives";
import { categories, compactStock, type OverviewStat, type Period } from "./overview-stock-model";
import {
  OverviewHeader,
  Comparison,
  MovementBadge,
  PeriodPicker,
  ActivityTools,
  type StockOverview,
} from "./overview-stock";
import { ShopVelocity } from "./overview-stock-plots";
import { ProductIcon, OverviewTable } from "./overview-stock-cells";
import { StockPanels } from "./overview-stock-panels";
import "../reference.css";

type MetricPanel = { action: "report" | "alert" | "remove"; returnTo: HTMLElement | null };
function ShopMetric({
  stat,
  settings,
  onChange,
  period,
}: {
  stat: OverviewStat;
  settings: MetricPreferences;
  onChange: (next: MetricPreferences) => void;
  period: Period;
}) {
  const [panel, setPanel] = useState<MetricPanel | null>(null);
  const { name, value, previous, money, delta } = stat;
  const props = { returnTo: panel?.returnTo ?? null, onClose: () => setPanel(null) };
  const download = () =>
    exportDashboard("shop-" + name.toLowerCase().replaceAll(" ", "-"), [
      { Metric: name, Period: period, Value: value, Previous: previous, "Change (%)": delta },
    ]);
  return (
    <Frame dense role="article" aria-label={name} className="min-w-0">
      <FrameHeader className="flex-row items-center justify-between gap-2 px-4 py-2.5">
        <FrameTitle className="flex items-center gap-1.5 font-medium text-muted-foreground">
          {settings.pinned && <Pin className="size-3.5" aria-label="Pinned" />}
          {name}
        </FrameTitle>
        <MetricMenu
          triggerIcon={Ellipsis}
          label={name + " actions"}
          items={[
            {
              name: "View report",
              icon: FileChartColumn,
              dialog: true,
              run: (returnTo) => setPanel({ action: "report", returnTo }),
            },
            {
              name: settings.rule ? "Edit alert" : "Add alert",
              icon: Bell,
              dialog: true,
              run: (returnTo) => setPanel({ action: "alert", returnTo }),
            },
            { name: "Export CSV", icon: Download, run: download },
            {
              name: settings.pinned ? "Unpin" : "Pin to dashboard",
              icon: settings.pinned ? PinOff : Pin,
              run: () => onChange({ ...settings, pinned: !settings.pinned }),
            },
            {
              name: "Remove",
              icon: Trash2,
              destructive: true,
              dialog: true,
              separator: true,
              run: (returnTo) => setPanel({ action: "remove", returnTo }),
            },
          ]}
        />
      </FrameHeader>
      <FramePanel className="grid content-start gap-2.5 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-2xl font-medium tracking-tight">{compactStock(value, money)}</p>
          <MovementBadge stat={stat} />
        </div>
        <Separator />
        <p className="text-xs text-muted-foreground">
          Vs <Comparison period={period} />:{" "}
          <span className="font-medium text-foreground">{compactStock(previous, money)}</span>
        </p>
        {settings.rule && (
          <div className="flex items-center gap-1 text-xs" role="status">
            <Bell className="size-3.5" />
            {matchesRule(value, settings.rule) ? "Threshold reached" : "Alert active"}
          </div>
        )}
      </FramePanel>
      {panel?.action === "report" && (
        <DashboardDialog
          title={name + " report"}
          description={period + " compared with the preceding period."}
          {...props}
        >
          <DetailRows
            rows={[
              ["Current", compactStock(value, money)],
              ["Previous", compactStock(previous, money)],
              ["Change", delta + "%"],
            ]}
          />
          <Button onClick={download}>
            <Download />
            Export CSV
          </Button>
        </DashboardDialog>
      )}
      {panel?.action === "alert" && (
        <MetricAlert
          {...props}
          title={settings.rule ? "Edit alert" : "Add alert"}
          name={name}
          value={value}
          unit={money ? "USD" : undefined}
          precision={money ? 2 : 0}
          rule={settings.rule}
          onChange={(rule) => onChange({ ...settings, rule })}
        />
      )}
      {panel?.action === "remove" && (
        <RemoveMetric settings={settings} onChange={onChange} {...props} />
      )}
    </Frame>
  );
}

function InventoryCards({ stock }: { stock: StockOverview }) {
  const [settings, change] = useState<Record<string, MetricPreferences>>({});
  const { visible, hidden } = orderMetrics(stock.summary.stats, settings);
  const update = (name: string) => (next: MetricPreferences) =>
    change((current) => ({ ...current, [name]: next }));
  return (
    <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
      {visible.map(({ name }) => (
        <ShopMetric
          key={name}
          period={stock.period}
          stat={stock.summary.stats.find((item) => item.name === name)!}
          settings={settings[name] ?? { name }}
          onChange={update(name)}
        />
      ))}
      {hidden.map(({ name }) => (
        <RestoreMetric key={name} settings={settings[name]} onChange={update(name)} />
      ))}
    </div>
  );
}

function TopCategories({ stock }: { stock: StockOverview }) {
  return (
    <Frame dense className="min-w-0">
      <OverviewHeader title="Top Categories" detail="Revenue this month, ranked">
        <Button
          size="sm"
          variant="outline"
          onClick={(event) => stock.show({ kind: "categories" }, event.currentTarget)}
        >
          View all
        </Button>
      </OverviewHeader>
      <FramePanel className="divide-y p-0">
        {categories.slice(0, 7).map((row) => (
          <Button
            variant="ghost"
            key={row.name}
            className="h-auto min-h-[58px] w-full max-w-full justify-start gap-3 rounded-none px-4 py-2 text-start focus-visible:ring-inset"
            aria-label={"View " + row.name + " category"}
            onClick={() => {
              stock.filterCategory(row.name);
              document.getElementById("shop-products")?.focus();
            }}
          >
            <ProductIcon category={row.name} small />
            <span className="min-w-0 flex-1 truncate">
              <span className="block text-sm font-semibold">{row.name}</span>
              <span className="block truncate text-xs font-normal text-muted-foreground">
                {compactStock(row.revenue, true)} · {compactStock(row.units)} units
              </span>
            </span>
            <SparkDelta direction={row.delta < 0 ? "down" : "up"}>
              {Math.abs(row.delta)}%
            </SparkDelta>
          </Button>
        ))}
      </FramePanel>
    </Frame>
  );
}

export default function ShopOverview(_props: BlockProps) {
  const stock = useOverview(true);
  const { fallback } = stock;
  return (
    <main
      aria-label="Shop activity"
      className="reui-reference mx-auto grid w-full max-w-[82rem] min-w-0 gap-6 bg-background px-4 py-6 text-sm text-foreground sm:py-10"
    >
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Inventory</h1>
            <Badge variant="secondary" size="sm">
              {compactStock(stock.summary.count)} SKUs
            </Badge>
          </div>
          <p className="text-muted-foreground">
            Stock health, velocity, and live shop activity across every warehouse.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PeriodPicker stock={stock} />
          <Button variant="outline" size="sm" onClick={stock.report}>
            <Download />
            Export
          </Button>
          <Button
            ref={fallback}
            size="sm"
            onClick={(event) => stock.show({ kind: "new" }, event.currentTarget)}
          >
            <Plus />
            New product
          </Button>
        </div>
      </header>
      <ActivityTools stock={stock} />
      <InventoryCards stock={stock} />
      <div className="grid min-w-0 gap-6 lg:grid-cols-[2fr_1fr]">
        <ShopVelocity />
        <TopCategories stock={stock} />
      </div>
      <div tabIndex={-1} id="shop-products" className="min-w-0">
        <OverviewTable stock={stock} />
      </div>
      <StockPanels stock={stock} />
    </main>
  );
}
