import { MapPin, TriangleAlert } from "lucide-react";
import type { BlockProps } from "@/data/types";
import type { DomainColumn } from "./grid-advanced-model-grid";
import { StockBadge } from "./stock-cells";
import { StockGrid } from "./stock-grid";
import type { StockRow } from "./stock-metrics";

const columns: DomainColumn<StockRow>[] = [
  {
    accessorKey: "location",
    header: "Location",
    size: 180,
    cell: ({ row: { original: lot } }) => (
      <div className="grid gap-0.5">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="size-3.5 text-muted-foreground" />
          {lot.location}
        </span>
        <span className="font-mono text-xs text-muted-foreground">{lot.bin}</span>
      </div>
    ),
  },
  {
    accessorKey: "onHand",
    header: "On hand",
    size: 100,
    meta: { cellClassName: "font-medium tabular-nums" },
  },
  {
    accessorKey: "allocated",
    header: "Allocated",
    size: 110,
    meta: { cellClassName: "font-medium tabular-nums text-muted-foreground" },
  },
  {
    accessorKey: "available",
    header: "Available",
    size: 120,
    cell: ({ row: { original: lot } }) =>
      !lot.discontinued && lot.available <= lot.point ? (
        <span className="inline-flex items-center gap-1.5 font-medium text-amber-800 dark:text-amber-400">
          <TriangleAlert
            className="size-3.5 text-amber-500"
            aria-label="At or below reorder point"
          />
          {lot.available}
        </span>
      ) : (
        <span className="font-medium">{lot.available}</span>
      ),
  },
  {
    accessorKey: "point",
    header: "Reorder point",
    size: 130,
    meta: { cellClassName: "font-medium tabular-nums text-muted-foreground" },
  },
  {
    accessorKey: "status",
    header: "Status",
    size: 120,
    cell: ({ row }) => <StockBadge status={row.original.status} />,
  },
];

export default function StockLedger({ block }: BlockProps) {
  return <StockGrid block={block} view="ledger" pageSize={8} columns={columns} />;
}
