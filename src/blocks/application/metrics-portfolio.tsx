// Official ReUI free c-frame-1, c-tabs-9 and the installed AvatarGroup.
// https://reui.io/r/radix-nova/c-tabs-9.json, MIT (c) Keenthemes.
import { ArrowDown, ArrowUp } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Avatar, AvatarGroup, AvatarFallback } from "@/components/ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockProps } from "@/data/types";
import { Hint } from "./wizard-billing-fields";
import { MetricGauge } from "./metrics-gauge";
import { compactUsd } from "./metrics-gauge-model";

const periods = [
  { name: "Week", short: "1W" },
  { name: "Month", short: "1M" },
  { name: "Quarter", short: "3M" },
  { name: "Year", short: "1Y" },
] as const;

type Period = (typeof periods)[number]["name"];
type Sleeve = {
  name: string;
  description: string;
  managers: string[];
  color: string;
  snapshots: Record<Period, [allocation: number, delta: number, exposure: number]>;
};

const sleeves: Sleeve[] = [
  {
    name: "Equities",
    description: "Share of the portfolio held in listed stocks.",
    color: "text-emerald-500",
    managers: ["Mira Stone", "Ivy Brooks", "Kai Park", "Nora Ellis", "Jules Vale", "Lee Hale"],
    snapshots: {
      Week: [46, 3.4, 4700000],
      Month: [52, 5.1, 5200000],
      Quarter: [55, 6.2, 6100000],
      Year: [58, 8.7, 7900000],
    },
  },
  {
    name: "Fixed Income",
    description: "Share of the portfolio held in bonds and other debt instruments.",
    color: "text-violet-500",
    managers: ["Lina Ortiz", "Jon Kim"],
    snapshots: {
      Week: [32, -1.8, 3300000],
      Month: [29, -2.6, 2900000],
      Quarter: [27, -3.1, 3000000],
      Year: [26, -4.2, 3500000],
    },
  },
  {
    name: "Alternatives",
    description: "Share of the portfolio held in real assets and private investments.",
    color: "text-amber-500",
    managers: ["Priya Nair", "Theo Ward", "Cora West", "Rea Bryant", "Leo Grant"],
    snapshots: {
      Week: [14, 0.6, 1400000],
      Month: [12, -0.9, 1200000],
      Quarter: [12, 0.8, 1300000],
      Year: [11, 1.2, 1500000],
    },
  },
];

function Managers({ sleeve }: { sleeve: Sleeve }) {
  const label = sleeve.name + " managers";
  return (
    <Popover>
      <PopoverTrigger
        type="button"
        aria-label={label}
        className="flex items-center gap-2 rounded-sm text-xs text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <AvatarGroup aria-hidden className="-space-x-2">
          {sleeve.managers.slice(0, 3).map((manager) => (
            <Avatar key={manager} size="sm" className="size-6 border">
              <AvatarFallback>
                {manager
                  .split(" ")
                  .map((name) => name[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
          ))}
        </AvatarGroup>
        {sleeve.managers.length} Managers
      </PopoverTrigger>
      <PopoverContent
        className="reui-reference w-52 max-w-[calc(100vw-2rem)]"
        aria-label={label}
        align="end"
      >
        <h3 className="text-sm font-medium">{label}</h3>
        <ul className="space-y-1 text-sm text-muted-foreground">
          {sleeve.managers.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function Allocation({ sleeve }: { sleeve: Sleeve }) {
  const [period, setPeriod] = useState<Period>("Month");
  const [allocation, delta, exposure] = sleeve.snapshots[period];
  const growing = delta > 0;
  const Arrow = growing ? ArrowUp : ArrowDown;
  return (
    <Frame role="article" aria-label={sleeve.name} className="min-w-0">
      <FramePanel>
        <Tabs
          value={period}
          onValueChange={(value) => setPeriod(value as Period)}
          className="gap-4"
        >
          <header className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <h2 className="flex items-center gap-1.5 font-medium">
              {sleeve.name}
              <Hint name={"About " + sleeve.name} detail={sleeve.description} />
            </h2>
            <TabsList aria-label={sleeve.name + " period"} className="min-h-8 gap-0 p-1">
              {periods.map(({ name, short }) => (
                <TabsTrigger
                  key={name}
                  aria-label={name}
                  value={name}
                  className="h-6 min-w-8 px-1.5"
                >
                  {short}
                </TabsTrigger>
              ))}
            </TabsList>
          </header>
          <TabsContent value={period} className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-2xl font-medium tabular-nums">{allocation}%</span>
              <Badge variant={growing ? "success-light" : "destructive-light"}>
                <Arrow className="size-3" />
                {growing ? "+" : ""}
                {delta.toFixed(1)}%
              </Badge>
              <span className="text-xs text-muted-foreground">vs last {period.toLowerCase()}</span>
            </div>
            <MetricGauge
              kind="portfolio"
              label={sleeve.name + " allocation"}
              color={sleeve.color}
              measure={{ value: allocation, total: 100 }}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-baseline gap-1.5">
                <span className="text-xs text-muted-foreground">Exposure</span>
                <span className="font-medium">{compactUsd.format(exposure)}</span>
              </p>
              <Managers sleeve={sleeve} />
            </div>
          </TabsContent>
        </Tabs>
      </FramePanel>
    </Frame>
  );
}

export default function PortfolioAllocation({ block }: BlockProps) {
  return (
    <TooltipProvider>
      <section
        aria-label={block.name}
        className="reui-reference grid w-full min-w-0 grid-cols-1 gap-3 p-6 text-sm max-[360px]:px-4 md:p-8 lg:grid-cols-3"
      >
        {sleeves.map((sleeve) => (
          <Allocation key={sleeve.name} sleeve={sleeve} />
        ))}
      </section>
    </TooltipProvider>
  );
}
