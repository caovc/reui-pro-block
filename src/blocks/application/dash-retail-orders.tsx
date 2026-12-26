import { useMemo, useState, type ReactNode } from "react";
import { format } from "date-fns";
import { Badge } from "@/components/reui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { DashboardDialog } from "./dash-shared";
import { ledgerField, type LedgerColumn } from "./dash-ledger-fields";
import { LedgerGrid } from "./dash-ledger-grid";
import { retailMoney, type RetailOrder } from "./dash-retail-model";

const statusTone = {
  Paid: ["success-light", "bg-emerald-500", "**:data-[slot=progress-indicator]:bg-emerald-500"],
  Pending: ["warning-light", "bg-amber-500", "**:data-[slot=progress-indicator]:bg-amber-500"],
  Review: ["focus-light", "bg-violet-500", "**:data-[slot=progress-indicator]:bg-violet-500"],
  Refunded: ["destructive-light", "bg-rose-500", "**:data-[slot=progress-indicator]:bg-rose-500"],
} as const;
type OrderDetail = { record: RetailOrder; trigger: HTMLElement };
const field = ledgerField<RetailOrder>;

function Fulfillment({ order }: { order: RetailOrder }) {
  return (
    <div className="grid min-w-36 gap-1">
      <div className="font-medium">{order.fulfillment}</div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Progress
          value={order.progress}
          className={"h-1.5 " + statusTone[order.status][2]}
          aria-label={order.id + " fulfillment"}
        />
        {order.progress}%
      </div>
    </div>
  );
}
function retailColumns(show: (value: OrderDetail) => void): LedgerColumn<RetailOrder>[] {
  return [
    field("id", "Order", 134, (row) => (
      <button
        type="button"
        className="cursor-pointer text-start font-medium hover:underline"
        aria-label={"View order " + row.id}
        onClick={(e) => show({ record: row, trigger: e.currentTarget })}
      >
        {row.id}
        <span className="block text-xs font-normal text-muted-foreground">
          {format(row.date, "MMM dd, yyyy")}
        </span>
      </button>
    )),
    field("customer", "Customer", 226, (row) => (
      <div className="flex min-w-40 items-center gap-2">
        <span className="relative">
          <Avatar>
            <AvatarFallback>
              {row.customer
                .split(" ")
                .map((word) => word[0])
                .join("")}
            </AvatarFallback>
          </Avatar>
          <span
            className={
              "absolute right-0 bottom-0 size-2 rounded-full ring-2 ring-card " +
              statusTone[row.status][1]
            }
          />
        </span>
        <div>
          <div className="font-medium">{row.customer}</div>
          <div className="text-xs text-muted-foreground">{row.channel}</div>
        </div>
      </div>
    )),
    field("product", "Product", 184, (row) => (
      <div>
        <div className="font-medium">{row.product}</div>
        <div className="font-mono text-xs text-muted-foreground">{row.sku}</div>
      </div>
    )),
    field("progress", "Fulfillment", 184, (row) => <Fulfillment order={row} />),
    field("amount", "Amount", 110, (row) => (
      <div>
        <div className="font-medium">{retailMoney(row.amount)}</div>
        <div className="text-xs text-muted-foreground">Qty {row.qty}</div>
      </div>
    )),
    field("status", "Status", 118, (row) => (
      <Badge variant={statusTone[row.status][0]}>
        <span className={"size-1.5 rounded-full " + statusTone[row.status][1]} />
        {row.status}
      </Badge>
    )),
    {
      id: "view",
      header: () => null,
      size: 92,
      enableSorting: false,
      cell: ({ row }) => (
        <Button
          variant="outline"
          size="sm"
          aria-label={"View " + row.original.id}
          onClick={(e) => show({ record: row.original, trigger: e.currentTarget })}
        >
          View
        </Button>
      ),
    },
  ];
}

function RetailDetail({ detail, onClose }: { detail: OrderDetail; onClose: () => void }) {
  const { record: order, trigger } = detail;
  return (
    <DashboardDialog
      title={"Order " + order.id}
      description={format(order.date, "PPP") + " · " + order.channel}
      returnTo={trigger}
      onClose={onClose}
    >
      <dl className="grid grid-cols-[auto_1fr] items-center gap-2 text-sm [&>dd]:text-end [&>dd]:font-medium [&>dt]:text-muted-foreground">
        <dt>Customer</dt>
        <dd>{order.customer}</dd>
        <dt>Product</dt>
        <dd>{order.product}</dd>
        <dt>Quantity</dt>
        <dd>{order.qty}</dd>
        <dt>Payment</dt>
        <dd>{order.status}</dd>
        <dt>Order total</dt>
        <dd>{retailMoney(order.amount)}</dd>
      </dl>
      <Fulfillment order={order} />
      <Button variant="outline" onClick={onClose}>
        Done
      </Button>
    </DashboardDialog>
  );
}

export function RetailQueue(props: {
  data: RetailOrder[];
  search: string;
  onSearch: (value: string) => void;
  description: string;
  toolbar: ReactNode;
}) {
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const columns = useMemo(() => retailColumns(setDetail), []);
  return (
    <>
      <LedgerGrid
        title="Order Queue"
        orders
        initialSort="amount"
        columns={columns}
        searchLabel="Search orders"
        {...props}
      />
      {detail && <RetailDetail detail={detail} onClose={() => setDetail(null)} />}
    </>
  );
}
