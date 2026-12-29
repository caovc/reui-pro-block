// ChartContainer, the gradient, accessible plot, axes, dots and tooltips
// follow the official free ReUI c-chart-16 and c-chart-17 examples.
// MIT (c) Keenthemes. Only local series and release markers are supplied.
import { useId } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

const tokenConfig = {
  input: { label: "Input", color: "#2558f9" },
  output: { label: "Output", color: "#f97316" },
  blocked: { label: "Blocked", color: "#64748b" },
} satisfies ChartConfig;
const spendConfig = {
  spend: { label: "Spend", color: "#8853ff" },
  budget: { label: "Budget", color: "#0ea5e9" },
} satisfies ChartConfig;

export function TokenPlot({
  rows,
}: {
  rows: { label: string; input: number; output: number; blocked: number }[];
}) {
  return (
    <ChartContainer
      config={tokenConfig}
      className="aspect-auto h-[23.5rem] w-full min-w-0"
      aria-label="Input, output and blocked calls"
    >
      <LineChart accessibilityLayer data={rows} margin={{ top: 8, right: 18, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="4 5" vertical={false} />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          interval="preserveStartEnd"
          minTickGap={18}
        />
        <YAxis width={38} tickLine={false} axisLine={false} tickMargin={8} />
        <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
        <ChartLegend content={<ChartLegendContent />} verticalAlign="bottom" />
        {Object.keys(tokenConfig).map((key) => (
          <Line
            key={key}
            type="monotone"
            dataKey={key}
            stroke={"var(--color-" + key + ")"}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ChartContainer>
  );
}

export function SpendPlot({ rows }: { rows: { label: string; spend: number; budget: number }[] }) {
  return (
    <ChartContainer
      config={spendConfig}
      className="aspect-auto h-[18rem] w-full min-w-0 lg:h-[21rem]"
      aria-label="Actual and budget pace in dollars"
    >
      <LineChart
        accessibilityLayer
        data={rows}
        margin={{ top: 18, left: 14, right: 14, bottom: 8 }}
      >
        <CartesianGrid horizontal={false} strokeDasharray="4 5" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tickMargin={12}
          interval="preserveStartEnd"
        />
        <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
        <Line
          dataKey="budget"
          type="monotone"
          stroke="var(--color-budget)"
          strokeWidth={2}
          strokeDasharray="5 5"
          dot={false}
          isAnimationActive={false}
        />
        <Line
          dataKey="spend"
          type="monotone"
          stroke="var(--color-spend)"
          strokeWidth={2.5}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartContainer>
  );
}

export function FleetArea({
  rows,
  markers,
  label,
  height = 252,
}: {
  rows: { label: string; value: number }[];
  markers?: { date: string; name: string }[];
  label: string;
  height?: number;
}) {
  const gradient = useId().replaceAll(":", "");
  return (
    <ChartContainer
      aria-label={label}
      config={{ value: { label, color: "#9254ff" } }}
      style={{ height }}
      className="aspect-auto w-full min-w-0"
    >
      <AreaChart
        accessibilityLayer
        data={rows}
        margin={{ top: 14, right: 12, left: 12, bottom: 10 }}
      >
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--color-value)" stopOpacity={0.12} />
            <stop offset="95%" stopColor="var(--color-value)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          minTickGap={14}
          interval="preserveStartEnd"
        />
        {markers && <YAxis hide domain={["dataMin - 1", "dataMax + 1"]} />}
        <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
        {markers?.map((marker) => (
          <ReferenceLine
            key={marker.name}
            x={marker.date}
            stroke="var(--muted-foreground)"
            strokeDasharray="3 3"
            label={{
              value: marker.name,
              position: "insideTopRight",
              fontSize: 11,
              fill: "var(--muted-foreground)",
            }}
          />
        ))}
        <Area
          dataKey="value"
          type="linear"
          fill={"url(#" + gradient + ")"}
          stroke="var(--color-value)"
          strokeWidth={2.75}
          dot={{ r: 3.5, strokeWidth: 2, fill: "var(--background)" }}
          activeDot={{ r: 5 }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  );
}
