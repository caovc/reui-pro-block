import {
  Download,
  Ellipsis,
  Eye,
  Footprints,
  Glasses,
  Headphones,
  House,
  ReceiptText,
  Shirt,
  ShoppingBag,
  SlidersHorizontal,
  Speaker,
  Watch,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Rating } from "@/components/reui/rating";
import { Button } from "@/components/ui/button";
import { Frame, FramePanel } from "@/components/reui/frame";
import { exportDashboard } from "../application/dash-shared-csv";
import { MetricMenu } from "../application/metrics-gauge-menu";

import { GridTabs } from "./grid-advanced-shared";

import { DomainGridSurface, useDomainGrid, type DomainColumn } from "./grid-advanced-model-grid";
import { StockBadge, AudioThumbnail } from "./stock-cells";
import { StockPhoto } from "./stock-photo";
import shop from "./assets/stock-catalog/shop.webp";
import { StockMenu } from "./stock-controls";
import { displayedRows, type StockRow } from "./stock-metrics";
import {
  money,
  shopPhotos,
  categoryPhotos,
  inventoryTags,
  type ProductFacts,
} from "./overview-stock-model";
import { OverviewHeader, type StockOverview } from "./overview-stock";

const illustrations = {
  Speakers: Speaker,
  Headphones,
  Earbuds: Headphones,
  Footwear: Footprints,
  Accessories: Glasses,
  Home: House,
  Bags: ShoppingBag,
  Activewear: Watch,
};
export function ProductIcon({
  category,
  sku,
  small = false,
}: {
  category: string;
  sku?: string;
  small?: boolean;
}) {
  if (sku && Object.hasOwn(inventoryTags, sku)) return <AudioThumbnail row={{ sku, category }} />;
  const photo = sku ? shopPhotos.get(sku) : categoryPhotos.get(category);
  if (photo !== undefined) return <StockPhoto src={shop} photo={photo} small={small} />;
  const Icon = illustrations[category as keyof typeof illustrations] ?? Shirt;
  return (
    <IconTile
      variant="soft"
      className={
        (small ? "size-7" : "size-10") +
        " shrink-0 rounded-md border bg-muted text-muted-foreground"
      }
    >
      <Icon className={small ? "size-4" : "size-5"} />
    </IconTile>
  );
}
export function ProductIdentity({ row }: { row: StockRow }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <ProductIcon category={row.category} sku={row.sku} />
      <div className="grid min-w-0 gap-0.5">
        <span className="max-w-64 truncate font-medium" title={row.name}>
          {row.name}
        </span>
        <span className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <span className="font-mono wrap-anywhere">{row.sku}</span>·
          <span className="max-w-40 truncate" title={row.supplier}>
            {row.supplier}
          </span>
        </span>
      </div>
    </div>
  );
}

export function ProductRating({ facts }: { facts: ProductFacts }) {
  return (
    <div className="flex items-center gap-1.5">
      <Rating
        rating={facts.rating}
        role="img"
        aria-label={facts.rating + " out of 5"}
        size="sm"
        starClassName="size-3.5"
        className="gap-0.5"
      />
      <span className="text-xs text-muted-foreground">({facts.reviews})</span>
    </div>
  );
}

const swatches = [
  "info-light",
  "focus-light",
  "warning-light",
  "success-light",
  "destructive-light",
] as const;
function Tags({ row, shop }: { row: StockRow; shop: boolean }) {
  const labels = shop ? [row.category] : inventoryTags[row.sku] || [row.category];
  return (
    <div className="flex gap-1">
      {labels.map((name) => (
        <Badge key={name} size="sm" variant={swatches[name.charCodeAt(0) % swatches.length]}>
          {name}
        </Badge>
      ))}
    </div>
  );
}

function columns({ facts, shop, request }: StockOverview): DomainColumn<StockRow>[] {
  const price: DomainColumn<StockRow> = {
    id: "price",
    header: "Price",
    size: 140,
    accessorFn: (row) => facts[row.sku].price,
    cell: ({ row: { original: row } }) => (
      <div className="grid gap-0.5">
        <span className="font-medium">{money(facts[row.sku].price)}</span>
        <span className="text-xs text-muted-foreground">cost {money(row.costCents)}</span>
      </div>
    ),
  };
  const cover: DomainColumn<StockRow> = {
    accessorKey: "cover",
    header: "Days of cover",
    size: 166,
    cell: ({ row: { original: row } }) => (
      <span className={row.cover && row.cover < row.leadDays ? "text-destructive" : undefined}>
        {row.cover ? row.cover + "d" : "-"}
      </span>
    ),
  };
  const rating: DomainColumn<StockRow> = {
    id: "rating",
    header: "Rating",
    size: 192,
    accessorFn: (row) => facts[row.sku].rating,
    cell: ({ row }) => <ProductRating facts={facts[row.original.sku]} />,
  };
  return [
    {
      accessorKey: "name",
      header: shop ? "Product" : "SKU",
      size: shop ? 310 : 350,
      meta: { cellClassName: "py-2.5", autoSize: true },
      cell: ({ row }) => <ProductIdentity row={row.original} />,
    },
    {
      accessorKey: "category",
      header: "Category",
      size: shop ? 166 : 280,
      cell: ({ row }) => <Tags shop={shop} row={row.original} />,
    },
    ...(shop ? [price] : []),
    {
      accessorKey: "onHand",
      header: shop ? "Stock" : "On hand",
      size: shop ? 152 : 178,
      cell: ({ row: { original: row } }) => (
        <div className="grid gap-0.5">
          <span className="font-medium">{row.onHand.toLocaleString("en-US")}</span>
          <span className="text-xs text-muted-foreground">reorder at {row.point}</span>
        </div>
      ),
    },
    ...(shop ? [] : [cover]),
    {
      accessorKey: "status",
      header: "Status",
      size: 164,
      cell: ({ row }) => <StockBadge status={row.original.status} />,
    },
    ...(shop ? [rating] : []),
    {
      id: "action",
      size: 60,
      header: () => null,
      enableSorting: false,
      cell: ({ row: { original: row } }) =>
        shop ? (
          <StockMenu view="health" row={row} request={request} />
        ) : (
          <MetricMenu
            label={"Open actions for " + row.name}
            triggerIcon={Ellipsis}
            items={[
              {
                name: "View SKU",
                icon: Eye,
                dialog: true,
                run: (from) => {
                  if (from) request("view", [row], from);
                },
              },
              {
                name: "Adjust stock",
                icon: SlidersHorizontal,
                dialog: true,
                run: (from) => {
                  if (from) request("adjust", [row], from);
                },
              },
              {
                name: "Create PO",
                icon: ReceiptText,
                dialog: true,
                separator: true,
                run: (from) => {
                  if (from) request("order", [row], from);
                },
              },
            ]}
          />
        ),
    },
  ];
}

function csvEntry(row: StockRow, product?: ProductFacts) {
  const common = {
    SKU: row.sku,
    Product: row.name,
    Supplier: row.supplier,
    Category: row.category,
    Units: row.onHand,
    "Reorder point": row.point,
    Status: row.status,
    "Unit cost": row.costCents / 100,
  };
  return product
    ? { ...common, Price: product.price / 100, Rating: product.rating, Reviews: product.reviews }
    : {
        ...common,
        "Days of cover": row.cover,
        Allocated: row.allocated,
        "Purchase drafts": row.pending,
      };
}
export function OverviewTable({ stock }: { stock: StockOverview }) {
  const {
    shop,
    rows,
    scope,
    changeScope,
    category,
    filterCategory,
    facts,
    pagination,
    page,
    sort,
    sorting,
  } = stock;
  const title = shop ? "Inventory Stocks" : "Stock By SKU";
  const filtered = displayedRows(rows, { category });
  const all = shop ? "All products" : "All SKUs";
  const items = [
    all,
    "In stock",
    "Low stock",
    "Out of stock",
    ...(shop ? [] : ["Backordered"]),
  ].map((name) => ({
    name,
    count: name === all ? filtered.length : filtered.filter((r) => r.status === name).length,
  }));
  const data = scope === all ? filtered : displayedRows(filtered, { status: scope });
  const table = useDomainGrid({
    data,
    columns: columns(stock),
    pagination,
    onPaginationChange: page,
    sorting,
    onSortingChange: (next) => {
      sort(next);
      page({ ...pagination, pageIndex: 0 });
    },
  });
  return (
    <Frame dense role="region" aria-label={title} className="min-w-0">
      <OverviewHeader
        title={title}
        detail={
          shop
            ? "Every SKU tracked across warehouses and storefront"
            : "Every SKU tracked across Main Warehouse, East DC, and Store-Brooklyn"
        }
      >
        <Button
          variant="outline"
          size="sm"
          disabled={!data.length}
          onClick={() =>
            exportDashboard(
              shop ? "inventory-products" : "inventory-skus",
              table
                .getSortedRowModel()
                .rows.map((row) => csvEntry(row.original, facts[row.original.sku])),
            )
          }
        >
          <Download />
          Export
        </Button>
      </OverviewHeader>
      <FramePanel className="min-w-0 p-0">
        {category && (
          <div className="flex items-center justify-between gap-2 border-b px-4 py-2">
            <span>{category}</span>
            <Button variant="outline" size="sm" onClick={() => filterCategory("")}>
              Clear category
            </Button>
          </div>
        )}
        <div className="min-w-0 [&_[role=tablist]]:flex-nowrap [&_[role=tablist]]:overflow-x-auto [&_[role=tablist]]:gap-5 [&_[role=tablist]]:[scrollbar-width:none]">
          <GridTabs
            label={shop ? "Product status" : "SKU status"}
            value={scope}
            onChange={changeScope}
            items={items}
          >
            <DomainGridSurface
              table={table}
              layout={{ dense: true }}
              scrollArea="horizontal"
              paginationControls={{ sizes: [5, 10, 20] }}
            />
          </GridTabs>
        </div>
      </FramePanel>
    </Frame>
  );
}
