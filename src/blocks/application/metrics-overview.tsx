// Composes ReUI c-frame-1, c-card-1 and c-badge-1 with the same local actions.
import { useState } from "react";
import type { BlockProps } from "@/data/types";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { MetricActions, RestoreMetric } from "./metrics-overview-actions";
import {
  displayMetric,
  orderMetrics,
  type MetricTileData,
  type MetricPreferences,
} from "./metrics-overview-model";

const orders: MetricTileData[] = [
  { name: "All Orders", value: 122_380, previous: 105_922, delta: 15.1, positive: true },
  {
    name: "Order Created",
    value: 1_900_000,
    previous: 2_000_000,
    format: "millions",
    delta: -2,
    positive: false,
  },
  {
    name: "Organic Sales",
    value: 98_100_000,
    previous: 97_800_000,
    format: "dollars",
    delta: 0.4,
    positive: true,
  },
  { name: "Active Users", value: 48_210, previous: 46_480, delta: 3.7, positive: true },
];

const scorecard: MetricTileData[] = [
  {
    name: "Total Sales",
    value: 892_200_000,
    previous: 889_100_000,
    format: "dollars",
    delta: 0.2,
    background: "bg-zinc-950",
  },
  {
    name: "New Customers",
    value: 12_800,
    previous: 12_400,
    delta: 3.1,
    background: "bg-fuchsia-600",
  },
  { name: "Refunds", value: 320, previous: 340, delta: -1.2, background: "bg-blue-600" },
  {
    name: "Churn Rate",
    value: 2.3,
    previous: 2.4,
    format: "percent",
    delta: -0.1,
    background: "bg-teal-600",
  },
];

function MetricTile({
  tile,
  settings,
  onChange,
  taken,
}: {
  tile: MetricTileData;
  settings: MetricPreferences;
  onChange: (next: MetricPreferences) => void;
  taken: string[];
}) {
  const solid = !!tile.background;
  const amount = displayMetric(tile.value, tile.format);
  const previous = displayMetric(tile.previous, tile.format);
  const Arrow = tile.delta < 0 ? ArrowDown : ArrowUp;
  const showTrend = settings.showTrend !== false;
  const summary =
    amount + (showTrend ? " · " + tile.delta + "%" : "") + "\nLast month: " + previous;
  const content = (
    <>
      <div className="flex min-w-0 items-center justify-between gap-2">
        <h2
          className={cn(
            "min-w-0 text-sm font-medium wrap-anywhere",
            solid ? "text-white/90" : "text-muted-foreground",
          )}
        >
          {settings.name}
        </h2>
        <MetricActions
          settings={settings}
          onChange={onChange}
          taken={taken}
          solid={solid}
          value={tile.value}
          unit={tile.format === "dollars" ? "USD" : tile.format === "percent" ? "%" : undefined}
          summary={summary}
        />
      </div>
      <div className={cn("flex flex-wrap items-center gap-x-2.5 gap-y-1", solid ? "mt-4" : "mt-5")}>
        <strong className={cn("text-2xl tracking-tight", solid ? "font-semibold" : "font-medium")}>
          {amount}
        </strong>
        {showTrend && (
          <Badge
            variant={solid ? "default" : tile.positive ? "success-light" : "destructive-light"}
            className={cn(solid && "bg-white/20 font-semibold text-white")}
          >
            <Arrow />
            {tile.delta}%
          </Badge>
        )}
      </div>
      <Separator className={cn("mt-2.5", solid && "bg-white/10")} />
      <p className={cn("mt-2.5 text-xs", solid ? "text-white/80" : "text-muted-foreground")}>
        Vs last month:{" "}
        <span className={cn("font-medium", solid ? "text-white" : "text-foreground")}>
          {previous}
        </span>
      </p>
    </>
  );
  return solid ? (
    <Card
      role="article"
      aria-label={settings.name}
      className={cn("min-w-0 text-white", tile.background)}
    >
      <CardContent>{content}</CardContent>
    </Card>
  ) : (
    <Frame role="article" aria-label={settings.name} className="min-w-0">
      <FramePanel>{content}</FramePanel>
    </Frame>
  );
}

export default function StatsOverview({ block }: BlockProps) {
  const items = block.id === "stats-2" ? scorecard : orders;
  const [preferences, setPreferences] = useState<Record<string, MetricPreferences>>({});
  const { visible, hidden } = orderMetrics(items, preferences);
  const settingsFor = (item: MetricTileData) => preferences[item.name] ?? { name: item.name };
  const update = (item: MetricTileData) => (next: MetricPreferences) =>
    setPreferences((prior) => ({ ...prior, [item.name]: next }));
  return (
    <section
      aria-label={block.name}
      className="reui-reference mx-auto w-full max-w-[90rem] p-10 max-[380px]:px-4 lg:p-20"
    >
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {visible.map((tile) => (
          <MetricTile
            key={tile.name}
            tile={tile}
            settings={settingsFor(tile)}
            onChange={update(tile)}
            taken={items
              .filter((item) => item.name !== tile.name)
              .map((item) => settingsFor(item).name)}
          />
        ))}
      </div>
      {hidden.length > 0 && (
        <div className="mt-4 grid gap-3">
          {hidden.map((tile) => (
            <RestoreMetric key={tile.name} settings={settingsFor(tile)} onChange={update(tile)} />
          ))}
        </div>
      )}
    </section>
  );
}
