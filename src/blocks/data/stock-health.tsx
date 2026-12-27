import { format, parseISO } from "date-fns";
import { ArrowDown, ArrowUp, CalendarDays, Layers, TrendingDown, TrendingUp } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import type { BlockProps } from "@/data/types";
import { integrationArtwork, svgImage } from "@/lib/demo-artwork";
import type { DomainColumn } from "./grid-advanced-model-grid";
import { planningMoney } from "./grid-advanced-planning-common";
import { StockHint } from "./stock-cells";
import { StockGrid } from "./stock-grid";
import type { StockRow } from "./stock-metrics";

const colors: Record<string, string> = {
  Hightide: "#b66c15",
  Prism: "#8252de",
  Soundway: "#069770",
  Finch: "#0e79bb",
  Merritt: "#087d84",
};
const columns: DomainColumn<StockRow>[] = [
  {
    accessorKey: "onHand",
    header: "Stock Flow",
    size: 162,
    cell: ({ row: { original: item } }) => (
      <div className="flex items-center gap-3">
        <StockHint
          icon={Layers}
          label={"On hand, " + item.onHand}
          className="[&_svg]:text-muted-foreground"
          description="On hand"
        >
          {item.onHand}
        </StockHint>
        <StockHint
          icon={ArrowDown}
          label={"Inbound, " + item.inbound}
          className="[&_svg]:text-emerald-600"
          description="Inbound units"
        >
          {item.inbound}
        </StockHint>
        <StockHint
          icon={ArrowUp}
          label={"Outbound, " + item.outbound}
          className="[&_svg]:text-destructive"
          description="Outbound units"
        >
          {item.outbound}
        </StockHint>
      </div>
    ),
  },
  {
    accessorKey: "delta",
    header: "Delta",
    size: 108,
    cell: ({
      row: {
        original: { delta },
      },
    }) => (
      <Badge variant={delta > 0 ? "success-light" : delta < 0 ? "destructive-light" : "secondary"}>
        {delta > 0 ? <TrendingUp /> : delta < 0 ? <TrendingDown /> : null}
        {(delta > 0 ? "+" : "") + delta}
      </Badge>
    ),
  },
  {
    accessorKey: "costCents",
    header: "Price",
    size: 100,
    cell: ({ row }) => <span className="font-medium">{planningMoney(row.original.costCents)}</span>,
  },
  { accessorKey: "category", header: "Category", size: 130 },
  {
    accessorKey: "supplier",
    header: "Supplier",
    size: 170,
    cell: ({
      row: {
        original: { supplier },
      },
    }) => (
      <div className="flex items-center gap-2.5 font-medium">
        <img
          src={svgImage(integrationArtwork(supplier[0], colors[supplier]))}
          width={28}
          height={28}
          alt=""
        />
        {supplier}
      </div>
    ),
  },
  {
    accessorKey: "updated",
    header: "Updated",
    size: 145,
    cell: ({ row }) => (
      <time
        dateTime={row.original.updated}
        className="inline-flex items-center gap-1.5 text-muted-foreground"
      >
        <CalendarDays className="size-3.5" />
        {format(parseISO(row.original.updated), "dd MMM, yyyy")}
      </time>
    ),
  },
];

export default function StockHealth({ block }: BlockProps) {
  return <StockGrid block={block} view="health" pageSize={5} columns={columns} />;
}
