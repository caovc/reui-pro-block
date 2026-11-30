import {
  CartesianGrid,
  ReferenceLine,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
  type ScatterShapeProps,
} from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { MerchRangeBand } from "./grid-advanced-merch-review-ui";
import { type MerchLine } from "./grid-advanced-merch-review-model";
import { merchMoney, merchPercent } from "./grid-advanced-merch-review-state";
import {
  readBrandMonthlyMetrics,
  summarizeBrandMonths,
  type BrandMonthlyMetric,
} from "./grid-advanced-brand-scorecard-metrics";
import { merchMonthLabel } from "./grid-advanced-merch-review-state";

// Retains the actual free ReUI c-chart-2-based MerchRangeBand. Additional
// distributions extend the existing free ChartContainer/native Scatter pattern.
// Free c-tooltip-1 portals each actual point’s active tooltip past grid clipping.
// MIT (c) Keenthemes; keep components/reui/REUI-LICENSE.txt.
export type BrandPlotMetric = "weekly-net" | BrandMonthlyMetric;
export type BrandPlotMode = "months" | "styles";
export type BrandPlotPoint = { id: string; label: string; value: number; x: number };
function formatBrandPlotValue(metric: BrandPlotMetric, value: number) {
  return metric.endsWith("Bps") ? merchPercent(value) : merchMoney(value);
}
const compactCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
export function BrandScorecardAxis({
  domain,
  ticks,
  metric,
  label,
}: {
  domain: [number, number];
  ticks: number[];
  metric: BrandPlotMetric;
  label: string;
}) {
  const format = (value: number) =>
    metric.endsWith("Bps") ? merchPercent(value) : compactCurrency.format(value / 100);
  return (
    <div
      className="brand-scorecard-axis"
      role="img"
      aria-label={`${label} scale: ${ticks.map(format).join(", ")}`}
    >
      <ChartContainer
        className="brand-scorecard-axis__chart"
        initialDimension={{ width: 44, height: 124 }}
        config={{ value: { label } }}
        aria-hidden="true"
      >
        <ScatterChart margin={{ top: 8, right: 0, bottom: 8, left: 0 }} accessibilityLayer={false}>
          <XAxis type="number" dataKey="x" domain={[0, 1]} hide />
          <YAxis
            type="number"
            dataKey="value"
            domain={domain}
            ticks={ticks}
            interval={0}
            allowDataOverflow
            width={36}
            axisLine={false}
            tickLine={false}
            tickSize={0}
            tickMargin={4}
            tickFormatter={format}
          />
          <Scatter
            data={ticks.map((value) => ({ x: 0.5, value }))}
            hide
            isAnimationActive={false}
          />
        </ScatterChart>
      </ChartContainer>
    </div>
  );
}
function BrandDot({
  formatValue,
  ...props
}: ScatterShapeProps & { formatValue: (value: number) => string }) {
  const point = props.payload as BrandPlotPoint;
  if (!point) return null;
  return (
    <Tooltip>
      <TooltipTrigger asChild tabIndex={-1}>
        <circle
          cx={props.cx}
          cy={props.cy}
          r={3.5}
          data-point-id={point.id}
          fill={point.value < 0 ? "var(--destructive)" : "var(--chart-2)"}
          fillOpacity={0.3}
          stroke={point.value < 0 ? "var(--destructive)" : "var(--chart-2)"}
        >
          <title>{point.label}</title>
        </circle>
      </TooltipTrigger>
      <TooltipContent
        className="brand-scorecard-point-tooltip"
        data-point-id={point.id}
        sideOffset={4}
        collisionPadding={8}
      >
        <strong>{point.label}</strong>
        <span>{formatValue(point.value)}</span>
      </TooltipContent>
    </Tooltip>
  );
}
function BrandMonthDot({
  formatValue,
  color,
  label,
  summary,
  ...props
}: ScatterShapeProps & {
  formatValue: (value: number) => string;
  color: string;
  label: string;
  summary: ReturnType<typeof summarizeBrandMonths>;
}) {
  const point = props.payload as BrandPlotPoint;
  if (!point) return null;
  const values = [
    { name: "Highest", value: summary.high, months: summary.highMonths },
    { name: "Median", value: summary.median, months: [] },
    { name: "Lowest", value: summary.low, months: summary.lowMonths },
  ];
  return (
    <Tooltip>
      <TooltipTrigger asChild tabIndex={-1}>
        <circle
          cx={props.cx}
          cy={props.cy}
          r={4.5}
          data-point-id={point.id}
          fill={color}
          fillOpacity={point.id === "median" ? 1 : 0.15}
          stroke={color}
          strokeOpacity={point.id === "median" ? 1 : 0.6}
        >
          <title>
            {point.label}: {formatValue(point.value)}
          </title>
        </circle>
      </TooltipTrigger>
      <TooltipContent
        className="brand-scorecard-point-tooltip brand-scorecard-month-tooltip"
        data-point-id={point.id}
        sideOffset={4}
        collisionPadding={8}
      >
        <strong>{label} by month</strong>
        {values.map((value) => (
          <span key={value.name}>
            {value.name}
            {value.months.length ? `, ${value.months.map(merchMonthLabel).join(", ")}` : ""}
            {": "}
            {value.value === null ? "—" : formatValue(value.value)}
          </span>
        ))}
        {!summary.complete && (
          <span>
            {summary.count} of {summary.expectedCount} recorded months
          </span>
        )}
      </TooltipContent>
    </Tooltip>
  );
}
export function BrandScorecardPlot({
  lines,
  months,
  mode,
  metric,
  label,
  domain,
  ticks,
  points,
  metricLabel,
  color,
}: {
  lines: MerchLine[];
  months: string[];
  mode: BrandPlotMode;
  metric: BrandPlotMetric;
  label: string;
  domain: [number, number];
  ticks: number[];
  points: BrandPlotPoint[];
  metricLabel: string;
  color: string;
}) {
  if (mode === "months" && metric === "weekly-net")
    return <MerchRangeBand lines={lines} months={months} label={`${label} trading range`} />;
  const format = (value: number) =>
    mode === "styles" ? merchMoney(value) : formatBrandPlotValue(metric, value);
  const title = mode === "styles" ? "Recorded gross profit by product line" : metricLabel;
  const summary =
    mode === "months" && metric !== "weekly-net"
      ? summarizeBrandMonths(readBrandMonthlyMetrics(lines, months), metric)
      : null;
  const marks = summary
    ? [
        { id: "high", label: "Highest", value: summary.high, months: summary.highMonths },
        { id: "low", label: "Lowest", value: summary.low, months: summary.lowMonths },
        { id: "median", label: "Median", value: summary.median, months: [] },
      ].flatMap((point) =>
        point.value === null
          ? []
          : [
              {
                id: point.id,
                label: `${point.label}${point.months.length ? `, ${point.months.map(merchMonthLabel).join(", ")}` : ""}`,
                value: point.value,
                x: 0.5,
              },
            ],
      )
    : points;
  const summaryLabel = summary
    ? marks.map((point) => `${point.label}: ${format(point.value)}`).join("; ")
    : "";
  return (
    <div
      className="brand-scorecard-plot"
      role="img"
      aria-label={`${label}: ${title}. ${points.length ? points.map((point) => `${point.label}: ${format(point.value)}`).join("; ") : "No recorded data"}${summaryLabel ? `. ${summaryLabel}` : ""}`}
    >
      <ChartContainer
        className="brand-scorecard-plot__chart"
        initialDimension={{ width: 78, height: 140 }}
        config={{ value: { label: title, color } }}
        aria-hidden="true"
      >
        <ScatterChart margin={{ top: 8, right: 0, bottom: 8, left: 0 }} accessibilityLayer={false}>
          <XAxis type="number" dataKey="x" domain={[0, 1]} hide />
          <YAxis
            type="number"
            dataKey="value"
            domain={domain}
            ticks={ticks}
            interval={0}
            allowDataOverflow
            hide
          />
          <CartesianGrid vertical={false} horizontalValues={ticks} />
          <ReferenceLine y={0} stroke="var(--border)" />
          {summary?.low !== null && summary?.high !== null && summary && (
            <ReferenceLine
              segment={[
                { x: 0.5, y: summary.low },
                { x: 0.5, y: summary.high },
              ]}
              stroke={color}
              strokeWidth={12}
              strokeOpacity={0.12}
            />
          )}
          <Scatter
            data={marks}
            shape={(props) =>
              summary ? (
                <BrandMonthDot
                  {...props}
                  formatValue={format}
                  color={color}
                  label={`${label} · ${title}`}
                  summary={summary}
                />
              ) : (
                <BrandDot {...props} formatValue={format} />
              )
            }
            isAnimationActive={false}
          />
        </ScatterChart>
      </ChartContainer>
      {!points.length && <span className="brand-scorecard-plot__empty">No recorded data</span>}
    </div>
  );
}
