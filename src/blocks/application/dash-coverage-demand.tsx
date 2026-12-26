// ReUI c-chart-3 striped bars paired with the forecast line from c-chart-17.
// The two staffing sources share one stack and one scale with the forecast.
import { useId } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, XAxis } from "recharts";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { ReuiStripePattern } from "../data/reui-free-chart-primitives";
import { shortCoverageDate, type demandFor } from "./dash-coverage-model";
import type { ReportRange } from "./dash-shared-range-model";

const palette = {
  scheduled: { label: "Scheduled", color: "var(--color-sky-500)" },
  standby: { label: "Standby", color: "var(--color-teal-400)" },
  forecast: { label: "Forecast", color: "var(--color-rose-500)" },
};
const number = (n: number) => n.toLocaleString("en-US");
const signed = (value: number) => (value > 0 ? "+" : "") + number(value);

export function DemandMix({
  range,
  demand,
}: {
  range: ReportRange;
  demand: ReturnType<typeof demandFor>;
}) {
  const id = useId().replaceAll(":", "");
  const { days, supply, forecast, fill, average, gap, delta } = demand;
  const favorable = gap >= 0;
  const summary = [
    {
      name: "Supply",
      short: "Sup",
      value: number(supply),
      detail: fill.toFixed(1) + "%",
      color: "text-sky-500",
      variant: "success-light",
    },
    {
      name: "Forecast",
      short: "Fcst",
      value: number(forecast),
      detail: "Avg " + average,
      color: "text-rose-500",
      variant: "warning-light",
    },
    {
      name: "Gap",
      short: "Gap",
      value: signed(gap),
      detail: (delta > 0 ? "+" : "") + delta.toFixed(1) + "%",
      color: favorable ? "text-success" : "text-destructive",
      variant: favorable ? "success-light" : "destructive-light",
    },
  ] as const;
  return (
    <Frame role="region" aria-label="Demand Mix" className="min-w-0">
      <FrameHeader className="gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <FrameTitle>Demand Mix</FrameTitle>
          <FrameDescription>Supply against forecast, {shortCoverageDate(range)}</FrameDescription>
        </div>
        <div className="grid min-w-0 gap-2 sm:grid-cols-3 lg:w-[37rem]">
          {summary.map(({ name, short, value, detail, color, variant }) => (
            <div
              key={name}
              className="flex items-center gap-2.5 rounded-xl border px-3 py-2.5 sm:py-2"
            >
              <IconTile size="xs" className={cn("size-7 border-current/15 bg-current/10", color)}>
                <span className="size-2 rounded-full bg-current" />
              </IconTile>
              <span className="text-xs text-muted-foreground">
                <span className="sm:hidden">{short}</span>
                <span className="hidden sm:inline">{name}</span>
              </span>
              <div className="ms-auto flex flex-col items-end gap-0.5">
                <span
                  className={cn(
                    "font-semibold leading-tight tabular-nums",
                    name === "Gap" && color,
                  )}
                >
                  {value}
                </span>
                <Badge variant={variant} className="hidden sm:inline-flex">
                  {detail}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </FrameHeader>
      <FramePanel className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="flex -space-x-0.5">
              <span className="size-2 rounded-full bg-sky-500" />
              <span className="size-2 rounded-full bg-teal-400" />
            </span>
            Supply <span className="hidden sm:inline">Scheduled + standby</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-rose-500" />
            Forecast
          </span>
          <div className="w-full sm:ms-auto sm:w-auto">
            <Badge variant="focus-light">{days.length} day view</Badge>
          </div>
        </div>
        <ChartContainer config={palette} className="h-[312px] w-full min-w-0 aspect-auto">
          <ComposedChart
            accessibilityLayer
            data={days}
            margin={{ left: 4, right: 8, top: 12, bottom: 4 }}
            barCategoryGap="20%"
            maxBarSize={20}
          >
            <defs>
              <ReuiStripePattern
                id={id + "-scheduled"}
                color={palette.scheduled.color}
                strokeWidth={1}
              />
              <ReuiStripePattern
                id={id + "-standby"}
                color={palette.standby.color}
                strokeWidth={1}
                patternTransform="rotate(90)"
              />
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tickMargin={10}
              minTickGap={10}
              interval="preserveStartEnd"
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar
              dataKey="scheduled"
              stackId="supply"
              radius={[0, 0, 5, 5]}
              fill={"url(#" + id + "-scheduled)"}
              stroke={palette.scheduled.color}
              isAnimationActive={false}
            />
            <Bar
              dataKey="standby"
              stackId="supply"
              radius={[5, 5, 0, 0]}
              fill={"url(#" + id + "-standby)"}
              stroke={palette.standby.color}
              isAnimationActive={false}
            />
            <Line
              dataKey="forecast"
              type="monotone"
              stroke={palette.forecast.color}
              strokeWidth={2}
              dot={{ r: 2, strokeWidth: 0, fill: palette.forecast.color }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ChartContainer>
      </FramePanel>
    </Frame>
  );
}
