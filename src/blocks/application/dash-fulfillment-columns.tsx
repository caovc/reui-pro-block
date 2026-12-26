import type { ColumnDef } from "@tanstack/react-table";
import { Package } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/reui/badge";
import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid";
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header";
import {
  DataGridTableRowSelect,
  DataGridTableRowSelectAll,
} from "@/components/reui/data-grid/data-grid-table";
import { Progress } from "@/components/ui/template-progress";
import { cn } from "@/lib/utils";
import { HistoryAvatar } from "./history-shared";
import { OrderMenu, OrderValue, OrderInfo, type OrderView } from "./dash-fulfillment-actions";
import type { Fulfillment } from "./dash-fulfillment-model";

const dots = {
  "On Time": "bg-success",
  "At Risk": "bg-warning",
  Delayed: "bg-focus",
  Blocked: "bg-destructive",
};
const tracks = {
  "On Time": "**:data-[slot=progress-indicator]:bg-success",
  "At Risk": "**:data-[slot=progress-indicator]:bg-warning",
  Delayed: "**:data-[slot=progress-indicator]:bg-focus",
  Blocked: "**:data-[slot=progress-indicator]:bg-destructive",
};

type OrderColumn = ColumnDef<DataGridFeatures, Fulfillment>;

function field(
  id: keyof Fulfillment,
  title: string,
  width: number,
  cell: (item: Fulfillment) => ReactNode,
): OrderColumn {
  return {
    id,
    accessorFn: (record) => record[id],
    size: width,
    minSize: Math.max(95, width - 25),
    enableHiding: id !== "name",
    enableGlobalFilter: id === "name",
    header: ({ column }) => <DataGridColumnHeader column={column} title={title} visibility />,
    meta: { headerTitle: title },
    cell: ({ row }) => cell(row.original),
  };
}

export function orderColumns(open: (next: OrderView) => void): OrderColumn[] {
  return [
    {
      id: "_select",
      size: 36,
      minSize: 36,
      maxSize: 36,
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
      header: () => <DataGridTableRowSelectAll />,
      cell: ({ row }) => <DataGridTableRowSelect row={row} />,
    },
    field("name", "Order", 142, (item) => (
      <button
        type="button"
        aria-label={"View order " + item.name}
        className="block w-full rounded-sm text-start hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        onClick={(event) => open({ action: "View", anchor: event.currentTarget, rows: [item] })}
      >
        <OrderInfo title={item.name} detail={item.hub + " · " + item.owner} />
      </button>
    )),
    field("customer", "Customer", 200, (item) => (
      <button
        type="button"
        aria-label={"View customer " + item.customer}
        className="flex w-full items-center gap-2 rounded-sm text-start hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        onClick={(event) => open({ action: "Customer", anchor: event.currentTarget, rows: [item] })}
      >
        <span className="relative">
          <HistoryAvatar name={item.customer} className="size-8" />
          <span
            className={cn(
              "absolute end-0 bottom-0 size-2 rounded-full ring-2 ring-background",
              dots[item.state],
            )}
          />
        </span>
        <OrderInfo title={item.customer} detail={item.email} />
      </button>
    )),
    field("lane", "Lane", 168, (item) => (
      <OrderInfo title={<span title={item.lane}>{item.lane}</span>} detail={item.hub} />
    )),
    field("stage", "Stage", 160, (item) => (
      <div className="space-y-1">
        <div className="flex items-center gap-1.5 font-medium">
          <Package className="size-3.5 text-muted-foreground" />
          {item.stage}
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Progress
            value={item.progress}
            aria-label={item.name + " progress"}
            className={cn("min-w-0 flex-1", tracks[item.state])}
          />
          {item.progress}%
        </div>
      </div>
    )),
    field("automation", "Automation", 128, (item) => (
      <Badge
        variant={
          item.automation === "Autopilot"
            ? "success-light"
            : item.automation === "Copilot"
              ? "focus-light"
              : "warning-light"
        }
      >
        {item.automation}
      </Badge>
    )),
    field("value", "Value", 140, (item) => <OrderValue item={item} />),
    {
      ...field("state", "State", 146, (item) => (
        <OrderInfo
          title={
            <Badge variant="outline">
              <span className={cn("size-1.5 rounded-full", dots[item.state])} />
              {item.state}
            </Badge>
          }
          detail={item.notice ? "Notice drafted" : item.due}
        />
      )),
      filterFn: (row, _id, filters) =>
        !Array.isArray(filters) || filters.length === 0 || filters.includes(row.original.state),
    },
    {
      id: "_actions",
      size: 58,
      minSize: 48,
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
      cell: ({ row }) => <OrderMenu order={row.original} onView={open} />,
    },
  ];
}
