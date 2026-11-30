import { useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  Check,
  CircleDollarSign,
  Columns3,
  Ellipsis,
  Filter,
  Package,
  Plus,
  Send,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { Bar, BarChart } from "recharts";
import {
  DomainRecordGrid,
  type DomainField,
  type ExpandedState,
} from "@/blocks/data/grid-advanced-model-grid";
import {
  FinanceConfirmation,
  FinanceSchedule,
  FinanceSearch,
  FinanceSelect,
} from "@/blocks/data/grid-advanced-finance-controls";
import { Badge } from "@/components/reui/badge";
import { DataGridColumnVisibility } from "@/components/reui/data-grid/data-grid-column-visibility";
import {
  DataGridTableRowExpand,
  DataGridTableRowSelect,
} from "@/components/reui/data-grid/data-grid-table";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ChartContainer } from "@/components/ui/chart";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { ToggleGroup, ToggleGroupItem } from "@/templates/workflow/free/flowly-toggle-group";
import { useIsMobile } from "@/hooks/use-mobile";
import { merchantAsOf, type MerchantInventoryBook } from "./merchant-inventory-model";
import {
  MerchantCashOrder,
  MerchantCoverOrder,
  MerchantOrderDetails,
  type MerchantOrderControls,
} from "./merchant-buying-forms";
import {
  merchantOrderGroup,
  merchantOrderDate,
  merchantOrderMoney,
  merchantOrderLabels,
  merchantOrderOutstanding,
  merchantOrderReceived,
  merchantOrdersCsv,
  readMerchantBuyingBudget,
  readMerchantBuyingSummary,
  transitionMerchantOrder,
  type MerchantBuyingBundle,
  type MerchantOrder,
} from "./merchant-buying-model";
import "@/blocks/data/grid-advanced-finance.css";
import "./merchant-buying.css";

export { MerchantNewOrder } from "./merchant-buying-forms";

type BuyingRow = {
  id: string;
  label: string;
  orders: MerchantOrder[];
  order?: MerchantOrder;
  children?: BuyingRow[];
};
type Group = "step" | "supplier" | "none";
type View = "all" | "over" | "under" | "late";
type BuyingProps = MerchantOrderControls & {
  path: string;
  onChange: Dispatch<SetStateAction<MerchantInventoryBook>>;
};
const statuses = [
  { value: "all", label: "All statuses" },
  ...Object.entries(merchantOrderLabels).map(([value, label]) => ({ value, label })),
];
const total = (orders: MerchantOrder[], read: (order: MerchantOrder) => number) =>
  orders.reduce((value, order) => value + read(order), 0);
const forecast = (order: MerchantOrder) =>
  order.status === "cancelled" ? merchantOrderReceived(order) : order.amountCents;
const clamp = (value: number) => Math.max(0, Math.min(100, value));

function BuyingTile({
  title,
  amount,
  detail,
  percent,
  caption,
  tone,
  kind,
  values,
}: {
  title: string;
  amount: string;
  detail: string;
  percent: number;
  caption: string;
  tone: string;
  kind: "budget" | "receipt" | "forecast" | "risk";
  values: number[];
}) {
  const Icon =
    kind === "budget"
      ? Package
      : kind === "receipt"
        ? CircleDollarSign
        : kind === "forecast"
          ? Truck
          : AlertTriangle;
  return (
    <article className="merchant-buying-tile" data-tone={tone}>
      <div className="merchant-buying-tile-top">
        <IconTile size="sm" variant="soft">
          <Icon />
        </IconTile>
        <div>
          <h3>{title}</h3>
          <strong>{amount}</strong>
          <small>{detail}</small>
        </div>
        <ChartContainer
          config={{ value: { color: "var(--merchant-buying-tone)" } }}
          className="merchant-buying-spark"
          initialDimension={{ width: 60, height: 34 }}
          aria-label={`${title} by order`}
        >
          <BarChart
            data={values.map((value) => ({ value }))}
            accessibilityLayer={false}
            barCategoryGap={2}
          >
            <Bar
              dataKey="value"
              fill="var(--merchant-buying-tone)"
              radius={2}
              isAnimationActive={false}
            />
          </BarChart>
        </ChartContainer>
      </div>
      <Progress value={clamp(percent)} aria-label={caption} />
      <p>
        <b>{Math.round(percent)}%</b> {caption}
      </p>
    </article>
  );
}

function buildRows(
  orders: MerchantOrder[],
  book: MerchantInventoryBook,
  group: Group,
): BuyingRow[] {
  const leaf = (order: MerchantOrder): BuyingRow => ({
    id: order.id,
    label: order.description,
    orders: [order],
    order,
  });
  if (group === "none") return orders.map(leaf);
  const groups = new Map<string, MerchantOrder[]>();
  for (const order of orders) {
    const label =
      group === "step"
        ? merchantOrderGroup(order)
        : (book.suppliers.find((supplier) => supplier.id === order.supplierId)?.name ??
          "Other supplier");
    groups.set(label, [...(groups.get(label) ?? []), order]);
  }
  return [...groups].map(([label, items]) => ({
    id: `group-${group}-${label}`,
    label,
    orders: items,
    children: items.map(leaf),
  }));
}

function OrderSummaryTile({
  title,
  amount,
  count,
  caption,
  tone,
}: {
  title: string;
  amount: number;
  count: number;
  caption: string;
  tone: string;
}) {
  return (
    <article className="merchant-order-summary" data-tone={tone}>
      <div>
        <h3>
          <i />
          {title}
        </h3>
        <Badge variant="outline">{count} orders</Badge>
      </div>
      <strong>{merchantOrderMoney(amount)}</strong>
      <p>{caption}</p>
    </article>
  );
}

export function MerchantBuying({ path, book, orders, onOrdersChange, onCommit }: BuyingProps) {
  const plan = path === "/buying/otb";
  const isMobile = useIsMobile();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [supplier, setSupplier] = useState("all");
  const [group, setGroup] = useState<Group>("step");
  const [view, setView] = useState<View>("all");
  const [period, setPeriod] = useState("month");
  const [hidden, setHidden] = useState<string[]>([]);
  const [selection, setSelection] = useState<string[]>([]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 20 });
  const [expanded, setExpanded] = useState<ExpandedState>(true);
  const [composer, setComposer] = useState(false);
  const [editing, setEditing] = useState<MerchantOrder>();
  const [details, setDetails] = useState<{ id: string; view: "details" | "receive" }>();
  const [cancel, setCancel] = useState<MerchantOrder>();
  const [cover, setCover] = useState<MerchantOrder>();
  const orderMenuOrigin = useRef<HTMLButtonElement | null>(null);
  const [submit, setSubmit] = useState(false);
  const [problem, setProblem] = useState("");
  const controls = { book, orders, onOrdersChange, onCommit };
  const summary = readMerchantBuyingSummary(orders);
  const budget = readMerchantBuyingBudget(book, orders);
  const active = orders.filter((order) => order.status !== "cancelled");
  const risk = active.filter((order) => forecast(order) > order.budgetCents);
  const riskCents = total(risk, (order) => forecast(order) - order.budgetCents);
  const filtered = useMemo(
    () =>
      orders.filter((order) => {
        const supplierName =
          book.suppliers.find((item) => item.id === order.supplierId)?.name ?? "";
        const buyerName = book.buyers.find((item) => item.id === order.buyerId)?.name ?? "";
        const matchesSearch = `${order.number} ${order.description} ${supplierName} ${buyerName}`
          .toLowerCase()
          .includes(search.trim().toLowerCase());
        const matchesView =
          view === "all" ||
          (view === "over"
            ? forecast(order) > order.budgetCents
            : view === "under"
              ? forecast(order) < order.budgetCents
              : !["cancelled", "received"].includes(order.status) &&
                Date.parse(order.expectedAt) < Date.parse(merchantAsOf));
        return (
          matchesSearch &&
          (status === "all" || order.status === status) &&
          (supplier === "all" || order.supplierId === supplier) &&
          (!plan || matchesView)
        );
      }),
    [orders, book, search, status, supplier, plan, view],
  );
  const rows = buildRows(filtered, book, group);
  const detailOrder = orders.find((order) => order.id === details?.id);
  const days = period === "month" ? 60 : 180;
  const timelineStart = Date.parse(merchantAsOf) - 15 * 86400000;
  const position = (date: string) => ((Date.parse(date) - timelineStart) / (days * 86400000)) * 100;
  const due = (row: BuyingRow) =>
    row.orders.reduce(
      (date, order) => (order.expectedAt < date ? order.expectedAt : date),
      row.orders[0]?.expectedAt ?? merchantAsOf,
    );

  function change(order: MerchantOrder, action: "send" | "confirm" | "cancel") {
    try {
      transitionMerchantOrder({ book, orders }, order.id, action, merchantAsOf);
      onCommit((current) => transitionMerchantOrder(current, order.id, action, merchantAsOf));
      setProblem("");
      toast.success(
        action === "cancel"
          ? "Remaining order cancelled"
          : action === "send"
            ? "Order sent in this local workspace"
            : "Delivery confirmed",
      );
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "Could not update the order.");
    }
  }
  function submitPlan() {
    try {
      const sendDrafts = (current: MerchantBuyingBundle) =>
        current.orders
          .filter((order) => order.status === "draft")
          .reduce(
            (bundle, order) => transitionMerchantOrder(bundle, order.id, "send", merchantAsOf),
            current,
          );
      sendDrafts({ book, orders });
      onCommit(sendDrafts);
      setSubmit(false);
      toast.success("Draft plan submitted and expected stock updated");
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "Could not submit the plan.");
    }
  }
  function exportOrders() {
    const url = URL.createObjectURL(
      new Blob([merchantOrdersCsv(book, filtered)], { type: "text/csv;charset=utf-8" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "bricklane-purchase-orders.csv";
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success(`${filtered.length} orders exported`);
  }
  function actions(order: MerchantOrder) {
    const closed = ["received", "cancelled"].includes(order.status);
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={`Actions for ${order.number}`}
            onClick={(event) => {
              orderMenuOrigin.current = event.currentTarget;
            }}
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            {plan && order.status !== "cancelled" && forecast(order) > order.budgetCents && (
              <DropdownMenuItem onSelect={() => setCover(order)}>Cover Overrun</DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={() => setDetails({ id: order.id, view: "details" })}>
              Order details
            </DropdownMenuItem>
            {!closed && (
              <DropdownMenuItem
                onSelect={() => {
                  setEditing(order);
                  setComposer(true);
                }}
              >
                Edit order
              </DropdownMenuItem>
            )}
            {order.status === "draft" && (
              <DropdownMenuItem onSelect={() => change(order, "send")}>Send Order</DropdownMenuItem>
            )}
            {order.status === "ordered" && (
              <DropdownMenuItem onSelect={() => change(order, "confirm")}>
                Confirm delivery
              </DropdownMenuItem>
            )}
            {!closed && order.status !== "draft" && order.lines.length > 0 && (
              <DropdownMenuItem onSelect={() => setDetails({ id: order.id, view: "receive" })}>
                Receive items
              </DropdownMenuItem>
            )}
            {!closed && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => setCancel(order)}>
                  Cancel remaining order
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }
  const primary: DomainField<BuyingRow> = {
    id: "line",
    title: plan ? "Line" : "Supplier",
    size: plan ? (isMobile ? 160 : 240) : 215,
    hideable: false,
    value: (row) => row.label,
    render: (record, _, row) =>
      record.order ? (
        <div className="merchant-buying-line">
          <Avatar>
            <AvatarFallback>
              <Package />
            </AvatarFallback>
          </Avatar>
          <div>
            <Button
              variant="link"
              onClick={() => setDetails({ id: record.order!.id, view: "details" })}
            >
              {plan
                ? record.order.description
                : book.suppliers.find((item) => item.id === record.order!.supplierId)?.name}
            </Button>
            <small>
              {plan ? record.order.number : `${record.order.number} · ${record.order.description}`}
            </small>
          </div>
        </div>
      ) : (
        <div className="merchant-buying-group">
          <DataGridTableRowExpand row={row} />
          <strong>{record.label}</strong>
          <span>{record.orders.length}</span>
        </div>
      ),
  };
  const timeline: DomainField<BuyingRow> = {
    id: "timeline",
    title: "Timeline",
    size: plan ? 155 : 138,
    value: due,
    header: () => (
      <div className="merchant-buying-months">
        {Array.from({ length: 4 }, (_, index) => (
          <span key={index}>
            {new Intl.DateTimeFormat("en-US", {
              month: "short",
              ...(period === "month" ? { day: "numeric" } : {}),
              timeZone: "UTC",
            }).format(new Date(timelineStart + ((index * days) / 3) * 86400000))}
          </span>
        ))}
      </div>
    ),
    render: (row) => {
      const start = Math.min(...row.orders.map((order) => position(order.createdAt)));
      const end = Math.max(...row.orders.map((order) => position(order.expectedAt)));
      const late = row.orders.some(
        (order) =>
          !["received", "cancelled"].includes(order.status) &&
          Date.parse(order.expectedAt) < Date.parse(merchantAsOf),
      );
      return (
        <FinanceSchedule
          label={`${row.label}, expected ${merchantOrderDate(due(row))}`}
          start={start}
          end={end}
          elapsed={Math.min(position(merchantAsOf), end)}
          marker={position(merchantAsOf)}
          tone={late ? "destructive" : row.order?.status === "draft" ? "muted" : "success"}
          divisions={plan ? 8 : 12}
          late={late}
          compact
        />
      );
    },
  };
  const fields: DomainField<BuyingRow>[] = [
    {
      id: "select",
      title: "Select",
      size: 40,
      value: (row) => row.id,
      hideable: false,
      render: (_, __, row) => (row.getCanSelect() ? <DataGridTableRowSelect row={row} /> : null),
    },
    primary,
  ];
  if (plan)
    fields.push(
      {
        id: "basis",
        title: "Basis",
        size: 170,
        value: (row) =>
          row.order?.lines.length
            ? `${total(row.orders, (order) => totalUnits(order))} units`
            : "Fixed",
        render: (row) =>
          row.order ? (
            <span className="text-muted-foreground">
              {row.order.lines.length === 1
                ? `${row.order.lines[0].units} u × ${merchantOrderMoney(row.order.lines[0].unitCostCents)}`
                : row.order.lines.length
                  ? `${totalUnits(row.order)} units · ${row.order.lines.length} SKUs`
                  : `${merchantOrderMoney(row.order.amountCents)} fixed`}
            </span>
          ) : null,
      },
      timeline,
      {
        id: "budget",
        title: "Budget",
        size: 115,
        value: (row) => total(row.orders, (order) => order.budgetCents),
        render: (row) => merchantOrderMoney(total(row.orders, (order) => order.budgetCents)),
      },
      {
        id: "actual",
        title: "Actual",
        size: 115,
        value: (row) => total(row.orders, merchantOrderReceived),
        render: (row) => merchantOrderMoney(total(row.orders, merchantOrderReceived)),
      },
      {
        id: "spent",
        title: "Spent",
        size: 90,
        value: (row) =>
          total(row.orders, merchantOrderReceived) /
          (total(row.orders, (order) => order.budgetCents) || 1),
        render: (row) => (
          <Badge variant="outline">
            {Math.round(
              (total(row.orders, merchantOrderReceived) /
                (total(row.orders, (order) => order.budgetCents) || 1)) *
                100,
            )}
            %
          </Badge>
        ),
      },
      {
        id: "forecast",
        title: "Forecast",
        size: 125,
        value: (row) => total(row.orders, forecast),
        render: (row) =>
          row.order && !["received", "cancelled"].includes(row.order.status) ? (
            <Button
              variant="link"
              onClick={() => {
                setEditing(row.order);
                setComposer(true);
              }}
              aria-label={`Edit forecast for ${row.order.number}`}
            >
              {merchantOrderMoney(forecast(row.order))}
            </Button>
          ) : (
            merchantOrderMoney(total(row.orders, forecast))
          ),
      },
      {
        id: "variance",
        title: "Over/Under",
        size: 125,
        value: (row) => total(row.orders, (order) => order.budgetCents - forecast(order)),
        className: (row) =>
          total(row.orders, (order) => order.budgetCents - forecast(order)) < 0
            ? "merchant-buying-over"
            : "merchant-buying-under",
        render: (row) => {
          const value = total(row.orders, (order) => order.budgetCents - forecast(order));
          return `${value > 0 ? "+" : ""}${merchantOrderMoney(value)}`;
        },
      },
    );
  else
    fields.push(
      {
        id: "balance",
        title: "Balance",
        size: 100,
        value: (row) => total(row.orders, merchantOrderOutstanding),
        render: (row) => merchantOrderMoney(total(row.orders, merchantOrderOutstanding)),
      },
      {
        id: "status",
        title: "Status",
        size: 155,
        value: (row) => (row.order ? merchantOrderLabels[row.order.status] : ""),
        render: (row) =>
          row.order ? (
            <Badge
              variant={
                row.order.status === "received"
                  ? "success-light"
                  : row.order.status === "cancelled"
                    ? "outline"
                    : row.order.status === "draft"
                      ? "secondary"
                      : "info-light"
              }
            >
              {merchantOrderLabels[row.order.status]}
            </Badge>
          ) : null,
      },
      timeline,
      {
        id: "expected",
        title: "Expected",
        size: 105,
        value: due,
        render: (row) => merchantOrderDate(due(row)),
      },
      {
        id: "next",
        title: "Next Step",
        size: 170,
        value: (row) => row.order?.status ?? "",
        render: (row) =>
          row.order ? (
            ["received", "cancelled"].includes(row.order.status) ? (
              <span className="text-muted-foreground">
                <Check className="inline size-3" /> Complete
              </span>
            ) : row.order.status === "draft" ? (
              <Button variant="outline" size="xs" onClick={() => change(row.order!, "send")}>
                <Send />
                Send order
              </Button>
            ) : (
              <Button
                variant="outline"
                size="xs"
                onClick={() =>
                  row.order!.lines.length
                    ? setDetails({ id: row.order!.id, view: "receive" })
                    : (setEditing(row.order), setComposer(true))
                }
              >
                {row.order.lines.length ? "Receive items" : "Link SKUs"}
              </Button>
            )
          ) : null,
      },
      {
        id: "buyer",
        title: "Buyer",
        size: 140,
        value: (row) => book.buyers.find((buyer) => buyer.id === row.order?.buyerId)?.name ?? "",
        render: (row) => {
          const buyer = book.buyers.find((item) => item.id === row.order?.buyerId);
          return buyer ? (
            <div className="merchant-buying-buyer">
              <Avatar>
                <AvatarFallback>
                  {buyer.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
              <span>{buyer.name}</span>
            </div>
          ) : null;
        },
      },
    );
  fields.push({
    id: "actions",
    title: "Actions",
    size: 45,
    hideable: false,
    value: () => "",
    render: (row) => (row.order ? actions(row.order) : null),
  });

  return (
    <section
      className="merchant-buying finance-grid"
      aria-label={plan ? "Open-to-Buy" : "Purchase orders"}
    >
      <Frame spacing="sm" className="merchant-buying-frame">
        <FrameHeader>
          <div>
            <FrameTitle>{plan ? "Open-to-Buy" : "Orders"}</FrameTitle>
            <FrameDescription>
              {plan
                ? `Chain buying plan · ${orders.length} lines · Fall to spring`
                : `As of ${merchantOrderDate(merchantAsOf)} · ${book.suppliers.length} suppliers · ${orders.length} orders`}
            </FrameDescription>
          </div>
          <div className="merchant-buying-title-actions">
            {plan && (
              <Button
                size="sm"
                variant="outline"
                disabled={!orders.some((order) => order.status === "draft")}
                onClick={() => setSubmit(true)}
              >
                <Send />
                Submit Plan
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => {
                setEditing(undefined);
                setComposer(true);
              }}
            >
              <Plus />
              {plan ? "Add Line" : "New PO"}
            </Button>
          </div>
        </FrameHeader>
        {problem && (
          <Alert variant="destructive">
            <AlertDescription>{problem}</AlertDescription>
          </Alert>
        )}
        <div className={`merchant-buying-tiles ${plan ? "merchant-buying-tiles-four" : ""}`}>
          {plan ? (
            <>
              <BuyingTile
                title="Total Budget"
                amount={merchantOrderMoney(budget.budgetCents)}
                detail={`${merchantOrderMoney(budget.reserveCents)} reserve`}
                percent={(budget.receivedCents / (budget.budgetCents || 1)) * 100}
                caption="of budget spent"
                tone="violet"
                kind="budget"
                values={orders.map((order) => order.budgetCents)}
              />
              <BuyingTile
                title="Receipts"
                amount={merchantOrderMoney(budget.receivedCents)}
                detail="Recorded in the shared SKU ledger"
                percent={(budget.receivedCents / (budget.forecastCents || 1)) * 100}
                caption="of the forecast received"
                tone="green"
                kind="receipt"
                values={book.receipts
                  .filter((item) => item.status === "received")
                  .slice(-10)
                  .map((item) => item.units * item.unitCostCents)}
              />
              <BuyingTile
                title="Forecast"
                amount={merchantOrderMoney(budget.forecastCents)}
                detail={`${merchantOrderMoney(budget.draftCents)} in draft plans`}
                percent={(budget.forecastCents / (budget.budgetCents || 1)) * 100}
                caption="of buying capacity"
                tone="blue"
                kind="forecast"
                values={orders.map(forecast)}
              />
              <BuyingTile
                title="At Risk"
                amount={merchantOrderMoney(riskCents)}
                detail={`${risk.length} of ${active.length} order lines over`}
                percent={(riskCents / (budget.budgetCents || 1)) * 100}
                caption="of buying capacity at risk"
                tone="red"
                kind="risk"
                values={orders.map((order) => Math.max(0, forecast(order) - order.budgetCents))}
              />
            </>
          ) : (
            <>
              <OrderSummaryTile
                title="Needs You"
                amount={summary.needsCents}
                count={summary.needs.length}
                caption="Action required on your end"
                tone="amber"
              />
              <OrderSummaryTile
                title="Waiting"
                amount={summary.waitingCents}
                count={summary.waiting.length}
                caption="Awaiting the supplier"
                tone="violet"
              />
              <OrderSummaryTile
                title="Next 30 Days"
                amount={summary.soonCents}
                count={summary.soon.length}
                caption="From expected stock deliveries"
                tone="green"
              />
            </>
          )}
        </div>
        <DomainRecordGrid
          data={rows}
          fields={fields}
          getRowId={(row) => row.id}
          getSubRows={(row) => row.children}
          canSelect={(row) => Boolean(row.order)}
          expanded={expanded}
          onExpandedChange={setExpanded}
          hidden={hidden}
          onHiddenChange={setHidden}
          selection={selection}
          onSelectionChange={setSelection}
          pagination={pagination}
          onPaginationChange={setPagination}
          scrollArea="horizontal"
          paginationControls={{ noun: group === "none" ? "orders" : "groups", sizes: [20, 40, 80] }}
          layout={{ cellBorder: true }}
          renderFrame={(content, table) => (
            <FramePanel className="merchant-buying-grid" fit>
              <div className="merchant-buying-toolbar">
                {plan ? (
                  <ToggleGroup
                    className="merchant-buying-plan-tabs"
                    value={[view]}
                    onValueChange={(value) => value[0] && setView(value[0] as View)}
                    variant="outline"
                    aria-label="Plan view"
                  >
                    {[
                      { value: "all", label: "All" },
                      { value: "over", label: "Over Budget" },
                      { value: "under", label: "Under Budget" },
                      { value: "late", label: "Late" },
                    ].map((item) => (
                      <ToggleGroupItem key={item.value} value={item.value}>
                        {item.label}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                ) : (
                  <FinanceSelect
                    label="Order status"
                    value={status}
                    options={statuses}
                    onChange={setStatus}
                  />
                )}
                {plan && (
                  <div className="merchant-buying-plan-select">
                    <FinanceSelect
                      label="Plan view"
                      value={view}
                      options={[
                        { value: "all", label: "All" },
                        { value: "over", label: "Over Budget" },
                        { value: "under", label: "Under Budget" },
                        { value: "late", label: "Late" },
                      ]}
                      onChange={setView}
                    />
                  </div>
                )}
                <FinanceSelect
                  label="Group orders"
                  value={group}
                  options={[
                    { value: "step", label: "Next Step" },
                    { value: "supplier", label: "Supplier" },
                    { value: "none", label: "No grouping" },
                  ]}
                  onChange={setGroup}
                />
                <div className="merchant-buying-search">
                  <FinanceSearch
                    label="Search orders"
                    placeholder="Order, supplier or buyer…"
                    value={search}
                    onChange={setSearch}
                  />
                </div>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button size="sm" variant="outline">
                      <Filter />
                      Filter
                      {(supplier !== "all" || status !== "all") && (
                        <Badge variant="secondary">
                          {Number(supplier !== "all") + Number(status !== "all")}
                        </Badge>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="merchant-buying-filters" align="end">
                    <FinanceSelect
                      label="Supplier filter"
                      field
                      value={supplier}
                      options={[
                        { value: "all", label: "All suppliers" },
                        ...book.suppliers.map((item) => ({ value: item.id, label: item.name })),
                      ]}
                      onChange={setSupplier}
                    />
                    <FinanceSelect
                      label="Status filter"
                      field
                      value={status}
                      options={statuses}
                      onChange={setStatus}
                    />
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSupplier("all");
                        setStatus("all");
                      }}
                    >
                      Clear filters
                    </Button>
                  </PopoverContent>
                </Popover>
                <ToggleGroup
                  value={[period]}
                  onValueChange={(value) => value[0] && setPeriod(value[0])}
                  variant="outline"
                  aria-label="Timeline range"
                >
                  <ToggleGroupItem value="month">Month</ToggleGroupItem>
                  <ToggleGroupItem value="quarter">Quarter</ToggleGroupItem>
                </ToggleGroup>
                <DataGridColumnVisibility
                  table={table}
                  trigger={
                    <Button size="sm" variant="outline">
                      <Columns3 />
                      Columns
                    </Button>
                  }
                />
                <Button
                  size="icon-sm"
                  variant="outline"
                  aria-label="Export orders"
                  onClick={exportOrders}
                >
                  <ArrowDownToLine />
                </Button>
                {selection.length > 0 && (
                  <Badge variant="secondary">{selection.length} selected</Badge>
                )}
              </div>
              {content}
              <div className="merchant-buying-total">
                <span>{filtered.length} orders</span>
                <strong>
                  {plan
                    ? `Forecast ${merchantOrderMoney(total(filtered, forecast))} · Remaining capacity ${merchantOrderMoney(budget.remainingCents)}`
                    : `Outstanding ${merchantOrderMoney(total(filtered, merchantOrderOutstanding))}`}
                </strong>
              </div>
            </FramePanel>
          )}
        />
      </Frame>
      <MerchantCashOrder
        {...controls}
        open={composer}
        onOpenChange={(open) => {
          setComposer(open);
          if (!open) setEditing(undefined);
        }}
        order={editing}
      />
      {detailOrder && details && (
        <MerchantOrderDetails
          key={`${details.id}-${details.view}`}
          {...controls}
          order={detailOrder}
          initialView={details.view}
          onClose={() => setDetails(undefined)}
          onEdit={() => {
            setEditing(detailOrder);
            setDetails(undefined);
            setComposer(true);
          }}
        />
      )}
      {cover && (
        <MerchantCoverOrder
          {...controls}
          order={cover}
          onClose={() => setCover(undefined)}
          returnFocus={orderMenuOrigin}
        />
      )}
      {cancel && (
        <FinanceConfirmation
          title={`Cancel ${cancel.number}?`}
          description="This clears only the outstanding quantity. Stock already received and its receipt history are kept."
          action="Cancel remaining order"
          danger
          onCancel={() => setCancel(undefined)}
          onConfirm={() => {
            change(cancel, "cancel");
            setCancel(undefined);
          }}
        />
      )}
      {submit && (
        <FinanceConfirmation
          title="Submit this buying plan?"
          description={`${orders.filter((order) => order.status === "draft").length} draft orders will become sent orders and their SKU quantities will appear as expected stock in this local workspace.`}
          action="Submit Plan"
          onCancel={() => setSubmit(false)}
          onConfirm={submitPlan}
        />
      )}
    </section>
  );
}

function totalUnits(order: MerchantOrder) {
  return order.lines.reduce((units, line) => units + line.units, 0);
}
