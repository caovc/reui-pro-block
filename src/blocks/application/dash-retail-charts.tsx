import {
  CircleDollarSign,
  Package,
  ShoppingCart,
  TrendingUp,
  TrendingDown,
  Users,
} from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameHeader,
  FrameTitle,
  FrameDescription,
  FramePanel,
} from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { MiniTrend } from "../data/sparkline-primitives";
import { ReuiTrend } from "../data/trend-foundation";
import { orderShare, retailMoney, revenuePace } from "./dash-retail-model";

const month = revenuePace(false);
const metrics = [
  [
    CircleDollarSign,
    "Net Revenue",
    retailMoney(month.booked),
    ((100 * month.gap) / month.plan).toFixed(1) + "% above plan",
    "+11.9%",
    "success-light",
    "#56c7a6",
    [22, 26, 24, 28, 31, 28, 33, 39],
  ],
  [
    Package,
    "Units Moved",
    "4,715",
    "82% of monthly goal",
    "+8.1%",
    "focus-light",
    "#aa85ef",
    [21, 24, 27, 25, 31, 39, 33, 40],
  ],
  [
    Users,
    "New Buyers",
    "639",
    "192 via referral",
    "+17.5%",
    "success-light",
    "#56c7a6",
    [15, 22, 20, 26, 30, 32, 35, 39],
  ],
  [
    ShoppingCart,
    "Cart Recovery",
    "39.2%",
    "risk in paid social",
    "-1.8%",
    "warning-light",
    "#f5be54",
    [40, 38, 35, 36, 32, 34, 31, 30],
  ],
] as const;

export function RetailMetrics() {
  return (
    <div
      role="region"
      aria-label="Revenue metrics"
      className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4 xl:gap-3"
    >
      {metrics.map(([Icon, label, value, note, change, variant, color, points]) => (
        <Frame key={label}>
          <FramePanel>
            <div className="flex items-start gap-3">
              <IconTile variant="elevated" className="size-9">
                <Icon />
              </IconTile>
              <div className="min-w-0">
                <div className="font-medium">{label}</div>
                <div className="text-xs text-muted-foreground">{note}</div>
              </div>
              <Badge variant={variant} className="ms-auto">
                {change.startsWith("-") ? <TrendingDown /> : <TrendingUp />}
                {change}
              </Badge>
            </div>
            <div className="mt-2 flex items-end justify-between">
              <strong className="text-xl font-semibold tabular-nums">{value}</strong>
              <div className="w-12 opacity-60">
                <MiniTrend
                  bars
                  height={46}
                  label={label + " recent trend"}
                  color={color}
                  values={[...points]}
                  domain={[0, 40]}
                />
              </div>
            </div>
          </FramePanel>
        </Frame>
      ))}
    </div>
  );
}

const online = "#0ea5e9",
  retail = "#8b5cf6",
  plan = "#64748b";
function Legend({ items }: { items: [string, string][] }) {
  return (
    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
      {items.map(([name, color]) => (
        <span key={name} className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ backgroundColor: color }} />
          {name}
        </span>
      ))}
    </div>
  );
}
function stat(label: string, value: string, note?: string) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <span className="text-lg font-semibold">{value}</span>
      {note && <span className="ms-1 text-xs text-emerald-600 dark:text-emerald-400">{note}</span>}
    </div>
  );
}
function abbreviated(sum: number) {
  return sum >= 1_000_000
    ? "$" + (sum / 1_000_000).toFixed(2) + "M"
    : "$" + Math.round(sum / 1000) + "K";
}

export function RevenuePace() {
  const [quarter, setQuarter] = useState(false);
  const report = revenuePace(quarter);
  return (
    <Frame role="region" aria-label="Revenue Pace" className="min-w-0 lg:col-span-3">
      <FrameHeader className="gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div>
          <FrameTitle>Revenue Pace</FrameTitle>
          <FrameDescription>
            {quarter ? "Weekly revenue, quarter to date" : "Daily revenue, month to date"}
          </FrameDescription>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Legend
            items={[
              ["Online", online],
              ["Retail", retail],
              ["Plan", plan],
            ]}
          />
          <ToggleGroup
            type="single"
            size="sm"
            variant="outline"
            aria-label="Revenue period"
            value={quarter ? "quarter" : "month"}
            onValueChange={(value) => {
              if (value) setQuarter(value === "quarter");
            }}
          >
            <ToggleGroupItem value="month">Month</ToggleGroupItem>
            <ToggleGroupItem value="quarter">Quarter</ToggleGroupItem>
          </ToggleGroup>
        </div>
      </FrameHeader>
      <FramePanel className="flex min-w-0 flex-col justify-between gap-4">
        <div className="grid gap-3 sm:grid-cols-3" aria-live="polite">
          {stat("Booked", abbreviated(report.booked))}
          {stat("Plan Gap", (report.gap >= 0 ? "+" : "-") + abbreviated(Math.abs(report.gap)))}
          {stat("Gross Profit", abbreviated(report.profit), Math.round(report.margin * 100) + "%")}
        </div>
        <ReuiTrend
          key={String(quarter)}
          label="Booked revenue against plan"
          data={report.points}
          hideYAxis
          height={280}
          domain={[0, "auto"]}
          format={retailMoney}
          series={[
            {
              key: "online",
              label: "Online",
              kind: "area",
              stack: "booked",
              pattern: true,
              curve: "monotone",
              color: online,
            },
            {
              key: "store",
              label: "Retail",
              kind: "area",
              stack: "booked",
              pattern: true,
              curve: "monotone",
              color: retail,
            },
            { key: "plan", label: "Plan", dashed: true, curve: "monotone", color: plan },
          ]}
        />
      </FramePanel>
    </Frame>
  );
}

export function ChannelMix({ onChange }: { onChange: (msg: string) => void }) {
  const [direct, setDirect] = useState(false);
  const latest = orderShare[orderShare.length - 1];
  const channels = [
    { key: "direct", label: "Direct", color: "#06b6d4", pattern: true },
    { key: "partner", label: "Partners", color: retail },
    { key: "market", label: "Marketplace", color: "#f59e0b", pattern: true },
  ];
  return (
    <Frame role="region" aria-label="Channel Mix" className="min-w-0 lg:col-span-2">
      <FrameHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <FrameTitle>Channel Mix</FrameTitle>
          <FrameDescription>Daily order share</FrameDescription>
        </div>
        <Button
          size="sm"
          variant={direct ? "secondary" : "outline"}
          aria-label="Focus direct channel"
          aria-pressed={direct}
          onClick={() => {
            setDirect(!direct);
            onChange(direct ? "Showing all channels." : "Focused on direct orders.");
          }}
        >
          Direct
        </Button>
      </FrameHeader>
      <FramePanel className="flex min-w-0 flex-col justify-between gap-3">
        <div className="grid grid-cols-2 gap-3">
          {stat("Latest Orders", String(latest.total))}
          {stat("Direct Share", Math.round(latest.direct) + "%")}
        </div>
        <Legend items={channels.map((row) => [row.label, row.color])} />
        <ReuiTrend
          label="Daily order share by channel"
          data={orderShare}
          hideYAxis
          height={254}
          domain={[0, 100]}
          format={(n) => n.toFixed(1) + "%"}
          series={channels.map((row) => ({
            ...row,
            kind: "bar",
            width: 72,
            stack: "orders",
            opacity: direct && row.key !== "direct" ? 0.16 : 1,
          }))}
        />
      </FramePanel>
    </Frame>
  );
}
