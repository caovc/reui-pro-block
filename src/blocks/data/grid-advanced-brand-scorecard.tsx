import { useMemo, useRef, useState } from "react";
import {
  Box,
  CalendarDays,
  Download,
  Ellipsis,
  FilePlus2,
  Plus,
  Settings2,
  SlidersHorizontal,
  Undo2,
} from "lucide-react";
import { Frame, FrameDescription, FrameHeader, FrameTitle } from "@/components/reui/frame";
import { Badge } from "@/components/reui/badge";
import { Filters, createFilterQuery, type FilterField } from "@/components/reui/filters/filters";
import { DataGridColumnVisibility } from "@/components/reui/data-grid/data-grid-column-visibility";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/templates/workflow/free/flowly-toggle-group";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  BrandScorecardPlot,
  BrandScorecardAxis,
  type BrandPlotMode,
  type BrandPlotMetric,
  type BrandPlotPoint,
} from "./grid-advanced-brand-scorecard-plots";
import {
  readBrandMonthlyMetrics,
  summarizeBrandMonths,
  type BrandMonthlyMetric,
} from "./grid-advanced-brand-scorecard-metrics";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { downloadFile } from "@/lib/download";
import { DEFAULT_FILTER_OPERATORS } from "@/components/reui/filters/filters-operators";
import { DomainRecordGrid, type DomainField } from "@/blocks/data/grid-advanced-model-grid";
import {
  matchesMerchQuery,
  merchCsv,
  merchMetrics,
  merchStanding,
  readMerchLines,
  removeMerchBrand,
  reviewCalls,
  reviewMonths,
  saveMerchBrand,
  saveMerchLine,
  type MerchBrand,
  type MerchLine,
  type MerchMetric,
} from "./grid-advanced-merch-review-model";
import {
  MerchBrandEditor,
  MerchChoice,
  MerchDrivers,
  MerchLineEditor,
  MerchSpread,
} from "./grid-advanced-merch-review-ui";
import {
  merchMetricLabel,
  merchMoney,
  merchMonthLabel,
  merchPercent,
  useMerchBook,
} from "./grid-advanced-merch-review-state";
import { readCategoryPeriod } from "./grid-advanced-category-margin-metrics";
import "./grid-advanced-merch-review.css";
import "./grid-advanced-brand-scorecard.css";

type MetricRow = { id: string; metric: MerchMetric };
// Actual free ReUI c-toggle-group-5 adapter retains native roving focus and pressed state.
const compactCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
function formatBrandPlotValue(metric: BrandMonthlyMetric, value: number, compact = false) {
  return metric.endsWith("Bps")
    ? merchPercent(value)
    : compact
      ? compactCurrency.format(value / 100)
      : merchMoney(value);
}

function BrandReviewTrigger({
  brand,
  onReview,
}: {
  brand: MerchBrand;
  onReview: (trigger: HTMLButtonElement) => void;
}) {
  const [open, setOpen] = useState(false);
  const dismissedByEscape = useRef(false);
  const dismiss = () => {
    dismissedByEscape.current = true;
    setOpen(false);
  };
  return (
    <TooltipProvider>
      <Tooltip open={open} onOpenChange={(next) => setOpen(next && !dismissedByEscape.current)}>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            className="merch-brand-open"
            onKeyDownCapture={(event) => {
              // Sheet focus can return before the underlying hover/dismiss handlers settle.
              // Keep Escape authoritative even if a queued hover opens the tooltip afterward.
              if (event.key === "Escape" && !event.nativeEvent.isComposing) dismiss();
            }}
            onBlur={() => {
              dismissedByEscape.current = false;
            }}
            onPointerLeave={() => {
              dismissedByEscape.current = false;
            }}
            onPointerMove={(event) => {
              if (
                dismissedByEscape.current &&
                event.pointerType === "mouse" &&
                (event.movementX !== 0 || event.movementY !== 0)
              ) {
                // A fresh physical hover is distinct from the stationary pointer revealed
                // when the Sheet closes. Let it show the native tooltip again.
                dismissedByEscape.current = false;
                setOpen(true);
              }
            }}
            onClick={(event) => {
              setOpen(false);
              onReview(event.currentTarget);
            }}
            aria-label={`Review ${brand.name}`}
          >
            <Avatar className="size-4">
              <AvatarFallback>{brand.initials}</AvatarFallback>
            </Avatar>
            <span>{brand.name}</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent className="brand-scorecard-brand-tooltip" onEscapeKeyDown={dismiss}>
          {brand.name}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
function BrandMetricValue({ metric, value }: { metric: MerchMetric; value: number | null }) {
  const full = merchMetricLabel(metric, value);
  return value !== null && metric.unit === "money" ? (
    <span title={full}>
      <strong aria-hidden="true">{compactCurrency.format(value / 100)}</strong>
      <span className="sr-only">{full}</span>
    </span>
  ) : (
    <strong>{full}</strong>
  );
}
const brandPlotMetricLabels: Record<BrandPlotMetric, string> = {
  "weekly-net": "Weekly net sales ranges",
  netCents: "Net Sales",
  growthBps: "Growth on LY",
  marginBps: "Gross Margin",
  markdownBps: "Markdown",
  returnBps: "Return Rate",
  sellThroughBps: "Sell-through",
  profitPerStyleCents: "Profit per Style",
};
function brandPlotPoints(
  lines: MerchLine[],
  months: string[],
  mode: BrandPlotMode,
  metric: BrandPlotMetric,
): BrandPlotPoint[] {
  if (mode === "styles")
    return lines.flatMap((line, index) => {
      const reading = readCategoryPeriod([line], months);
      return reading.observed
        ? [
            {
              id: line.id,
              label: `${line.name}${reading.complete ? "" : " (partial recorded period)"}`,
              value: reading.profitCents,
              x: 0.5 + ((index % 3) - 1) * 0.15,
            },
          ]
        : [];
    });
  if (metric === "weekly-net") return [];
  return readBrandMonthlyMetrics(lines, months).flatMap((reading) => {
    const value = reading[metric];
    return value === null
      ? []
      : [
          {
            id: reading.month,
            label: `${merchMonthLabel(reading.month)}${reading.complete ? "" : " (partial recorded month)"}`,
            value,
            x: 0.5,
          },
        ];
  });
}
function brandPlotScale(values: number[]) {
  const low = Math.min(0, ...values),
    high = Math.max(0, ...values);
  const pad = Math.max(1, (high - low) * 0.1);
  const minimum = low < 0 ? low - pad : 0;
  const maximum = high + pad;
  const rough = (maximum - minimum) / 3;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10, 15, 20];
  for (const factor of steps) {
    const step = magnitude * factor;
    if (step < rough) continue;
    const start = Math.floor(minimum / step) * step;
    if (start + step * 3 < maximum) continue;
    const ticks = Array.from({ length: 4 }, (_, index) => start + step * index);
    return { domain: [ticks[0], ticks[3]] as [number, number], ticks };
  }
  const ticks = Array.from({ length: 4 }, (_, index) => minimum + rough * index);
  return { domain: [minimum, maximum] as [number, number], ticks };
}

function BrandMonthSummary({
  lines,
  months,
  metric,
}: {
  lines: MerchLine[];
  months: string[];
  metric: BrandMonthlyMetric;
}) {
  const summary = summarizeBrandMonths(readBrandMonthlyMetrics(lines, months), metric);
  const labels = [
    { stat: "high", label: "Highest", value: summary.high, months: summary.highMonths },
    { stat: "median", label: "Median", value: summary.median, months: [] },
    { stat: "low", label: "Lowest", value: summary.low, months: summary.lowMonths },
  ];
  return (
    <div
      className="brand-scorecard-plot-summary"
      data-brand-summary="portfolio"
      data-metric={metric}
    >
      {labels.map((item) => (
        <span key={item.label} data-stat={item.stat} data-value={item.value ?? undefined}>
          {item.label}
          {item.months.length ? `, ${item.months.map(merchMonthLabel).join(", ")}` : ""}
          <strong
            title={
              item.value === null ? "No recorded data" : formatBrandPlotValue(metric, item.value)
            }
          >
            {item.value === null ? "—" : formatBrandPlotValue(metric, item.value, true)}
          </strong>
        </span>
      ))}
      {!summary.complete && (
        <small>
          {summary.count} of {summary.expectedCount} recorded months
        </small>
      )}
    </div>
  );
}

const fields: FilterField[] = [
  {
    id: "name",
    label: "Brand name",
    type: "text",
    operators: DEFAULT_FILTER_OPERATORS.text.filter((operator) =>
      ["contains", "not_contains", "is", "is_not"].includes(operator.value),
    ),
  },
  {
    id: "call",
    label: "Review call",
    type: "select",
    options: reviewCalls.map((value) => ({ value, label: value })),
  },
  {
    id: "margin",
    label: "Gross margin (%)",
    type: "number",
    operators: DEFAULT_FILTER_OPERATORS.number.filter((operator) =>
      ["gt", "gte", "lt", "lte", "eq", "neq"].includes(operator.value),
    ),
  },
];

export default function BrandScorecard() {
  const { book, commit, undo, message, canUndo } = useMerchBook();
  const mobile = useIsMobile(640);
  const [mode, setMode] = useState<BrandPlotMode>("months");
  const [plotMetric, setPlotMetric] = useState<BrandPlotMetric>("markdownBps");
  const [month, setMonth] = useState(reviewMonths.at(-1)!);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState(createFilterQuery);
  const [order, setOrder] = useState("name");
  const [section, setSection] = useState("all");
  const [editing, setEditing] = useState<{ id: string | null } | null>(null);
  const [lineEditor, setLineEditor] = useState(false);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<MerchBrand | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const addBrand = useRef<HTMLButtonElement>(null);
  const observedMonths = reviewMonths.slice(
    Math.max(0, reviewMonths.indexOf(month) - 11),
    reviewMonths.indexOf(month) + 1,
  );
  const portfolio = readMerchLines(book.lines, month);
  const readingOf = (brand: MerchBrand) =>
    readMerchLines(
      book.lines.filter((line) => line.brandId === brand.id),
      month,
    );
  const valueOfBrand = (brand: MerchBrand, metric: MerchMetric) => {
    const reading = readingOf(brand);
    return reading.observed ? reading[metric.id] : null;
  };
  const brands = book.brands
    .filter((brand) => {
      const reading = readingOf(brand);
      return (
        brand.name.toLowerCase().includes(search.trim().toLowerCase()) &&
        (matchesMerchQuery(
          {
            name: brand.name,
            call: brand.call,
            margin: reading.marginBps === null ? null : reading.marginBps / 100,
          },
          query,
        ) ??
          true)
      );
    })
    .toSorted((a, b) =>
      order === "name"
        ? a.name.localeCompare(b.name)
        : order === "sales"
          ? readingOf(b).netCents - readingOf(a).netCents
          : (readingOf(b).marginBps ?? -Infinity) - (readingOf(a).marginBps ?? -Infinity),
    );
  const plotReadings = useMemo(() => {
    const index = reviewMonths.indexOf(month);
    const months = reviewMonths.slice(Math.max(0, index - 11), index + 1);
    return new Map(
      book.brands.map((brand) => {
        const lines = book.lines.filter((line) => line.brandId === brand.id);
        return [brand.id, { lines, points: brandPlotPoints(lines, months, mode, plotMetric) }];
      }),
    );
  }, [book.brands, book.lines, month, mode, plotMetric]);
  const plotScale = brandPlotScale(
    [...plotReadings.values()].flatMap((reading) => reading.points.map((point) => point.value)),
  );
  const stylePoints =
    mode === "styles" ? [...plotReadings.values()].flatMap((reading) => reading.points) : [];
  const rows = merchMetrics
    .filter((metric) => section === "all" || metric.section === section)
    .map((metric) => ({ id: metric.id, metric }));
  const selectedBrand = book.brands.find((brand) => brand.id === detailsId);
  const columns: DomainField<MetricRow>[] = [
    {
      id: "metric",
      className: "brand-scorecard-metric-cell",
      title: "Scorecard line",
      value: (row) => row.metric.label,
      size: mobile ? 108 : 382,
      header: () => (
        <div className="brand-scorecard-leading">
          <div className="brand-scorecard-leading__choice">
            <MerchChoice
              id="brand-chart-metric"
              label="Chart metric"
              value={plotMetric}
              onChange={(value) => {
                setPlotMetric(value as BrandPlotMetric);
                setMode("months");
              }}
              displayValue={mode === "styles" ? "Profit per Style" : undefined}
              onConfirmCurrent={mode === "styles" ? () => setMode("months") : undefined}
              options={Object.entries(brandPlotMetricLabels).map(([value, label]) => ({
                value,
                label,
              }))}
            />
          </div>
          <div
            className="brand-scorecard-leading__summary"
            data-has-plot-axis={
              mode === "styles" || plotMetric !== "weekly-net" ? "true" : undefined
            }
          >
            {(mode === "styles" || plotMetric !== "weekly-net") && (
              <BrandScorecardAxis
                domain={plotScale.domain}
                ticks={plotScale.ticks}
                metric={mode === "styles" ? "profitPerStyleCents" : plotMetric}
                label={
                  mode === "styles"
                    ? "Recorded gross profit by product line"
                    : brandPlotMetricLabels[plotMetric]
                }
              />
            )}
            <strong>
              Portfolio{" "}
              <span title={merchMoney(portfolio.netCents)}>
                <span aria-hidden="true">{compactCurrency.format(portfolio.netCents / 100)}</span>
                <span className="sr-only">{merchMoney(portfolio.netCents)}</span>
              </span>
            </strong>
            <small>
              <span className="brand-scorecard-summary-period-label">Rows: </span>
              {merchMonthLabel(month)}
            </small>
            <div className="brand-scorecard-portfolio-stats">
              <span>
                Gross margin<strong>{merchPercent(portfolio.marginBps)}</strong>
              </span>
              <span>
                Return rate<strong>{merchPercent(portfolio.returnBps)}</strong>
              </span>
              <span>
                Sell-through<strong>{merchPercent(portfolio.sellThroughBps)}</strong>
              </span>
            </div>
          </div>
          <span className="brand-scorecard-leading__call">Next season call</span>
        </div>
      ),
      hideable: false,
      render: (row) => (
        <div className="merch-metric-title" data-section={row.metric.section}>
          <span className="sr-only">{row.metric.section}</span>
          <strong>{row.metric.label}</strong>
        </div>
      ),
    },
    ...brands.map((brand): DomainField<MetricRow> => ({
      id: brand.id,
      className: "brand-scorecard-brand-cell",
      title: brand.name,
      size: 78,
      value: (row) => valueOfBrand(brand, row.metric),
      header: () => (
        <div className="brand-scorecard-brand-heading">
          <BrandReviewTrigger
            brand={brand}
            onReview={(trigger) => {
              opener.current = trigger;
              setDetailsId(brand.id);
            }}
          />
          <div className="brand-scorecard-brand-plot">
            <BrandScorecardPlot
              lines={plotReadings.get(brand.id)!.lines}
              months={observedMonths}
              mode={mode}
              metric={plotMetric}
              label={brand.name}
              domain={plotScale.domain}
              ticks={plotScale.ticks}
              points={plotReadings.get(brand.id)!.points}
              metricLabel={brandPlotMetricLabels[plotMetric]}
              color={`var(--brand-scorecard-color-${(book.brands.indexOf(brand) % 8) + 1})`}
            />
            <span className="brand-scorecard-goal">Goal {merchPercent(brand.targetMarginBps)}</span>
          </div>
          <div className="brand-scorecard-call">
            <Badge size="xs" variant={brand.call === "Review" ? "warning-light" : "secondary"}>
              {brand.call}
            </Badge>{" "}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="icon-xs"
                  variant="ghost"
                  aria-label={`Actions for ${brand.name}`}
                  onPointerDownCapture={(event) => {
                    opener.current = event.currentTarget;
                  }}
                  onFocusCapture={(event) => {
                    opener.current = event.currentTarget;
                  }}
                  onClick={(event) => {
                    opener.current = event.currentTarget;
                  }}
                >
                  <Ellipsis />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setEditing({ id: brand.id })}>
                  Edit brand
                </DropdownMenuItem>
                <DropdownMenuLabel>Set review call</DropdownMenuLabel>
                {reviewCalls.map((call) => (
                  <DropdownMenuItem
                    key={call}
                    onSelect={() =>
                      commit(
                        saveMerchBrand(book, brand.id, { ...brand, call }),
                        `${brand.name}: ${call}.`,
                      )
                    }
                  >
                    {call}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => setRemoving(brand)}>
                  Remove brand
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      ),
      render: (row) => {
        const value = valueOfBrand(brand, row.metric);
        const reference = portfolio[row.metric.id];
        const standing = merchStanding(row.metric, value, reference);
        return (
          <div className="merch-brand-value" data-standing={standing}>
            <BrandMetricValue metric={row.metric} value={value} />
            <span className="sr-only">
              {standing === "neutral"
                ? row.metric.better === "neutral"
                  ? "Planning context"
                  : "Portfolio reference"
                : standing === "positive"
                  ? "Favourable vs portfolio"
                  : "Unfavourable vs portfolio"}
            </span>
          </div>
        );
      },
    })),
    {
      id: "portfolio",
      className: "brand-scorecard-portfolio-cell",
      title: "Portfolio reference",
      value: (row) => portfolio[row.metric.id],
      size: 84,
      hideable: false,
      header: () => (
        <div className="brand-scorecard-portfolio-heading">
          <div>
            <strong>Portfolio</strong>
            <span>{book.brands.length} brands</span>
          </div>
          {mode === "months" && plotMetric !== "weekly-net" ? (
            <BrandMonthSummary lines={book.lines} months={observedMonths} metric={plotMetric} />
          ) : (
            <div className="brand-scorecard-plot-summary">
              {mode === "styles" ? (
                <>
                  <span>
                    Product lines<strong>{stylePoints.length}</strong>
                  </span>
                  <span>
                    At a loss
                    <strong>{stylePoints.filter((point) => point.value < 0).length}</strong>
                  </span>
                  <span>
                    Best recorded line
                    <strong>
                      {stylePoints.length
                        ? merchMoney(Math.max(...stylePoints.map((point) => point.value)))
                        : "—"}
                    </strong>
                  </span>
                </>
              ) : (
                <>
                  <span>
                    Plot period<strong>{observedMonths.length} months</strong>
                  </span>
                  <span>
                    Through<strong>{merchMonthLabel(month)}</strong>
                  </span>
                  <span>
                    Metric<strong>{brandPlotMetricLabels[plotMetric]}</strong>
                  </span>
                </>
              )}
            </div>
          )}
          <div />
        </div>
      ),
      render: (row) => (
        <span className="tabular-nums">
          <BrandMetricValue metric={row.metric} value={portfolio[row.metric.id]} />
        </span>
      ),
    },
    {
      id: "spread",
      className: "brand-scorecard-spread-cell",
      title: "Visible brand spread",
      value: (row) => {
        const values = brands.flatMap((brand) => {
          const value = valueOfBrand(brand, row.metric);
          return value === null ? [] : [value];
        });
        return values.length ? Math.max(...values) - Math.min(...values) : null;
      },
      size: 124,
      render: (row) => {
        const values = brands.flatMap((brand) => {
          const value = valueOfBrand(brand, row.metric);
          return value === null ? [] : [value];
        });
        return <MerchSpread metric={row.metric} values={values} />;
      },
    },
  ];
  function exportReview() {
    downloadFile(
      "brand-scorecard.csv",
      merchCsv(
        ["Section", "Metric", "Month", "Portfolio", ...brands.map((brand) => brand.name)],
        rows.map(({ metric }) => [
          metric.section,
          metric.label,
          month,
          portfolio[metric.id],
          ...brands.map((brand) => valueOfBrand(brand, metric)),
        ]),
      ),
      "text/csv",
    );
  }
  return (
    <div className="merch-review brand-scorecard" data-merch-review="brand-scorecard">
      <DomainRecordGrid
        data={rows}
        fields={columns}
        getRowId={(row) => row.id}
        scrollArea="both"
        className="merch-brand-grid"
        renderFrame={(content, table) => (
          <Frame dense className="brand-scorecard-frame">
            <FrameHeader className="brand-scorecard-header">
              <div className="brand-scorecard-title">
                <FrameTitle>Brand trading scorecard</FrameTitle>
                <FrameDescription>
                  {merchMonthLabel(observedMonths[0])} to {merchMonthLabel(month)} ·{" "}
                  {book.brands.length} brands · {book.lines.length} product lines
                </FrameDescription>
              </div>
              <div className="brand-scorecard-search-tools">
                <Input
                  aria-label="Search brands"
                  placeholder="Search brands"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <Filters
                  fields={fields}
                  query={query}
                  onQueryChange={setQuery}
                  variant="advanced"
                  advancedMode="popover"
                  trigger={
                    <Button variant="outline" size="icon-sm" aria-label="Filters">
                      <SlidersHorizontal />
                    </Button>
                  }
                  menuClassName="max-w-[calc(100vw-16px)]"
                />
                <DataGridColumnVisibility
                  table={table}
                  trigger={
                    <Button variant="outline" size="icon-sm" aria-label="Columns">
                      <SlidersHorizontal />
                    </Button>
                  }
                />
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Export scorecard"
                  onClick={exportReview}
                >
                  <Download />
                </Button>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button size="icon-sm" variant="outline" aria-label="Review options">
                      <Settings2 />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="brand-scorecard-options" align="end">
                    <MerchChoice
                      id="brand-review-month"
                      label="Review month"
                      value={month}
                      onChange={setMonth}
                      options={reviewMonths.map((value) => ({
                        value,
                        label: merchMonthLabel(value),
                      }))}
                    />
                    <MerchChoice
                      id="brand-order"
                      label="Brand order"
                      value={order}
                      onChange={setOrder}
                      options={[
                        { value: "name", label: "Brand name" },
                        { value: "sales", label: "Net sales, highest first" },
                        { value: "margin", label: "Margin, highest first" },
                      ]}
                    />
                    <MerchChoice
                      id="brand-section"
                      label="Scorecard section"
                      value={section}
                      onChange={setSection}
                      options={[
                        { value: "all", label: "All scorecard lines" },
                        ...["Sales", "Margin", "Inventory"].map((value) => ({
                          value,
                          label: value,
                        })),
                      ]}
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="brand-scorecard-actions">
                <ToggleGroup
                  className="brand-scorecard-modes"
                  aria-label="Plot view"
                  value={[mode]}
                  onValueChange={(values) => {
                    const selected = values[0];
                    if (selected === "months" || selected === "styles") setMode(selected);
                  }}
                  spacing={0}
                  variant="outline"
                  size="sm"
                >
                  {(["months", "styles"] as const).map((value) => (
                    <ToggleGroupItem key={value} value={value}>
                      {value === "months" ? <CalendarDays /> : <Box />}
                      {value === "months" ? "Months" : "Styles"}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
                <Button
                  ref={addBrand}
                  size="sm"
                  aria-label="Add brand"
                  onClick={(event) => {
                    opener.current = event.currentTarget;
                    setEditing({ id: null });
                  }}
                >
                  <Plus />
                  <span className="brand-scorecard-add-label">Add brand</span>
                </Button>

                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Add product record"
                  disabled={!book.brands.length}
                  onClick={(event) => {
                    opener.current = event.currentTarget;
                    setLineEditor(true);
                  }}
                >
                  <FilePlus2 />
                </Button>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Undo"
                  disabled={!canUndo}
                  onClick={undo}
                >
                  <Undo2 />
                </Button>
              </div>
            </FrameHeader>
            {!brands.length && (
              <div className="brand-scorecard-empty">
                <p>No brands match this review.</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setQuery(createFilterQuery());
                  }}
                >
                  Clear brand filters
                </Button>
              </div>
            )}
            {content}
            {message && (
              <p role="status" className="brand-scorecard-status">
                {message}
              </p>
            )}
          </Frame>
        )}
      />
      <MerchDrivers
        open={Boolean(selectedBrand)}
        title={selectedBrand?.name ?? "Brand review"}
        lines={book.lines.filter((line) => line.brandId === selectedBrand?.id)}
        month={month}
        months={observedMonths}
        opener={opener}
        onClose={() => setDetailsId(null)}
      >
        {selectedBrand && (
          <MerchChoice
            id="brand-detail-call"
            label="Brand review call"
            value={selectedBrand.call}
            onChange={(call) =>
              commit(
                saveMerchBrand(book, selectedBrand.id, {
                  ...selectedBrand,
                  call: call as MerchBrand["call"],
                }),
                "Brand review call updated.",
              )
            }
            options={reviewCalls.map((value) => ({ value, label: value }))}
          />
        )}
      </MerchDrivers>
      {editing && (
        <MerchBrandEditor
          key={editing.id ?? "new"}
          brand={book.brands.find((brand) => brand.id === editing.id) ?? null}
          opener={opener}
          onClose={() => setEditing(null)}
          onSave={(draft) => {
            commit(
              saveMerchBrand(book, editing.id, draft),
              editing.id
                ? "Brand review updated."
                : "Brand created. Add its first product record to start the scorecard.",
            );
            if (!editing.id) {
              setSearch("");
              setQuery(createFilterQuery());
            }
          }}
        />
      )}
      {lineEditor && (
        <MerchLineEditor
          book={book}
          line={null}
          month={month}
          opener={opener}
          onClose={() => setLineEditor(false)}
          onSave={(draft) =>
            commit(
              saveMerchLine(book, null, draft),
              "Added a product record to this brand's review.",
            )
          }
        />
      )}
      <AlertDialog open={Boolean(removing)} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the brand and its local product records. Undo restores both.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!removing) return;
                commit(
                  removeMerchBrand(book, removing.id),
                  "Removed the brand and its product records. Undo is available.",
                );
                setRemoving(null);
              }}
            >
              Remove brand
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
