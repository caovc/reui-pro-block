// Free ReUI frame, icon-tile, c-chart-1/13/16/17 and c-dropdown-menu-1.
// MIT (c) 2025 Keenthemes Inc. The nightly series uses the live desk ledger.
import {
  Banknote,
  ChartColumn,
  Ellipsis,
  KeyRound,
  LogOut,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useId, useMemo, useState } from "react";
import { Area, AreaChart, ReferenceLine, XAxis } from "recharts";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameFooter, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { MiniTrend } from "./sparkline-primitives";
import { dayText, euros, figures, shift, type Stay } from "./dispatchdesk-rooms-model";

const fields = {
  occupancy: { name: "Occupancy", icon: ChartColumn, color: "var(--color-emerald-500)" },
  adr: { name: "ADR", icon: Banknote, color: "var(--foreground)" },
  arrivals: { name: "Arrivals", icon: KeyRound, color: "var(--color-violet-500)" },
  departures: { name: "Departures", icon: LogOut, color: "var(--color-amber-500)" },
};
type Field = keyof typeof fields;
const percent = (v: number) => v.toFixed(1) + "%";
const valueText = (id: Field, v: number) =>
  id === "occupancy" ? percent(v) : id === "adr" ? euros(v) : String(v);
const dayTotals = (rows: Stay[], day: string) =>
  Array.from({ length: 15 }, (_, i) => {
    const date = shift(day, i - 7);
    return { name: dayText(date, "d MMM"), ...figures(rows, date) };
  });
type Series = ReturnType<typeof dayTotals>;

function NightChart({ id, timeline, pivot }: { id: Field; timeline: Series; pivot: number }) {
  const gradient = useId().replaceAll(":", "");
  const { color, name } = fields[id];
  if (id === "arrivals" || id === "departures") {
    return (
      <MiniTrend
        label={name + " per night"}
        keyboard
        tooltips
        bars
        height={36}
        color={color}
        names={timeline.map((r) => r.name)}
        values={timeline.map((r) => r[id])}
        colors={timeline.map((_, i) =>
          i === pivot
            ? color
            : "color-mix(in oklch, " + color + " " + (i < pivot ? 27 : 55) + "%, transparent)",
        )}
      />
    );
  }
  const data = timeline.map((row, i) => ({
    name: row.name,
    actual: i <= pivot ? row[id] : null,
    future: i >= pivot ? row[id] : null,
  }));
  return (
    <ChartContainer
      role="group"
      aria-label={name + " per night"}
      className="h-9 w-full aspect-auto"
      config={{ actual: { label: name, color }, future: { label: "Projected " + name, color } }}
    >
      <AreaChart accessibilityLayer data={data} margin={{ top: 5, bottom: 1, left: 3, right: 3 }}>
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.18} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <XAxis dataKey="name" hide />
        <ReferenceLine x={timeline[pivot].name} stroke="var(--border)" strokeDasharray="3 3" />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent formatter={(v) => valueText(id, Number(v))} />}
        />
        <Area
          dataKey="actual"
          stroke={color}
          type="natural"
          strokeWidth={1.75}
          fill={"url(#" + gradient + ")"}
          isAnimationActive={false}
        />
        <Area
          dataKey="future"
          stroke={color}
          strokeOpacity={0.65}
          strokeDasharray="4 3"
          type="natural"
          strokeWidth={1.75}
          fill="none"
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  );
}

function NightCard({ id, series }: { id: Field; series: Series }) {
  const [range, setRange] = useState("14 nights");
  const [compare, setCompare] = useState("Last night");
  const { icon: Icon, name } = fields[id];
  const now = series[7];
  const tomorrow = series[8];
  const previous = series[compare === "Last night" ? 6 : 0];
  const timeline = range === "14 nights" ? series.slice(1) : series.slice(4, 11);
  const pivot = range === "14 nights" ? 6 : 3;
  const delta = now[id] - previous[id];
  const Trend = delta >= 0 ? TrendingUp : TrendingDown;
  const stats: Record<Field, { description: string; labels: [string, string | number][] }> = {
    occupancy: {
      description: now.sold.length + " of " + now.inventory + " rooms sold tonight",
      labels: [
        ["Tomorrow", percent(tomorrow.occupancy)],
        ["Vacant", now.vacant + (now.vacant === 1 ? " room" : " rooms")],
      ],
    },
    adr: {
      description: euros(now.revenue) + " room revenue tonight",
      labels: [
        ["RevPAR", euros(now.revpar)],
        ["Tomorrow", euros(tomorrow.adr)],
      ],
    },
    arrivals: {
      description: now.checkedIn + " of " + now.arrivals + " checked in",
      labels: [
        ["To check in", now.pending],
        ["Tomorrow", tomorrow.arrivals],
      ],
    },
    departures: {
      description: now.checkedOut + " of " + now.departures + " checked out, by 11:00",
      labels: [
        ["Due out", now.due],
        ["Late checkout", now.late],
      ],
    },
  };
  return (
    <Frame role="region" aria-label={name} dense className="min-w-0">
      <FrameHeader className="flex-row items-center gap-2.5 px-4 py-2">
        <IconTile variant="elevated" size="sm">
          <Icon />
        </IconTile>
        <div className="me-auto leading-none">
          <FrameTitle>
            <h2>{name}</h2>
          </FrameTitle>
          <p className="text-xs text-muted-foreground">Against {compare.toLowerCase()}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon-xs" aria-label={name + " options"}>
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="reui-reference min-w-44">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Compare with</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={compare} onValueChange={setCompare}>
                {["Last night", "Same night last week"].map((title) => (
                  <DropdownMenuRadioItem key={title} value={title}>
                    {title}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Chart range</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={range} onValueChange={setRange}>
                {["7 nights", "14 nights"].map((title) => (
                  <DropdownMenuRadioItem key={title} value={title}>
                    {title}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </FrameHeader>
      <FramePanel className="grid min-w-0 gap-1 p-4">
        <div className="flex items-center gap-2">
          <strong className="text-2xl font-semibold tabular-nums">{valueText(id, now[id])}</strong>
          <Badge
            variant={
              id === "arrivals" || id === "departures" || delta === 0
                ? "outline"
                : delta > 0
                  ? "success-light"
                  : "destructive-light"
            }
          >
            <Trend />
            {delta > 0 ? "+" : delta < 0 ? "−" : ""}
            {id === "occupancy"
              ? Math.abs(delta).toFixed(1) + "pt"
              : valueText(id, Math.abs(delta))}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">{stats[id].description}</p>
        <NightChart id={id} timeline={timeline} pivot={pivot} />
        <div className="flex justify-between px-1 text-xs text-muted-foreground">
          <span>{timeline[0].name}</span>
          <span>Tonight</span>
          <span>{timeline[timeline.length - 1].name}</span>
        </div>
      </FramePanel>
      <FrameFooter className="grid grid-cols-2 gap-2 px-4 py-1 text-xs text-muted-foreground">
        {stats[id].labels.map(([label, value]) => (
          <div key={label}>
            {label} <span className="ms-0.5 text-sm font-medium text-foreground">{value}</span>
          </div>
        ))}
      </FrameFooter>
    </Frame>
  );
}

export function RoomSummary({ rows, day }: { rows: Stay[]; day: string }) {
  const series = useMemo(() => dayTotals(rows, day), [rows, day]);
  return (
    <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {(Object.keys(fields) as Field[]).map((id) => (
        <NightCard key={id} id={id} series={series} />
      ))}
    </div>
  );
}
