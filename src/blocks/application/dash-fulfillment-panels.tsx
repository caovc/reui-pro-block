import { format } from "date-fns";
import { Bot, Info, Package, TriangleAlert, Truck } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Frame, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/template-progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { ReuiDonut } from "../data/reui-free-chart-primitives";
import { Participants } from "./history-shared";
import { capacity, decisions, periods, type Period } from "./dash-fulfillment-data";
import { reportFor } from "./dash-fulfillment-model";
import type { ReportRange } from "./dash-shared-range-model";

const people = [
  "Mina Singh",
  "Leo Miller",
  "Nia Adams",
  "Ivy Ford",
  "Rory Silva",
  "Sofia Mayo",
  "Jules Lin",
  "Theo Park",
];

function signed(value: number, decimals = 1) {
  return (value > 0 ? "+" : "") + value.toFixed(decimals);
}
function points(now: number, past: number) {
  return signed(now - past) + " pts (from " + past.toFixed(1) + "%)";
}

export function Metrics({ range }: { range: ReportRange }) {
  const { current, previous, previousEnd } = reportFor(range);
  const volume = current.orders - previous.orders;
  const inventory = current.blocked - previous.blocked;
  const metrics = [
    {
      icon: Package,
      color: "bg-neutral-950",
      group: "Outbound",
      title: "Orders Ready",
      label: "Ready Volume",
      value: current.orders.toLocaleString("en-US"),
      bad: volume < 0,
      change: signed((100 * volume) / previous.orders) + "% (" + signed(volume, 0) + ")",
    },
    {
      icon: Truck,
      color: "bg-indigo-600",
      group: "Promise",
      title: "Same-Day SLA",
      label: "Service Level",
      value: current.service.toFixed(1) + "%",
      bad: current.service < previous.service,
      change: points(current.service, previous.service),
    },
    {
      icon: TriangleAlert,
      color: "bg-amber-500",
      group: "Inventory",
      title: "Stock Risk",
      label: "Blocked SKUs",
      value: current.blocked,
      bad: inventory > 0,
      change:
        (inventory ? Math.abs(inventory) + (inventory < 0 ? " fewer" : " more") : "No change") +
        " (since " +
        format(previousEnd, "MMM d") +
        ")",
    },
    {
      icon: Bot,
      color: "bg-cyan-600",
      group: "Policy",
      title: "AI Autopilot",
      label: "Auto Resolved",
      value: current.automatic.toFixed(1) + "%",
      bad: current.automatic < previous.automatic,
      change: points(current.automatic, previous.automatic),
    },
  ];
  return (
    <Frame className="grid grid-cols-1 gap-1 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map(({ icon: Icon, ...metric }) => (
        <FramePanel key={metric.title} className="mt-0! space-y-4">
          <div className="flex items-center gap-2.5">
            <IconTile
              variant="elevated"
              className={cn(
                metric.color,
                "bg-linear-to-br from-white/30 via-transparent text-white",
              )}
            >
              <Icon className="size-4" />
            </IconTile>
            <div>
              <p className="text-muted-foreground">{metric.group}</p>
              <h2 className="font-medium">{metric.title}</h2>
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-muted-foreground">{metric.label}</p>
            <div className="flex flex-wrap items-center gap-x-2">
              <strong className="text-xl font-medium tabular-nums">{metric.value}</strong>
              <span
                className={
                  metric.bad ? "text-destructive" : "text-emerald-700 dark:text-emerald-400"
                }
              >
                {metric.change}
              </span>
            </div>
          </div>
        </FramePanel>
      ))}
    </Frame>
  );
}

// Independent c-tabs-7 controls avoid changing the report range or the other chart.
function PeriodPanel({
  title,
  info,
  children,
}: {
  title: string;
  info: string;
  children: (period: Period) => ReactNode;
}) {
  const [active, setActive] = useState("Week");
  return (
    <Frame className="min-w-0">
      <FramePanel className="@container">
        <Tabs value={active} onValueChange={setActive} className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              <h2 className="font-medium">{title}</h2>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className="text-muted-foreground"
                    aria-label={title === "Decision Flow" ? "About Decision Flow" : title + " info"}
                  >
                    <Info />
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="max-w-60">{info}</TooltipContent>
              </Tooltip>
            </div>
            <TabsList
              aria-label={title + " period"}
              className={cn(title === "Decision Flow" && "w-full @sm:w-auto")}
            >
              {periods.map((period) => (
                <TabsTrigger key={period} value={period}>
                  {period}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {periods.map((period) => (
            <TabsContent key={period} value={period} aria-label={title + " " + period}>
              {active === period && children(period)}
            </TabsContent>
          ))}
        </Tabs>
      </FramePanel>
    </Frame>
  );
}

export function AllocationPanel() {
  return (
    <PeriodPanel
      title="Capacity Allocation"
      info="The share of planned labor already assigned to outbound orders."
    >
      {(period) => {
        const record = capacity[period];
        return (
          <div className="space-y-5">
            <div className="flex flex-wrap items-baseline gap-2 text-xs text-muted-foreground">
              <strong className="text-[28px] leading-9 font-medium text-foreground">
                {record.used}%
              </strong>
              <span className="text-emerald-700 dark:text-emerald-400">
                {signed(record.change)}%
              </span>
              vs labor plan
            </div>
            <Progress
              value={record.used}
              aria-label="Labor capacity assigned"
              className="**:data-[slot=progress-track]:h-7 **:data-[slot=progress-track]:rounded-none **:data-[slot=progress-indicator]:bg-success"
              style={{
                maskImage: "linear-gradient(90deg, black 0 min(4px,75%), transparent min(4px,75%))",
                maskSize: "calc(100% / 56) 100%",
              }}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <p>
                Queued Orders:{" "}
                <span className="text-sm font-medium text-foreground">
                  {record.queued.toLocaleString("en-US")} orders
                </span>
              </p>
              <div className="flex items-center gap-2">
                <Participants names={people.slice(0, record.members)} visible={3} />
                {record.members} Members
              </div>
            </div>
          </div>
        );
      }}
    </PeriodPanel>
  );
}

const channels = ["Autopilot", "Copilot", "Manual", "Awaiting review"];
const chartColors = ["#05a948", "#2779e8", "#dd9200", "#92a3bb"];
const compact = (value: number) => (value / 1000).toFixed(1) + "k";

function FlowChart({ period }: { period: Period }) {
  const [active, setActive] = useState<number | null>(null);
  const rows = decisions[period].map((value, index) => ({
    value,
    name: channels[index],
    color: chartColors[index],
  }));
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  return (
    <div className="flex flex-col gap-4 @sm:flex-row @sm:items-center">
      <ReuiDonut
        active={active}
        onActive={setActive}
        rows={rows}
        innerRadius={46}
        outerRadius={62}
        className="size-34 shrink-0"
        label={period + " decision flow, " + total.toLocaleString("en-US") + " orders"}
        center={
          <>
            <text textAnchor="middle" y={-4} className="fill-muted-foreground text-xs">
              Flow
            </text>
            <text textAnchor="middle" y={16} className="fill-foreground text-sm font-semibold">
              {compact(total)}
            </text>
          </>
        }
      />
      <dl className="min-w-0 flex-1 divide-y">
        {rows.map((row, index) => (
          <div
            key={row.name}
            className={cn(
              "flex items-center justify-between gap-2 py-2.5",
              index === 3 && "sr-only",
            )}
            onMouseEnter={() => setActive(index)}
            onMouseLeave={() => setActive(null)}
          >
            <dt className="flex items-center gap-3 font-medium">
              <span
                className="size-2 rounded-full ring-2 ring-background shadow-sm"
                style={{ backgroundColor: row.color }}
              />
              {row.name}
            </dt>
            <dd className="flex items-center gap-3 tabular-nums">
              {compact(row.value)}
              <span className="text-xs text-muted-foreground">
                {((row.value / total) * 100).toFixed(1)}%
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function DecisionPanel() {
  return (
    <PeriodPanel
      title="Decision Flow"
      info="How the queue was routed. Gray marks orders awaiting review."
    >
      {(period) => <FlowChart period={period} />}
    </PeriodPanel>
  );
}
