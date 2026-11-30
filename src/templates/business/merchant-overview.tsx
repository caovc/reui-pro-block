import { useId, useState, type CSSProperties, type ReactNode } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Box,
  CalendarDays,
  ChevronDown,
  CircleX,
  Coffee,
  Download,
  Ellipsis,
  Factory,
  Gamepad2,
  Headphones,
  Layers3,
  Monitor,
  Package,
  RefreshCw,
  SlidersHorizontal,
  Store,
  Truck,
  Wifi,
} from "lucide-react";
import { Area, AreaChart, ReferenceLine, YAxis } from "recharts";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { arcPath, polar } from "@/blocks/data/chart-math";
import {
  merchantAsOf,
  merchantReceiptLabels,
  merchantSkuStatus,
  readMerchantInventorySummary,
  type MerchantInventoryBook,
  type MerchantReceiptChannel,
} from "./merchant-inventory-model";
import {
  merchantCategoryKey,
  merchantMoney,
  merchantReceiptSources,
  readMerchantCategories,
  readMerchantReceipts,
} from "./merchant-overview-model";
import "./merchant-overview.css";

const sourceColors: Record<MerchantReceiptChannel, string> = {
  "direct-store": "#009f8b",
  dc: "#6c5cff",
  vendor: "#ff9900",
  seasonal: "#ff2b6c",
};
const sourceIcons = { "direct-store": Store, dc: Package, vendor: Truck, seasonal: Box };
const number = (value: number) => value.toLocaleString("en-US");
const percent = (value: number) => `${value.toFixed(1)}%`;
const dateLabel = (value: string) =>
  new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const monthLabel = (value: string) =>
  new Date(`${value}-01T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

function MetricCard({
  title,
  subtitle,
  icon,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  icon: ReactNode;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <Frame dense className="merchant-overview-metric" role="group" aria-label={title}>
      <FramePanel fit className="merchant-overview-metric-main">
        <div className="merchant-overview-metric-heading">
          <span className="merchant-overview-icon">{icon}</span>
          <div>
            <FrameTitle>{title}</FrameTitle>
            <FrameDescription>{subtitle}</FrameDescription>
          </div>
        </div>
        {children}
      </FramePanel>
      <div className="merchant-overview-metric-footer">{footer}</div>
    </Frame>
  );
}

function DotLabel({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="merchant-overview-dot-label">
      <i style={{ background: color }} />
      {children}
    </span>
  );
}

function InventoryCards({
  book,
  href,
}: {
  book: MerchantInventoryBook;
  href: (path: string) => string;
}) {
  const summary = readMerchantInventorySummary(book);
  const statuses = summary.statusCounts;
  const storeData = book.stores.map((store) => ({
    name: store.name,
    available: store.capacity ? (store.available / store.capacity) * 100 : 0,
  }));
  const availability = summary.availabilityBps === null ? null : summary.availabilityBps / 100;
  const delivery = summary.nextDelivery;
  const hours = delivery
    ? Math.ceil((Date.parse(delivery.expectedAt) - Date.parse(merchantAsOf)) / 3600000)
    : 0;
  const deliveryProgress = delivery
    ? Math.min(95, Math.max(5, 100 - (Math.max(0, hours) / 72) * 100))
    : 0;
  return (
    <div className="merchant-overview-metrics" role="group" aria-label="Stock health">
      <MetricCard
        title="Stocked SKUs"
        subtitle={`${summary.atZero} at zero`}
        icon={<Layers3 />}
        footer={
          <>
            <DotLabel color="#00ba88">{statuses["in-stock"]} In Stock</DotLabel>
            <DotLabel color="#efa900">{statuses["low-stock"]} Low</DotLabel>
            <DotLabel color="#ef003b">{summary.atZero} At Zero</DotLabel>
          </>
        }
      >
        <div className="merchant-overview-value">
          <strong>{summary.stocked}</strong>
          <span>of {summary.total}</span>
        </div>
        <div
          className="merchant-overview-stock-bars"
          role="img"
          aria-label={`${statuses["in-stock"]} in stock, ${statuses["low-stock"]} low stock, ${statuses["out-of-stock"]} out of stock and ${statuses.backordered} backordered`}
        >
          {book.skus.map((sku) => (
            <span
              key={sku.id}
              data-status={merchantSkuStatus(sku)}
              title={`${sku.name}: ${number(sku.onHand)} on hand`}
            />
          ))}
        </div>
      </MetricCard>
      <MetricCard
        title="In-Stock Rate"
        subtitle={`${number(summary.availableShelves)} of ${number(summary.totalShelves)} shelves`}
        icon={<Activity />}
        footer={
          <>
            <DotLabel color="#00ba88">
              {summary.onTargetStores} of {summary.totalStores} on target
            </DotLabel>
            <DotLabel color="#efa900">
              {summary.totalStores - summary.onTargetStores} below
            </DotLabel>
          </>
        }
      >
        <div className="merchant-overview-value">
          <strong>{availability === null ? "—" : percent(availability)}</strong>
          <Badge
            variant={
              availability !== null && availability >= 95 ? "success-light" : "warning-light"
            }
          >
            {availability !== null && availability >= 95 ? "On Target" : "Below Target"}
          </Badge>
        </div>
        <ChartContainer
          config={{ available: { label: "Available shelves", color: "#00ba88" } }}
          className="merchant-overview-availability"
          role="img"
          aria-label="Shelf availability by store; target 95 percent"
        >
          <AreaChart data={storeData} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <YAxis hide domain={[85, 100]} />
            <ReferenceLine y={95} stroke="var(--muted-foreground)" strokeDasharray="3 3" />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => payload[0]?.payload.name}
                  formatter={(value) => `${Number(value).toFixed(1)}% available`}
                />
              }
            />
            <Area
              type="monotone"
              dataKey="available"
              stroke="#00ba88"
              strokeWidth={1.3}
              fill="#00ba88"
              fillOpacity={0.09}
              isAnimationActive={false}
            />
          </AreaChart>
        </ChartContainer>
        <span className="merchant-overview-target">Target 95.0%</span>
      </MetricCard>
      <MetricCard
        title="Stockouts"
        subtitle={`across ${summary.shortages.length} suppliers`}
        icon={<CircleX />}
        footer={
          <>
            <DotLabel color="#ef003b">{statuses["out-of-stock"]} Out of Stock</DotLabel>
            <DotLabel color="#efa900">{statuses.backordered} Backordered</DotLabel>
          </>
        }
      >
        <div className="merchant-overview-value">
          <strong>{summary.atZero}</strong>
        </div>
        <div className="merchant-overview-worst">
          <span>Worst</span>
          <Factory />
          <strong>{summary.worstSupplier?.name ?? "No shortages"}</strong>
          <span>
            {summary.worstSupplier ? `${summary.worstSupplier.count} of ${summary.atZero}` : ""}
          </span>
        </div>
        <div
          className="merchant-overview-stockout-bar"
          role="img"
          aria-label={`${statuses["out-of-stock"]} out of stock; ${statuses.backordered} backordered`}
        >
          <span style={{ flex: statuses["out-of-stock"] }} />
          <span style={{ flex: statuses.backordered }} />
        </div>
      </MetricCard>
      <MetricCard
        title="Next Delivery"
        subtitle={`${summary.dueWithinThreeDays} due in the next 3 days`}
        icon={<CalendarDays />}
        footer={
          <>
            <span>
              <RefreshCw />
              {delivery ? "In Transit" : "No open deliveries"}
            </span>
            <span>{delivery ? dateLabel(delivery.expectedAt) : ""}</span>
          </>
        }
      >
        <div className="merchant-overview-value">
          <strong>{delivery ? (hours < 0 ? "Overdue" : `in ${hours}h`) : "—"}</strong>
          <span>
            {delivery
              ? `${dateLabel(delivery.expectedAt)}, ${delivery.expectedAt.slice(11, 16)}`
              : "All received"}
          </span>
        </div>
        {delivery && (
          <a className="merchant-overview-delivery" href={href("/buying/orders")}>
            <Truck />
            <span>{delivery.sku.name}</span>
            {delivery.sku.onHand === 0 && <Badge variant="destructive-light">At Zero</Badge>}
          </a>
        )}
        <div className="merchant-overview-delivery-track">
          <span style={{ width: `${deliveryProgress}%` }} />
        </div>
      </MetricCard>
    </div>
  );
}

function ReceiptsClock({
  report,
  sources,
  activeDay,
  setActiveDay,
  showPace,
  showPrior,
}: {
  report: ReturnType<typeof readMerchantReceipts>;
  sources: MerchantReceiptChannel[];
  activeDay: number | null;
  setActiveDay: (day: number | null) => void;
  showPace: boolean;
  showPrior: boolean;
}) {
  const titleId = useId();
  const selected = report.days.find((day) => day.day === activeDay);
  const max = Math.max(
    1,
    ...report.days.map((day) => Math.max(day.received + day.expected, showPrior ? day.prior : 0)),
  );
  const total = report.received + report.expected;
  const progress = report.target ? (total / report.target) * 100 : 0;
  const prior = report.sourceRows.reduce((sum, source) => sum + source.prior, 0);
  return (
    <div
      className="merchant-overview-clock"
      role="group"
      tabIndex={0}
      aria-label={`Daily receipts. ${merchantMoney(total)}, ${percent(progress)} of ${merchantMoney(report.target)} replenishment budget. Arrow keys move between days; Escape restores the month.`}
      onKeyDown={(event) => {
        if (
          ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End", "Escape"].includes(
            event.key,
          )
        )
          event.preventDefault();
        if (event.key === "Escape") setActiveDay(null);
        if (event.key === "Home") setActiveDay(1);
        if (event.key === "End") setActiveDay(report.daysInMonth);
        if (["ArrowRight", "ArrowDown"].includes(event.key))
          setActiveDay(((activeDay ?? 0) % report.daysInMonth) + 1);
        if (["ArrowLeft", "ArrowUp"].includes(event.key))
          setActiveDay((((activeDay ?? 2) + report.daysInMonth - 2) % report.daysInMonth) + 1);
      }}
    >
      <svg viewBox="0 0 440 440" aria-labelledby={titleId} role="img">
        <title id={titleId}>
          Daily receipt clock. {report.daysInMonth} days, {merchantMoney(report.received)} received
          and {merchantMoney(report.expected)} in transit.
        </title>
        <circle cx="220" cy="220" r="178" className="merchant-overview-clock-track" />
        <circle cx="220" cy="220" r="88" className="merchant-overview-clock-inner" />
        {report.sourceRows.map((source, index) => {
          const share = total ? (source.received + source.expected) / total : 0;
          const preceding = report.sourceRows
            .slice(0, index)
            .reduce((sum, row) => sum + row.received + row.expected, 0);
          const start = 2 + index * 2 + (total ? preceding / total : 0) * 350;
          const end = start + share * 350;
          return share > 0 ? (
            <path
              key={source.name}
              d={arcPath(220, 220, 178, start, Math.min(359, end))}
              stroke={sourceColors[source.name]}
              strokeWidth="7"
              strokeLinecap="round"
              fill="none"
            />
          ) : null;
        })}
        {report.days.map((day) => {
          const angle = ((day.day - 0.5) / report.daysInMonth) * 360;
          const start = polar(220, 220, 108, angle);
          const end = polar(220, 220, 108 + ((day.received + day.expected) / max) * 48, angle);
          return (
            <g
              key={day.day}
              data-day={day.day}
              onPointerEnter={() => setActiveDay(day.day)}
              onPointerLeave={() => setActiveDay(null)}
              onClick={() => setActiveDay(day.day)}
            >
              <line
                x1={start[0]}
                y1={start[1]}
                x2={polar(220, 220, 158, angle)[0]}
                y2={polar(220, 220, 158, angle)[1]}
                stroke="var(--muted)"
                strokeWidth="12"
                strokeLinecap="round"
              />
              {showPrior && day.prior > 0 && (
                <line
                  x1={start[0]}
                  y1={start[1]}
                  x2={polar(220, 220, 108 + (day.prior / max) * 48, angle)[0]}
                  y2={polar(220, 220, 108 + (day.prior / max) * 48, angle)[1]}
                  stroke="var(--muted-foreground)"
                  opacity="0.28"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
              )}
              {sources.map((source, index) => {
                const value = day.sources[source] ?? 0;
                if (!value) return null;
                const radius =
                  108 +
                  (sources.slice(0, index).reduce((sum, key) => sum + (day.sources[key] ?? 0), 0) /
                    max) *
                    48;
                const from = polar(220, 220, radius, angle);
                const to = polar(220, 220, radius + (value / max) * 48, angle);
                return (
                  <line
                    key={source}
                    x1={from[0]}
                    y1={from[1]}
                    x2={to[0]}
                    y2={to[1]}
                    stroke={sourceColors[source]}
                    strokeWidth={activeDay === day.day ? 15 : 12}
                    strokeLinecap="round"
                    opacity={day.expected ? 0.5 : 1}
                  />
                );
              })}
              <line
                x1={start[0]}
                y1={start[1]}
                x2={end[0]}
                y2={end[1]}
                stroke="transparent"
                strokeWidth="21"
              >
                <title>
                  Day {day.day}: {merchantMoney(day.received)} received,{" "}
                  {merchantMoney(day.expected)} expected
                </title>
              </line>
            </g>
          );
        })}
        {[1, 8, 15, 22, report.daysInMonth].map((day) => {
          const point = polar(220, 220, 197, ((day - 0.5) / report.daysInMonth) * 360);
          return (
            <text key={day} x={point[0]} y={point[1]} textAnchor="middle" dominantBaseline="middle">
              {day}
            </text>
          );
        })}
        {showPace &&
          (() => {
            const point = polar(220, 220, 178, (report.today / report.daysInMonth) * 360);
            return (
              <circle
                cx={point[0]}
                cy={point[1]}
                r="6"
                fill="var(--background)"
                stroke="var(--foreground)"
                strokeWidth="2"
              />
            );
          })()}
      </svg>
      <div className="merchant-overview-clock-center" aria-live="polite" aria-atomic="true">
        <span>{selected ? `Day ${selected.day}` : "Receipts"}</span>
        <strong>{merchantMoney(selected ? selected.received + selected.expected : total)}</strong>
        <span>
          {selected
            ? `${merchantMoney(selected.expected)} in transit`
            : `${Math.round(progress)}% of ${merchantMoney(report.target)}`}
        </span>
        {!selected && (
          <Badge variant={total >= report.pace ? "success-light" : "warning-light"}>
            {total >= report.pace ? "On pace" : "Behind pace"}
          </Badge>
        )}
        {selected && <span>{merchantMoney(selected.received)} received</span>}
      </div>
      <div className="merchant-overview-clock-legend">
        <DotLabel color="#009f8b">Received {merchantMoney(report.received)}</DotLabel>
        <DotLabel color="#a3a3a3">In transit {merchantMoney(report.expected)}</DotLabel>
        {showPace && <span>○ Pace {merchantMoney(report.pace)}</span>}
        {showPrior && <span>▰ Last month {merchantMoney(prior)}</span>}
      </div>
    </div>
  );
}

function Receipts({ book }: { book: MerchantInventoryBook }) {
  const [month, setMonth] = useState(merchantAsOf.slice(0, 7));
  const [sources, setSources] = useState<MerchantReceiptChannel[]>(merchantReceiptSources);
  const [activeDay, setActiveDay] = useState<number | null>(null);
  const [showPace, setShowPace] = useState(true);
  const [showPrior, setShowPrior] = useState(false);
  const [refreshed, setRefreshed] = useState(0);
  const report = readMerchantReceipts(book, month, sources, merchantAsOf);
  const months = [
    ...new Set([
      merchantAsOf.slice(0, 7),
      ...book.receipts.map((receipt) => (receipt.receivedAt ?? receipt.expectedAt).slice(0, 7)),
    ]),
  ]
    .sort()
    .reverse();
  function exportReceipts() {
    const escape = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
    const rows = [
      ["Date", "SKU", "Source", "Status", "Units", "Unit cost USD", "Total USD"],
      ...report.receipts.map((receipt) => [
        receipt.receivedAt ?? receipt.expectedAt,
        book.skus.find((sku) => sku.id === receipt.skuId)?.sku ?? receipt.skuId,
        merchantReceiptLabels[receipt.channel],
        receipt.status,
        receipt.units,
        (receipt.unitCostCents / 100).toFixed(2),
        ((receipt.units * receipt.unitCostCents) / 100).toFixed(2),
      ]),
    ];
    const blob = new Blob([rows.map((row) => row.map(escape).join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bricklane-receipts-${month}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <Frame dense className="merchant-overview-receipts" role="region" aria-label="Receipts">
      <FrameHeader className="merchant-overview-panel-heading">
        <div>
          <FrameTitle>Receipts</FrameTitle>
          <FrameDescription>
            {sources.length === merchantReceiptSources.length
              ? "All sources"
              : `${sources.length} sources`}
            , {month === merchantAsOf.slice(0, 7) ? "this month" : monthLabel(month)}
          </FrameDescription>
        </div>
        <div className="merchant-overview-receipt-actions">
          <Select
            value={month}
            onValueChange={(value) => {
              setMonth(value);
              setActiveDay(null);
            }}
          >
            <SelectTrigger aria-label="Receipt period">
              <CalendarDays />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map((value) => (
                <SelectItem key={value} value={value}>
                  {value === merchantAsOf.slice(0, 7) ? "This month" : monthLabel(value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="merchant-overview-button-group">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Receipt display options">
                  <SlidersHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="merchant-overview-menu">
                <DropdownMenuLabel>Sources</DropdownMenuLabel>
                {merchantReceiptSources.map((source) => (
                  <DropdownMenuCheckboxItem
                    key={source}
                    checked={sources.includes(source)}
                    onSelect={(event) => event.preventDefault()}
                    onCheckedChange={(checked) => {
                      setSources((current) =>
                        checked ? [...current, source] : current.filter((item) => item !== source),
                      );
                      setActiveDay(null);
                    }}
                  >
                    {merchantReceiptLabels[source]}
                  </DropdownMenuCheckboxItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem
                  checked={showPace}
                  onCheckedChange={(checked) => setShowPace(checked === true)}
                >
                  Show pace marker
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  checked={showPrior}
                  onCheckedChange={(checked) => setShowPrior(checked === true)}
                >
                  Compare last month
                </DropdownMenuCheckboxItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              variant="outline"
              size="icon"
              aria-label="Refresh receipts"
              onClick={() => {
                setRefreshed((count) => count + 1);
                setActiveDay(null);
              }}
            >
              <RefreshCw />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="More receipt actions">
                  <Ellipsis />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="merchant-overview-menu">
                <DropdownMenuItem onSelect={exportReceipts}>
                  <Download />
                  Export receipts CSV
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    setSources(merchantReceiptSources);
                    setShowPace(true);
                    setShowPrior(false);
                    setActiveDay(null);
                  }}
                >
                  Reset display
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </FrameHeader>
      <FramePanel fit className="merchant-overview-receipt-body">
        <ReceiptsClock
          report={report}
          sources={sources}
          activeDay={activeDay}
          setActiveDay={setActiveDay}
          showPace={showPace}
          showPrior={showPrior}
        />
        <div className="merchant-overview-receipt-stats">
          <div>
            <span>Forecast</span>
            <strong>{merchantMoney(report.forecast)}</strong>
            <span>
              {report.target ? Math.round((report.forecast / report.target) * 100) : 0}% of budget
            </span>
          </div>
          <div>
            <span>Per Day Needed</span>
            <strong>{merchantMoney(report.neededPerDay)}</strong>
            <span>{merchantMoney(report.dailyAverage)} so far</span>
          </div>
          <div>
            <span>In Transit</span>
            <strong>{merchantMoney(report.expected)}</strong>
            <span>
              {report.receipts.filter((receipt) => receipt.status === "expected").length} deliveries
              this month
            </span>
          </div>
        </div>
        <div className="merchant-overview-source-heading">
          <span>Source</span>
          <span>Receipts vs last month</span>
        </div>
        <div className="merchant-overview-sources">
          {report.sourceRows.map((source) => {
            const Icon = sourceIcons[source.name];
            const change = source.prior
              ? ((source.received - source.prior) / source.prior) * 100
              : null;
            return (
              <div key={source.name} className="merchant-overview-source">
                <span
                  className="merchant-overview-icon"
                  style={{ color: sourceColors[source.name] }}
                >
                  <Icon />
                </span>
                <div>
                  <strong>{merchantReceiptLabels[source.name]}</strong>
                  <span>
                    {report.received ? Math.round((source.received / report.received) * 100) : 0}% ·{" "}
                    {merchantMoney(source.expected)} in transit
                  </span>
                </div>
                <div>
                  <strong>{merchantMoney(source.received)}</strong>
                  {change !== null ? (
                    <Badge variant={change >= 0 ? "success-light" : "destructive-light"}>
                      {change >= 0 ? <ArrowUpRight /> : <ArrowDownRight />}
                      {percent(Math.abs(change))}
                    </Badge>
                  ) : (
                    <span>No prior receipts</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {sources.length === 0 && (
          <p className="merchant-overview-empty">
            Choose a source in display options to view receipts.
          </p>
        )}
        <p className="merchant-overview-refresh" role="status">
          {refreshed
            ? `Refreshed from inventory book · ${refreshed}`
            : `As of ${dateLabel(merchantAsOf)} · Replenishment budget follows SKU demand`}
        </p>
      </FramePanel>
    </Frame>
  );
}

const categoryIcons: Record<string, typeof Package> = {
  Coffee,
  Audio: Activity,
  Headphones,
  Monitors: Monitor,
  Gaming: Gamepad2,
  Wireless: Wifi,
  Workspace: Monitor,
  "Smart Home": Box,
};

function TopCategories({
  book,
  href,
}: {
  book: MerchantInventoryBook;
  href: (path: string) => string;
}) {
  const [rankBy, setRankBy] = useState<"revenue" | "units">("revenue");
  const categories = readMerchantCategories(book).sort(
    (left, right) => right[rankBy] - left[rankBy] || left.name.localeCompare(right.name),
  );
  return (
    <Frame dense className="merchant-overview-categories" role="region" aria-label="Top Categories">
      <FrameHeader className="merchant-overview-panel-heading">
        <div>
          <FrameTitle>Top Categories</FrameTitle>
          <FrameDescription>
            <button
              className="merchant-overview-rank"
              onClick={() => setRankBy((value) => (value === "revenue" ? "units" : "revenue"))}
              aria-label={`Rank categories by ${rankBy === "revenue" ? "units sold" : "revenue"}`}
            >
              {rankBy === "revenue" ? "Revenue" : "Units sold"}
              <ChevronDown />
            </button>
            , 4 weeks to {dateLabel(merchantAsOf)}
          </FrameDescription>
        </div>
        <Button variant="outline" asChild>
          <a href={href("/assortment/lines?period=4")}>View all</a>
        </Button>
      </FrameHeader>
      <FramePanel fit className="merchant-overview-category-list">
        {categories.slice(0, 8).map((category, index) => {
          const Icon = categoryIcons[category.name] ?? Package;
          return (
            <a
              key={category.name}
              className="merchant-overview-category"
              href={href(
                `/assortment/lines?category=${merchantCategoryKey(category.name)}&period=4`,
              )}
            >
              <span
                className="merchant-overview-category-icon"
                style={{ "--category-hue": index * 34 } as CSSProperties}
              >
                <Icon />
              </span>
              <span>
                <strong>{category.name}</strong>
                <span>
                  {merchantMoney(category.revenue)} · {number(category.units)} units
                </span>
              </span>
              {category.change !== null && (
                <Badge variant={category.change >= 0 ? "success-light" : "destructive-light"}>
                  {category.change >= 0 ? <ArrowUpRight /> : <ArrowDownRight />}
                  {percent(Math.abs(category.change))}
                </Badge>
              )}
            </a>
          );
        })}
        {categories.length === 0 && (
          <p className="merchant-overview-empty">Add a SKU to see category performance.</p>
        )}
        <div className="merchant-overview-category-total">
          {Math.min(8, categories.length)} of {categories.length} categories
          <span>
            {merchantMoney(categories.reduce((total, category) => total + category.revenue, 0))}{" "}
            total revenue
          </span>
        </div>
      </FramePanel>
    </Frame>
  );
}

export function MerchantOverview({
  book,
  href,
}: {
  book: MerchantInventoryBook;
  href: (path: string) => string;
}) {
  return (
    <section className="merchant-overview" aria-label="Merchant overview">
      <InventoryCards book={book} href={href} />
      <div className="merchant-overview-details">
        <Receipts book={book} />
        <TopCategories book={book} href={href} />
      </div>
    </section>
  );
}
