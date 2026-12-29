import { useId } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { ReuiStripePattern } from "./reui-free-chart-primitives";
import { DotBed, SparkDelta } from "./sparkline-primitives";
import { inventoryPace } from "./overview-stock-model";
import { OverviewHeader, type StockOverview } from "./overview-stock";

const emerald = "var(--color-emerald-500)",
  violet = "var(--color-violet-500)";
export function InventoryPace({ stock }: { stock: StockOverview }) {
  const id = useId().replaceAll(":", "");
  const values = inventoryPace(stock.period, stock.summary.adjustment);
  return (
    <Frame dense className="min-w-0">
      <OverviewHeader title="Inventory Pace" detail="Available units against reserve buffer">
        <div className="flex gap-1">
          <Badge variant="success-light">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Available
          </Badge>
          <Badge variant="focus-light">
            <span className="size-1.5 rounded-full bg-violet-500" />
            Reserve
          </Badge>
        </div>
      </OverviewHeader>
      <FramePanel className="flex min-w-0 flex-col p-4">
        <ChartContainer
          role="group"
          aria-label="Daily inventory pace"
          className="h-[318px] w-full grow aspect-auto"
          config={{
            available: { label: "Available", color: emerald },
            reserve: { label: "Reserve", color: violet },
          }}
        >
          <AreaChart
            accessibilityLayer
            data={values}
            margin={{ top: 15, right: 20, left: 6, bottom: 0 }}
          >
            <defs>
              <ReuiStripePattern
                id={id + "-available"}
                color={emerald}
                backgroundOpacity={0}
                strokeWidth={1}
                strokeOpacity={0.23}
                secondaryStroke={false}
              />
              <ReuiStripePattern
                id={id + "-reserved"}
                color={violet}
                backgroundOpacity={0}
                strokeWidth={1}
                strokeOpacity={0.23}
                secondaryStroke={false}
              />
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <YAxis
              hide
              tickCount={6}
              domain={[0, (high: number) => Math.ceil((high * 1.34) / 5000) * 5000]}
            />
            <XAxis
              dataKey="day"
              tickLine={false}
              tickMargin={10}
              axisLine={false}
              minTickGap={28}
              interval="preserveEnd"
              fontSize={12}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Area
              dataKey="available"
              type="natural"
              stroke={emerald}
              fill={"url(#" + id + "-available)"}
              fillOpacity={1}
              isAnimationActive={false}
            />
            <Area
              dataKey="reserve"
              type="natural"
              tooltipType="none"
              stroke="none"
              fill="var(--frame-panel-bg)"
              fillOpacity={1}
              isAnimationActive={false}
              activeDot={false}
            />
            <Area
              dataKey="reserve"
              type="natural"
              stroke={violet}
              fill={"url(#" + id + "-reserved)"}
              fillOpacity={1}
              isAnimationActive={false}
            />
          </AreaChart>
        </ChartContainer>
      </FramePanel>
    </Frame>
  );
}

const velocity = [
  { name: "Apparel", units: 942 },
  { name: "Footwear", units: 694 },
  { name: "Outerwear", units: 552 },
  { name: "Accessories", units: 463 },
  { name: "Bags", units: 386 },
  { name: "Home", units: 303 },
];

// c-chart-3's real stripe pattern and the existing chart-29 chart container.
// The shop view retains vertical columns and abbreviated labels even on phones.
export function ShopVelocity() {
  const id = useId().replaceAll(":", "");
  const color = "var(--color-purple-500)";
  return (
    <Frame dense className="min-w-0">
      <OverviewHeader
        title="Inventory Velocity"
        detail="Weekly units sold per category, trailing 7 days"
      >
        <SparkDelta>14.2%</SparkDelta>
      </OverviewHeader>
      <FramePanel className="flex min-w-0 flex-col p-4">
        <DotBed className="text-muted-foreground/15 [mask-image:none]" />
        <ChartContainer
          role="group"
          aria-label="Weekly units sold per category"
          className="h-[365px] w-full grow aspect-auto"
          config={{ units: { label: "Units sold", color } }}
        >
          <BarChart
            data={velocity}
            accessibilityLayer
            margin={{ top: 0, right: 6, left: 6, bottom: 0 }}
          >
            <defs>
              <ReuiStripePattern
                id={id + "-units"}
                color={color}
                backgroundOpacity={0.44}
                secondaryStroke={false}
                strokeWidth={1}
                patternTransform="rotate(90)"
              />
            </defs>
            <XAxis
              dataKey="name"
              interval={0}
              axisLine={false}
              tickLine={false}
              tickFormatter={(label) => label.slice(0, 4)}
              tickMargin={11}
              fontSize={11}
            />
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
            <Bar
              dataKey="units"
              fill={"url(#" + id + "-units)"}
              radius={4}
              isAnimationActive={false}
            />
          </BarChart>
        </ChartContainer>
      </FramePanel>
    </Frame>
  );
}
