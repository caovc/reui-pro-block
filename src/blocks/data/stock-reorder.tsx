import { Box, Clock, TriangleAlert, Truck } from "lucide-react";
import type { BlockProps } from "@/data/types";
import { Badge } from "@/components/reui/badge";
import type { DomainColumn } from "./grid-advanced-model-grid";
import { StockHint } from "./stock-cells";
import { StockGrid } from "./stock-grid";
import type { StockRow } from "./stock-metrics";

const columns: DomainColumn<StockRow>[] = [
  {
    accessorKey: "available",
    header: "Available",
    size: 110,
    meta: { cellClassName: "font-medium tabular-nums" },
  },
  {
    accessorKey: "point",
    header: "Reorder point",
    size: 136,
    meta: { cellClassName: "text-muted-foreground tabular-nums" },
  },
  {
    id: "deficit",
    accessorKey: "deficit",
    header: "Deficit",
    size: 108,
    cell: ({ row: { original: item } }) => (
      <StockHint
        icon={TriangleAlert}
        label={"Deficit hint, " + item.deficit + " units below reorder point"}
        className="text-destructive"
        description={
          item.point +
          " required − " +
          item.available +
          " available = " +
          item.deficit +
          " units short."
        }
      >
        {item.deficit}
      </StockHint>
    ),
  },
  {
    accessorKey: "suggested",
    header: "Suggested PO",
    size: 138,
    cell: ({ row: { original: item } }) => (
      <Badge variant="success-light">
        <Box />
        {item.suggested}
      </Badge>
    ),
  },
  {
    accessorKey: "supplier",
    header: "Supplier",
    size: 192,
    cell: ({ row: { original: item } }) => (
      <div className="grid gap-0.5">
        <span className="font-medium">{item.supplier}</span>
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Truck className="size-3.5" />
          {item.leadDays}d lead
        </span>
      </div>
    ),
  },
  {
    accessorKey: "cover",
    header: "Days of cover",
    size: 136,
    cell: ({ row: { original: item } }) =>
      item.cover < item.leadDays ? (
        <StockHint
          icon={Clock}
          label={"Days of cover warning, " + item.cover + " days remaining"}
          className="text-destructive"
          description={
            "Current stock lasts " +
            item.cover +
            " days. Supplier lead time is " +
            item.leadDays +
            " days."
          }
        >
          {item.cover} days
        </StockHint>
      ) : (
        <span className="inline-flex items-center gap-1 font-medium">
          <Clock className="size-3.5" />
          {item.cover} days
        </span>
      ),
  },
];

export default function StockReorder({ block }: BlockProps) {
  return <StockGrid block={block} view="reorder" pageSize={6} columns={columns} />;
}
