import { useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  Columns3,
  Download,
  Ellipsis,
  Filter,
  Layers3,
  Package,
  PieChart,
  Plus,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Target,
  Wallet,
  X,
} from "lucide-react";
import { Bar, BarChart, Cell, XAxis, YAxis } from "recharts";
import { DataGridColumnVisibility } from "@/components/reui/data-grid/data-grid-column-visibility";
import { DataGridPagination } from "@/components/reui/data-grid/data-grid-pagination";
import { DomainRecordGrid, type DomainField } from "@/blocks/data/grid-advanced-model-grid";
import { GridFrame, GridSearch, NumericField } from "@/blocks/data/grid-advanced-shared";
import { MerchChoice } from "@/blocks/data/grid-advanced-merch-review-ui";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ToggleGroup, ToggleGroupItem } from "@/templates/workflow/free/flowly-toggle-group";
import { downloadFile } from "@/lib/download";
import { useIsMobile } from "@/hooks/use-mobile";
import { NewMerchantSku } from "./merchant-inventory";
import {
  addMerchantSku,
  merchantAsOf,
  merchantCategories,
  merchantSkuStatus,
  merchantStatusLabels,
  type MerchantInventoryBook,
} from "./merchant-inventory-model";
import { merchantCategoryKey } from "./merchant-overview-model";
import {
  createMerchantMixDraft,
  merchantAssortmentCsv,
  merchantMixCsv,
  merchantMixTargets,
  readAssortmentLines,
  readAssortmentPeriod,
  readMerchantMix,
  type AssortmentLine,
  type AssortmentPeriod,
  type AssortmentStatus,
  type MerchantMixCategory,
  type MerchantMixDraft,
  type MerchantMixLine,
} from "./merchant-assortment-model";
import "./merchant-assortment.css";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const compactCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
const integer = new Intl.NumberFormat("en-US");
const money = (cents: number) => currency.format(cents / 100);
const compact = (cents: number) => compactCurrency.format(cents / 100);
const percent = (bps: number | null) => (bps === null ? "—" : `${(bps / 100).toFixed(1)}%`);
const statusOptions: AssortmentStatus[] = ["On Track", "At Risk", "Off Track", "No Sales"];
const defaultCategories = [
  "Coffee",
  "Audio",
  "Headphones",
  "Personal Care",
  "Smart Home",
  "Wireless",
  "Workspace",
  "Monitors",
];
const trendConfig = { value: { label: "Sales value", color: "#009e91" } };

type Props = {
  book: MerchantInventoryBook;
  path: string;
  query: URLSearchParams;
  href: (path: string) => string;
  onChange: Dispatch<SetStateAction<MerchantInventoryBook>>;
  onSubmitOrders?: (lines: MerchantMixLine[]) => string | null;
};

function categoryFromQuery(query: URLSearchParams) {
  const value = query.get("category");
  return (
    merchantCategories.find((name) => name === value || merchantCategoryKey(name) === value) ??
    "all"
  );
}

function changeQuery(props: Props, changes: Record<string, string | null>) {
  const next = new URLSearchParams(props.query);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null) next.delete(key);
    else next.set(key, value);
  }
  window.location.hash = props.href(`${props.path}${next.size ? `?${next}` : ""}`);
}

function periodEnd(period: AssortmentPeriod) {
  return new Date(Date.parse(merchantAsOf) - (period === "prior4w" ? 28 * 86400000 : 0));
}

function SalesComparison({ row, period }: { row: AssortmentLine; period: AssortmentPeriod }) {
  const values = [
    { period: "Previous four weeks", value: row.priorRevenueCents / 100 },
    { period: "Latest four weeks", value: row.latestRevenueCents / 100 },
  ];
  return (
    <ChartContainer
      config={trendConfig}
      initialDimension={{ width: 140, height: 32 }}
      className="merchant-line-comparison"
      role="img"
      aria-label={`${row.sku.name}: previous four weeks ${money(row.priorRevenueCents)}, latest four weeks ${money(row.latestRevenueCents)}; valued at current catalogue prices`}
    >
      <BarChart
        data={values}
        margin={{ top: 2, right: 6, bottom: 0, left: 6 }}
        accessibilityLayer={false}
      >
        <XAxis dataKey="period" hide />
        <YAxis hide domain={[0, "dataMax"]} />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              formatter={(value) => <span>{currency.format(Number(value))}</span>}
            />
          }
        />
        <Bar dataKey="value" radius={2} isAnimationActive={false}>
          <Cell fill="#a6a0ff" opacity={period === "prior4w" ? 1 : 0.45} />
          <Cell fill="#009e91" opacity={period === "4w" ? 1 : 0.45} />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

function KpiStatus({ row }: { row: AssortmentLine }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className="merchant-kpi-status"
          aria-label={`KPI status for ${row.sku.name}: ${row.status}, ${row.met} of 3 met`}
        >
          <span>
            <strong>{row.status}</strong>
            <small>{row.status === "No Sales" ? "No recorded sales" : `${row.met}/3 met`}</small>
          </span>
          <span className="merchant-kpi-checks" aria-hidden="true">
            {row.checks.map((check) => (
              <i
                key={check.label}
                data-passed={row.status === "No Sales" ? "empty" : String(check.passed)}
              />
            ))}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="merchant-assortment-popover" align="end">
        <strong>{row.sku.name}</strong>
        <p>{row.status}. Stock is the current inventory position.</p>
        <ul>
          {row.checks.map((check) => (
            <li key={check.label}>
              <span>{check.label}</span>
              <span>{check.passed ? "Met" : "Not met"}</span>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function MerchantLines(props: Props) {
  const { book, query, href, onChange } = props;
  const period = readAssortmentPeriod(query.get("period"));
  const category = categoryFromQuery(query);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [guardrails, setGuardrails] = useState({ weeklySalesCents: 200000, marginFloorBps: 2500 });
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [hidden, setHidden] = useState<string[]>([]);
  const [selection, setSelection] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [notice, setNotice] = useState("");
  const [savedReview, setSavedReview] = useState<{
    count: number;
    date: string;
    csv: string;
  } | null>(null);
  const addOpener = useRef<HTMLButtonElement>(null);
  const detailOpener = useRef<HTMLButtonElement>(null);
  const rows = useMemo(
    () => readAssortmentLines(book, period, guardrails),
    [book, period, guardrails],
  );
  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return rows.filter(
      (row) =>
        (category === "all" || row.sku.category === category) &&
        (status === "all" || row.status === status) &&
        (!needle ||
          [row.sku.name, row.sku.sku, row.sku.category].some((value) =>
            value.toLowerCase().includes(needle),
          )),
    );
  }, [rows, category, status, search]);
  const exported = selection.length
    ? rows.filter((row) => selection.includes(row.sku.id))
    : filtered;
  const detail = rows.find((row) => row.sku.id === detailId);
  const date = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(periodEnd(period));
  function firstPage() {
    setPagination((current) => ({ ...current, pageIndex: 0 }));
    setSelection([]);
  }
  function openDetails(row: AssortmentLine, opener: HTMLButtonElement) {
    detailOpener.current = opener;
    setDetailId(row.sku.id);
  }
  function exportLines(items = exported) {
    downloadFile("merchant-lines.csv", merchantAssortmentCsv(items, period), "text/csv");
  }
  const fields: DomainField<AssortmentLine>[] = [
    {
      id: "select",
      title: "Select",
      size: 40,
      hideable: false,
      value: () => "",
      render: (row, _index, gridRow) => (
        <Checkbox
          aria-label={`Select ${row.sku.name}`}
          checked={gridRow.getIsSelected()}
          onCheckedChange={(checked) => gridRow.toggleSelected(!!checked)}
        />
      ),
    },
    {
      id: "name",
      title: "Line",
      size: 250,
      hideable: false,
      value: (row) => row.sku.name,
      render: (row) => (
        <div className="merchant-line-product">
          <span className="merchant-line-artwork">
            {row.sku.photoDataUrl ? (
              <img src={row.sku.photoDataUrl} alt="" />
            ) : (
              <Package size={18} />
            )}
          </span>
          <div>
            <Button
              variant="ghost"
              className="merchant-line-open"
              aria-label={`Open ${row.sku.name}`}
              onClick={(event) => openDetails(row, event.currentTarget)}
            >
              {row.sku.name}
            </Button>
            <small>ID: {row.sku.sku}</small>
          </div>
        </div>
      ),
    },
    {
      id: "revenue",
      title: "Revenue",
      size: 145,
      value: (row) => row.revenueCents,
      className: "merchant-line-numeric",
      render: (row) => (
        <div className="merchant-line-revenue">
          <strong title={money(row.revenueCents)} data-value={row.revenueCents}>
            {row.units ? compact(row.revenueCents) : "No sales"}
          </strong>
          {row.units > 0 && row.growthBps !== null && (
            <span data-positive={row.growthBps >= 0}>
              {row.growthBps >= 0 ? <ArrowUpRight /> : <ArrowDownRight />}
              {percent(Math.abs(row.growthBps))}
            </span>
          )}
        </div>
      ),
    },
    {
      id: "trend",
      title: "Revenue Trend",
      size: 165,
      value: (row) => row.latestRevenueCents - row.priorRevenueCents,
      render: (row) => <SalesComparison row={row} period={period} />,
    },
    {
      id: "profit",
      title: "Profit",
      size: 120,
      value: (row) => row.profitCents,
      className: "merchant-line-numeric",
      render: (row) => (
        <strong title={money(row.profitCents)} data-value={row.profitCents}>
          {row.units ? compact(row.profitCents) : "No sales"}
        </strong>
      ),
    },
    {
      id: "promotions",
      title: "Promo Calendar",
      size: 210,
      value: () => "Not recorded",
      render: () => (
        <div className="merchant-line-unrecorded">
          <span>Promotion dates not recorded</span>
          <a href={href("/promo")}>View promotion plan</a>
        </div>
      ),
    },
    {
      id: "status",
      title: "KPI Status",
      size: 165,
      value: (row) => row.met,
      render: (row) => <KpiStatus row={row} />,
    },
    {
      id: "actions",
      title: "Actions",
      size: 58,
      hideable: false,
      value: () => "",
      render: (row) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${row.sku.name}`}
              onPointerDownCapture={(event) => {
                detailOpener.current = event.currentTarget;
              }}
              onFocusCapture={(event) => {
                detailOpener.current = event.currentTarget;
              }}
            >
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onSelect={() => {
                setDetailId(row.sku.id);
              }}
            >
              View KPI details
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => exportLines([row])}>Export line CSV</DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href={href("/home")}>Open inventory</a>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];
  return (
    <section
      className="merchant-assortment merchant-assortment-lines"
      aria-label="Product line KPI review"
      data-merchant-assortment="lines"
    >
      <DomainRecordGrid
        data={filtered}
        fields={fields}
        getRowId={(row) => row.sku.id}
        selection={selection}
        onSelectionChange={setSelection}
        hidden={hidden}
        onHiddenChange={setHidden}
        pagination={pagination}
        onPaginationChange={setPagination}
        scrollArea="horizontal"
        className="merchant-lines-grid"
        renderFrame={(content, table) => (
          <GridFrame
            title="Line KPIs"
            description={`4 weeks to ${date}${period === "4w" ? " · vs prior 4 weeks" : " · prior recorded window"}`}
            className="merchant-assortment-frame"
            actions={
              <>
                <ToggleGroup
                  aria-label="Sales period"
                  value={[period]}
                  onValueChange={(values) => {
                    if (values[0] === "4w" || values[0] === "prior4w") {
                      changeQuery(props, { period: values[0] === "4w" ? "4" : "prior4w" });
                      firstPage();
                    }
                  }}
                  spacing={0}
                  size="sm"
                  variant="outline"
                >
                  <ToggleGroupItem value="4w">4W</ToggleGroupItem>
                  <ToggleGroupItem value="prior4w">Prior 4W</ToggleGroupItem>
                </ToggleGroup>
                <Button
                  ref={addOpener}
                  size="sm"
                  aria-label="Add Line"
                  onClick={() => setAdding(true)}
                >
                  <Plus />
                  <span className="merchant-assortment-action-label">Add Line</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  aria-label="Submit review"
                  onClick={() => setReviewing(true)}
                  disabled={!exported.length}
                >
                  <Send />
                  <span className="merchant-assortment-action-label">Submit Review</span>
                </Button>
              </>
            }
          >
            <div className="merchant-assortment-toolbar">
              <GridSearch
                value={search}
                onChange={(value) => {
                  setSearch(value);
                  firstPage();
                }}
                placeholder="Search lines"
              />
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" aria-label="Filter lines">
                    <Filter />
                    <span className="merchant-assortment-action-label">Filter</span>
                    {(category !== "all" || status !== "all") && (
                      <Badge variant="secondary" size="xs">
                        {Number(category !== "all") + Number(status !== "all")}
                      </Badge>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="merchant-assortment-popover" align="start">
                  <MerchChoice
                    id="merchant-lines-category"
                    label="Category"
                    value={category}
                    options={[
                      { value: "all", label: "All categories" },
                      ...merchantCategories.map((name) => ({ value: name, label: name })),
                    ]}
                    onChange={(value) => {
                      changeQuery(props, {
                        category: value === "all" ? null : merchantCategoryKey(value),
                      });
                      firstPage();
                    }}
                  />
                  <MerchChoice
                    id="merchant-lines-status"
                    label="KPI status"
                    value={status}
                    options={[
                      { value: "all", label: "All statuses" },
                      ...statusOptions.map((value) => ({ value, label: value })),
                    ]}
                    onChange={(value) => {
                      setStatus(value);
                      firstPage();
                    }}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      changeQuery(props, { category: null });
                      setStatus("all");
                      setSearch("");
                      firstPage();
                    }}
                  >
                    Clear filters
                  </Button>
                </PopoverContent>
              </Popover>
              <div className="merchant-assortment-toolbar-end">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" aria-label="Guardrails">
                      <SlidersHorizontal />
                      <span className="merchant-assortment-action-label">Guardrails</span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="merchant-assortment-popover" align="end">
                    <strong>Guardrails</strong>
                    <p>
                      Financial targets re-score all recorded lines. Stock uses each SKU's current
                      reorder point.
                    </p>
                    <Label className="merchant-assortment-number-label">
                      Weekly sales target, USD
                      <NumericField
                        label="Weekly sales target"
                        value={guardrails.weeklySalesCents / 100}
                        min={0}
                        max={1000000}
                        step={100}
                        onValueChange={(value) => {
                          setGuardrails((current) => ({
                            ...current,
                            weeklySalesCents: Math.round(value * 100),
                          }));
                          firstPage();
                        }}
                      />
                    </Label>
                    <Label className="merchant-assortment-number-label">
                      Margin floor, %
                      <NumericField
                        label="Margin floor"
                        value={guardrails.marginFloorBps / 100}
                        min={0}
                        max={100}
                        step={1}
                        onValueChange={(value) => {
                          setGuardrails((current) => ({
                            ...current,
                            marginFloorBps: Math.round(value * 100),
                          }));
                          firstPage();
                        }}
                      />
                    </Label>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setGuardrails({ weeklySalesCents: 200000, marginFloorBps: 2500 });
                        firstPage();
                      }}
                    >
                      Reset guardrails
                    </Button>
                  </PopoverContent>
                </Popover>
                <DataGridColumnVisibility
                  table={table}
                  trigger={
                    <Button variant="outline" size="icon-sm" aria-label="Display line columns">
                      <Columns3 />
                    </Button>
                  }
                />
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={selection.length ? "Export selected lines" : "Export lines CSV"}
                  onClick={() => exportLines()}
                >
                  <Download />
                </Button>
              </div>
            </div>
            {category !== "all" && (
              <div className="merchant-assortment-filter-chip">
                <span>{category}</span>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Clear category filter"
                  onClick={() => {
                    changeQuery(props, { category: null });
                    firstPage();
                  }}
                >
                  <X />
                </Button>
              </div>
            )}
            {content}
            <div className="merchant-assortment-legend">
              <span>
                <i className="merchant-assortment-latest" />
                Latest 4 weeks
              </span>
              <span>
                <i className="merchant-assortment-prior" />
                Previous 4 weeks
              </span>
              <small>
                Recorded sales units valued at current catalogue prices. Promotion dates are not
                recorded.
              </small>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setHidden([]);
                  setStatus("all");
                  setSearch("");
                  setGuardrails({ weeklySalesCents: 200000, marginFloorBps: 2500 });
                  changeQuery(props, { category: null, period: "4" });
                  firstPage();
                }}
              >
                Reset View
              </Button>
            </div>
            <DataGridPagination
              info="{from} - {to} of {count} lines"
              className="border-t px-4 py-2"
            />
          </GridFrame>
        )}
      />
      {query.get("period") && !["4", "4w", "prior4w"].includes(query.get("period")!) && (
        <p role="status" className="merchant-assortment-note">
          Only the latest and previous four-week counts are recorded. Showing the latest four weeks.
        </p>
      )}
      {notice && (
        <p role="status" className="merchant-assortment-note">
          {notice}
        </p>
      )}
      {savedReview && (
        <section className="merchant-mix-staged" aria-label="Saved assortment review">
          <strong>
            {savedReview.count} lines reviewed · four weeks to {savedReview.date}
          </strong>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadFile("merchant-assortment-review.csv", savedReview.csv, "text/csv")
            }
          >
            <Download />
            Download review snapshot
          </Button>
        </section>
      )}
      {adding && (
        <NewMerchantSku
          book={book}
          open={adding}
          onOpenChange={setAdding}
          canDraftPo={false}
          opener={addOpener}
          title="New Line"
          submitLabel="Create Line"
          showPricing
          onCreate={(draft) => {
            onChange(addMerchantSku(book, draft));
            setSearch("");
            setStatus("all");
            changeQuery(props, { category: merchantCategoryKey(draft.category), period: "4" });
            firstPage();
            setNotice(`${draft.name} added to inventory with no recorded sales.`);
          }}
        />
      )}
      <Sheet
        open={!!detail}
        onOpenChange={(open) => {
          if (!open) setDetailId(null);
        }}
      >
        <SheetContent
          className="merchant-assortment-sheet"
          onCloseAutoFocus={(event) => {
            if (detailOpener.current?.isConnected) {
              event.preventDefault();
              detailOpener.current.focus();
            }
          }}
        >
          <SheetHeader>
            <SheetTitle>{detail?.sku.name ?? "Line details"}</SheetTitle>
            <SheetDescription>
              {detail?.sku.sku} · {detail?.sku.category}
            </SheetDescription>
          </SheetHeader>
          {detail && (
            <div className="merchant-assortment-sheet-body">
              <Badge variant="secondary">{detail.status}</Badge>
              <dl>
                <dt>Units sold</dt>
                <dd>{integer.format(detail.units)}</dd>
                <dt>Sales value</dt>
                <dd>{money(detail.revenueCents)}</dd>
                <dt>Profit at catalogue prices</dt>
                <dd>{money(detail.profitCents)}</dd>
                <dt>Margin</dt>
                <dd>{percent(detail.marginBps)}</dd>
                <dt>Change from prior window</dt>
                <dd>{percent(detail.growthBps)}</dd>
                <dt>Current on hand</dt>
                <dd>{integer.format(detail.sku.onHand)}</dd>
                <dt>Stock status</dt>
                <dd>{merchantStatusLabels[merchantSkuStatus(detail.sku)]}</dd>
                <dt>Buyer</dt>
                <dd>
                  {book.buyers.find((buyer) => buyer.id === detail.sku.buyerId)?.name ??
                    "Unassigned"}
                </dd>
              </dl>
              <p>
                Sales and profit use recorded unit counts and current catalogue prices/costs.
                Promotion dates and older windows are not recorded.
              </p>
              <Button variant="outline" asChild>
                <a href={href("/home")}>Open inventory</a>
              </Button>
              <Button onClick={() => exportLines([detail])}>
                <Download />
                Export line CSV
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>
      <Dialog open={reviewing} onOpenChange={setReviewing}>
        <DialogContent className="merchant-assortment-review">
          <DialogHeader>
            <DialogTitle>Submit assortment review</DialogTitle>
            <DialogDescription>
              {exported.length} {selection.length ? "selected" : "filtered"} lines, four weeks to{" "}
              {date}.
            </DialogDescription>
          </DialogHeader>
          <dl>
            <dt>Sales value</dt>
            <dd>{money(exported.reduce((sum, row) => sum + row.revenueCents, 0))}</dd>
            <dt>Profit</dt>
            <dd>{money(exported.reduce((sum, row) => sum + row.profitCents, 0))}</dd>
            <dt>On track</dt>
            <dd>{exported.filter((row) => row.status === "On Track").length} lines</dd>
          </dl>
          <p>
            Save an exact, downloadable snapshot of this review. Inventory quantities stay with the
            stock ledger.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewing(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setSavedReview({
                  count: exported.length,
                  date,
                  csv: merchantAssortmentCsv(exported, period),
                });
                setNotice(`Review saved for ${exported.length} lines, four weeks to ${date}.`);
                setReviewing(false);
              }}
            >
              Submit Review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

const mixRows = [
  { id: "share", title: "Share", unit: "%", icon: PieChart },
  { id: "supplier", title: "Supplier", unit: "", icon: Layers3 },
  { id: "target", title: "Target", unit: "%", icon: Target },
  { id: "tolerance", title: "Tolerance", unit: "pp", icon: ArrowLeftRight },
  { id: "minimum", title: "Min order", unit: "$k", icon: Wallet },
  { id: "cost", title: "Unit cost", unit: "$", icon: Package },
  { id: "value", title: "Value", unit: "$k", icon: Wallet },
  { id: "order", title: "Order", unit: "$k", icon: RefreshCw },
] as const;
type MixRow = (typeof mixRows)[number];

function MerchantMix(props: Props) {
  const { book, query, onSubmitOrders } = props;
  const mobile = useIsMobile();
  const categoryFilter = categoryFromQuery(query);
  const initialCategories =
    categoryFilter !== "all" && !defaultCategories.includes(categoryFilter)
      ? [...defaultCategories, categoryFilter]
      : defaultCategories;
  const [draft, setDraft] = useState(() => createMerchantMixDraft(book, initialCategories));
  const [saved, setSaved] = useState(draft);
  const [hidden, setHidden] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState(initialCategories[0]);
  const [staged, setStaged] = useState<MerchantMixLine[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [version, setVersion] = useState(1);
  const [adding, setAdding] = useState(false);
  const [newCategory, setNewCategory] = useState(
    merchantCategories.find((name) => !initialCategories.includes(name)) ?? "",
  );
  const [costsChecked, setCostsChecked] = useState(false);
  const addCategoryOpener = useRef<HTMLButtonElement>(null);
  const report = useMemo(() => readMerchantMix(book, draft), [book, draft]);
  const shown = report.categories.filter(
    (category) => categoryFilter === "all" || category.name === categoryFilter,
  );
  const selected =
    report.categories.find((category) => category.name === selectedCategory) ??
    report.categories[0];
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const counts = ["On plan", "Watch", "Off plan", "Unpriced", "On hold"].map((name) => ({
    name,
    count: report.categories.filter((category) => category.state === name).length,
  }));
  const stagedValue = staged.reduce(
    (sum, line) =>
      sum + line.units * (book.skus.find((sku) => sku.id === line.skuId)?.unitCostCents ?? 0),
    0,
  );
  function update(transform: (current: MerchantMixDraft) => MerchantMixDraft) {
    setDraft(transform);
    setStaged([]);
    setError("");
    setNotice("");
  }
  function setNumber(
    key: "targets" | "tolerances" | "minimums" | "orderBudgets",
    name: string,
    value: number,
  ) {
    if (!Number.isFinite(value)) return;
    update((current) => ({
      ...current,
      [key]: { ...current[key], [name]: Math.max(0, Math.round(value)) },
    }));
  }
  function exportMix() {
    downloadFile("merchant-stock-mix.csv", merchantMixCsv(report, draft), "text/csv");
  }
  function copyRules() {
    if (!selected) return;
    update((current) => ({
      ...current,
      tolerances: Object.fromEntries(
        current.categories.map((name) => [name, current.tolerances[selected.name] ?? 200]),
      ),
      minimums: Object.fromEntries(
        current.categories.map((name) => [name, current.minimums[selected.name] ?? 100000]),
      ),
    }));
    setNotice(`Copied ${selected.name}'s tolerance and minimum order to every category.`);
  }
  function submitOrders() {
    if (!staged.length || !onSubmitOrders) return;
    const failure = onSubmitOrders(staged);
    if (failure !== null) {
      setError(failure);
      return;
    }
    const committedDraft = { ...draft, orderBudgets: {} };
    setSaved(committedDraft);
    setVersion((current) => current + 1);
    setNotice(
      `${staged.length} replenishment lines submitted to purchase orders. Stock increases when delivery is received.`,
    );
    setStaged([]);
    setError("");
    setDraft(committedDraft);
  }
  const budgetControl = (
    <Label className="merchant-assortment-number-label merchant-mix-budget">
      Working budget, USD
      <NumericField
        label="Working stock budget"
        value={draft.budgetCents / 100}
        min={0}
        max={10000000}
        step={1000}
        onValueChange={(value) =>
          update((current) => ({ ...current, budgetCents: Math.round(value * 100) }))
        }
      />
    </Label>
  );
  const costControls = (
    <div className="merchant-mix-cost-controls">
      <strong>Costs</strong>
      <small>
        {report.categories.filter((category) => category.averageCostCents !== null).length} of{" "}
        {report.categories.length} priced from inventory
      </small>
      <Button
        size="sm"
        onClick={() => {
          setCostsChecked(true);
          setNotice("Costs reviewed against the current inventory book.");
        }}
      >
        <RefreshCw />
        {costsChecked ? "Costs Reviewed" : "Update Costs"}
      </Button>
      <Button size="sm" variant="outline" onClick={copyRules}>
        Copy rules to all
      </Button>
      <small>Copies {selected?.name ?? "selected category"}'s tolerance and minimum order.</small>
    </div>
  );
  function cell(row: MixRow, category: MerchantMixCategory) {
    const name = category.name;
    if (row.id === "share")
      return (
        <div className="merchant-mix-share" data-state={category.state}>
          <strong>{(category.targetBps / 100).toFixed(1)}</strong>
          <span>{(category.actualBps / 100).toFixed(1)}</span>
          <small>
            {category.differenceBps > 0 ? "+" : ""}
            {(category.differenceBps / 100).toFixed(1)} pp
          </small>
        </div>
      );
    if (row.id === "supplier") {
      const suppliers = [
        ...new Set(
          category.skus
            .map((sku) => book.suppliers.find((supplier) => supplier.id === sku.supplierId)?.name)
            .filter(Boolean),
        ),
      ];
      return (
        <span title={suppliers.join(", ")}>
          {suppliers.length === 1 ? suppliers[0] : `${suppliers.length} suppliers`}
        </span>
      );
    }
    if (row.id === "target")
      return (
        <NumericField
          className="merchant-mix-number"
          label={`${name} target share`}
          min={0}
          max={100}
          step={0.1}
          value={category.targetBps / 100}
          onValueChange={(value) => setNumber("targets", name, value * 100)}
        />
      );
    if (row.id === "tolerance")
      return (
        <NumericField
          className="merchant-mix-number"
          label={`${name} tolerance`}
          min={0}
          max={100}
          step={0.1}
          value={category.toleranceBps / 100}
          onValueChange={(value) => setNumber("tolerances", name, value * 100)}
        />
      );
    if (row.id === "minimum")
      return (
        <NumericField
          className="merchant-mix-number"
          label={`${name} minimum order thousands USD`}
          min={0}
          max={10000}
          step={0.1}
          value={(draft.minimums[name] ?? 0) / 100000}
          onValueChange={(value) => setNumber("minimums", name, value * 100000)}
        />
      );
    if (row.id === "cost")
      return (
        <span title="Weighted current inventory cost per unit">
          {category.averageCostCents === null
            ? "Unpriced"
            : (category.averageCostCents / 100).toFixed(2)}
        </span>
      );
    if (row.id === "value")
      return (
        <span
          title={`${money(category.stockCents)} on hand; ${money(category.inboundCents)} in transit`}
          data-value={category.stockCents}
        >
          {(category.stockCents / 100000).toFixed(1)}
        </span>
      );
    if (category.state === "On hold") return <span>On hold</span>;
    return (
      <NumericField
        className="merchant-mix-number"
        label={`${name} order budget thousands USD`}
        min={0}
        max={10000}
        step={0.1}
        value={(draft.orderBudgets[name] ?? category.orderCents) / 100000}
        onValueChange={(value) => setNumber("orderBudgets", name, value * 100000)}
      />
    );
  }
  const fields: DomainField<MixRow>[] = [
    {
      id: "metric",
      title: "Aisle order",
      size: 158,
      hideable: false,
      className: "merchant-mix-row-title",
      value: (row) => row.title,
      header: () => <span className="merchant-mix-aisle">Aisle order</span>,
      render: (row) => (
        <div className="merchant-mix-row-heading">
          <span className="merchant-mix-row-icon">
            <row.icon size={14} />
          </span>
          <span>
            <strong>{row.title}</strong>
            {row.unit && <small>{row.unit}</small>}
            {row.id === "share" && <em>Target / actual</em>}
          </span>
        </div>
      ),
    },
    ...shown.map((category): DomainField<MixRow> => ({
      id: merchantCategoryKey(category.name),
      title: category.name,
      size: 82,
      className: "merchant-mix-value",
      value: (row) =>
        row.id === "value"
          ? category.stockCents
          : row.id === "target"
            ? category.targetBps
            : row.id === "order"
              ? category.orderCents
              : row.title,
      header: () => (
        <Button
          variant="ghost"
          className="merchant-mix-category-heading h-auto px-1 py-0 text-[11px] leading-[13px] font-normal tracking-normal normal-case"
          data-merchant-mix-header
          aria-pressed={selectedCategory === category.name}
          onClick={() => setSelectedCategory(category.name)}
        >
          <strong>{category.name}</strong>
          <small>{category.skus.length} SKUs</small>
        </Button>
      ),
      render: (row) => cell(row, category),
    })),
    {
      id: "total",
      title: "Plan total",
      size: 88,
      hideable: false,
      className: "merchant-mix-total",
      value: (row) => row.title,
      header: () => (
        <span className="merchant-mix-total-heading">
          Total<small>Plan categories</small>
        </span>
      ),
      render: (row) =>
        row.id === "share" ? (
          <div className="merchant-mix-share">
            <strong>{(report.targetTotalBps / 100).toFixed(1)}</strong>
            <span>{report.stockCents ? "100.0" : "0.0"}</span>
            <small>{report.categories.length} categories</small>
          </div>
        ) : row.id === "target" ? (
          <strong>{(report.targetTotalBps / 100).toFixed(1)}</strong>
        ) : row.id === "value" ? (
          <strong data-value={report.stockCents}>{(report.stockCents / 100000).toFixed(1)}</strong>
        ) : row.id === "order" ? (
          <strong data-value={report.orderCents}>{(report.orderCents / 100000).toFixed(1)}</strong>
        ) : (
          <span className="merchant-mix-no-total" aria-label="No total">
            ·
          </span>
        ),
    },
  ];
  return (
    <section
      className="merchant-assortment merchant-assortment-mix"
      aria-label="Store stock mix"
      data-merchant-assortment="mix"
    >
      <DomainRecordGrid
        data={[...mixRows]}
        fields={fields}
        getRowId={(row) => row.id}
        hidden={hidden}
        onHiddenChange={setHidden}
        scrollArea="horizontal"
        className="merchant-mix-grid"
        renderFrame={(content, table) => (
          <GridFrame
            title="Stock Mix"
            description={`Working plan · ${compact(draft.budgetCents)} · Orders v${version}`}
            className="merchant-assortment-frame"
            actions={
              <>
                <Button
                  ref={addCategoryOpener}
                  variant="outline"
                  size="sm"
                  aria-label="Add Category"
                  disabled={draft.categories.length >= merchantCategories.length}
                  onClick={() => {
                    setNewCategory(
                      merchantCategories.find((name) => !draft.categories.includes(name)) ?? "",
                    );
                    setAdding(true);
                  }}
                >
                  <Plus />
                  <span className="merchant-assortment-action-label">Add Category</span>
                </Button>
                {mobile && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="icon-sm" aria-label="Mix planning options">
                        <SlidersHorizontal />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="merchant-assortment-popover merchant-mix-settings"
                      align="end"
                    >
                      <strong>Mix planning options</strong>
                      {budgetControl}
                      {costControls}
                    </PopoverContent>
                  </Popover>
                )}
                <DataGridColumnVisibility
                  table={table}
                  trigger={
                    <Button variant="outline" size="sm" aria-label="Columns">
                      <Columns3 />
                      <span className="merchant-assortment-action-label">Columns</span>
                    </Button>
                  }
                />
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={`Stage ${report.lines.length} replenishment lines`}
                  disabled={!report.lines.length || !!report.error}
                  onClick={() => {
                    setStaged(report.lines.map((line) => ({ ...line })));
                    setError("");
                    setNotice(
                      `${report.lines.length} lines staged, ${money(report.orderCents)} at current SKU costs.`,
                    );
                  }}
                >
                  <ArrowLeftRight />
                  <span className="merchant-assortment-action-label">Stage Orders</span>
                  {report.lines.length > 0 && (
                    <Badge variant="secondary" size="xs">
                      {report.lines.length}
                    </Badge>
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Revert unsent changes"
                  disabled={!dirty && !staged.length}
                  onClick={() => {
                    setDraft(saved);
                    setStaged([]);
                    setError("");
                    setNotice("Unsent changes reverted.");
                  }}
                >
                  <RefreshCw />
                  <span className="merchant-assortment-action-label">Revert</span>
                </Button>
                <Button
                  size="sm"
                  aria-label="Submit Orders"
                  disabled={!staged.length || !onSubmitOrders}
                  onClick={submitOrders}
                >
                  <Send />
                  <span className="merchant-assortment-action-label">Submit Orders</span>
                </Button>
              </>
            }
          >
            <div className="merchant-mix-body">
              <aside className="merchant-mix-sidebar">
                <MerchChoice
                  id="merchant-mix-plan"
                  label="Plan"
                  value={draft.plan}
                  options={[
                    { value: "demand", label: "Current demand" },
                    { value: "balanced", label: "Balanced" },
                  ]}
                  onChange={(value) =>
                    update((current) => ({
                      ...current,
                      plan: value === "balanced" ? "balanced" : "demand",
                      targets: merchantMixTargets(book, current.categories, value === "balanced"),
                      orderBudgets: {},
                    }))
                  }
                />
                <MerchChoice
                  id="merchant-mix-order-to"
                  label="Order to"
                  value={draft.orderTo}
                  options={[
                    { value: "target", label: "Target" },
                    { value: "reorder", label: "Reorder point" },
                  ]}
                  onChange={(value) =>
                    update((current) => ({
                      ...current,
                      orderTo: value === "reorder" ? "reorder" : "target",
                      orderBudgets: {},
                    }))
                  }
                />
                {!mobile && budgetControl}
                <div className="merchant-mix-stages">
                  <small>Stages</small>
                  {counts.map(({ name, count }) => (
                    <span key={name}>
                      <Badge
                        variant={
                          name === "On plan"
                            ? "success-light"
                            : name === "Off plan"
                              ? "destructive-light"
                              : name === "Watch"
                                ? "warning-light"
                                : "secondary"
                        }
                      >
                        {name}
                      </Badge>
                      <strong>{count}</strong>
                    </span>
                  ))}
                </div>
                {!mobile && costControls}
              </aside>
              <div className="merchant-mix-table-panel">
                {categoryFilter !== "all" && (
                  <div className="merchant-assortment-filter-chip">
                    {categoryFilter}
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Clear category filter"
                      onClick={() => changeQuery(props, { category: null })}
                    >
                      <X />
                    </Button>
                  </div>
                )}
                {content}
              </div>
            </div>
            <div className="merchant-mix-footer">
              <p>
                <strong>{money(report.availableCents)}</strong> unallocated ·{" "}
                <strong>{money(report.remainingCents)}</strong> after suggested orders ·{" "}
                {money(report.inboundCents)} in transit
              </p>
              <Button variant="outline" size="sm" onClick={exportMix}>
                <Download />
                Export CSV
              </Button>
            </div>
          </GridFrame>
        )}
      />
      {(error || report.error) && (
        <p role="alert" className="merchant-assortment-error">
          {error || report.error}
        </p>
      )}
      {notice && (
        <p role="status" className="merchant-assortment-note">
          {notice}
        </p>
      )}
      {staged.length > 0 && (
        <section className="merchant-mix-staged" aria-label="Staged purchase lines">
          <strong>
            {staged.length} staged lines · {money(stagedValue)}
          </strong>
          <ul>
            {staged.map((line) => (
              <li key={line.skuId}>
                <span>{book.skus.find((sku) => sku.id === line.skuId)?.name ?? line.skuId}</span>
                <span>{integer.format(line.units)} units</span>
              </li>
            ))}
          </ul>
          <p>
            Submission creates purchase orders by supplier. Existing in-transit quantities are
            included before suggesting new orders.
          </p>
        </section>
      )}
      <p className="merchant-assortment-note">
        Initial targets follow recorded four-week demand at inventory cost. The editable working
        budget starts with 10% planning headroom. No stock is created by editing this plan.
      </p>
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent
          className="merchant-assortment-review"
          onCloseAutoFocus={(event) => {
            if (addCategoryOpener.current?.isConnected) {
              event.preventDefault();
              addCategoryOpener.current.focus();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>Add Category</DialogTitle>
            <DialogDescription>
              Add an existing inventory category to the working mix. Set its target and trim other
              targets so the plan still totals 100%.
            </DialogDescription>
          </DialogHeader>
          <MerchChoice
            id="merchant-mix-add-category"
            label="Category"
            value={newCategory}
            onChange={setNewCategory}
            options={merchantCategories
              .filter((name) => !draft.categories.includes(name))
              .map((name) => ({ value: name, label: name }))}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button
              disabled={!newCategory || draft.categories.includes(newCategory)}
              onClick={() => {
                update((current) => ({
                  ...current,
                  categories: [...current.categories, newCategory],
                  targets: { ...current.targets, [newCategory]: 0 },
                  tolerances: { ...current.tolerances, [newCategory]: 200 },
                  minimums: { ...current.minimums, [newCategory]: 100000 },
                }));
                setSelectedCategory(newCategory);
                setAdding(false);
              }}
            >
              Add Category
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

// ProductKpis/StockMix's real ReUI DataGrid, Frame, NumberField, native Select,
// ToggleGroup and Chart composition is retained; every value comes from this
// Merchant workspace's original inventory records and explicit working plan.
export function MerchantAssortment(props: Props) {
  return props.path.endsWith("/mix") ? <MerchantMix {...props} /> : <MerchantLines {...props} />;
}
