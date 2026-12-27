import { type ReactNode } from "react";
import { Cable, Headphones, Speaker, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import audioProducts from "./assets/stock-audio/products.webp";
import { productArtwork } from "./grid-advanced-brand-assets";
import type { StockRequest } from "./stock-controls";
import type { StockRow } from "./stock-metrics";
import type { StockView } from "./stock-seed";

export function StockBadge({ status }: { status: string }) {
  return (
    <Badge
      variant={
        status === "In stock"
          ? "success-light"
          : status === "Low stock"
            ? "warning-light"
            : status === "Backordered" || status === "Out of stock"
              ? "destructive-light"
              : "secondary"
      }
    >
      {status}
    </Badge>
  );
}

// Image positions stay attached to their SKUs across filtering, sorting and edits.
const audioPhotos = new Map(
  [
    "SKU-00482",
    "SKU-00518",
    "SKU-00533",
    "SKU-00560",
    "SKU-00574",
    "SKU-00591",
    "SKU-00604",
    "SKU-00622",
    "SKU-00653",
    "SKU-00674",
    "ACC-CBL-USBC",
    "ACC-TIP-MF",
  ].map((sku, index) => [sku, index]),
);

export function StockIdentity({
  view,
  row,
  request,
}: {
  view: StockView;
  row: StockRow;
  request?: StockRequest;
}) {
  const photo = audioPhotos.get(row.sku);
  const Icon =
    row.category === "Accessories" ? Cable : row.category === "Speakers" ? Speaker : Headphones;
  const reorder = view === "reorder";
  const detail = (
    <>
      {view === "health" ? (
        <img
          src={productArtwork(
            Number(row.sku.slice(3, 7)),
            row.category === "Adventure" ? "Trekker" : "Runner",
          )}
          alt=""
          width={40}
          height={40}
          className="size-10 shrink-0 rounded-md border object-contain"
        />
      ) : photo !== undefined ? (
        <IconTile
          aria-hidden="true"
          variant="soft"
          className="relative size-10 overflow-hidden rounded-md bg-muted"
        >
          <img
            src={audioProducts}
            alt=""
            width={1448}
            height={1086}
            className="absolute h-[300%] w-[400%] max-w-none"
            style={{ top: -Math.floor(photo / 4) * 100 + "%", left: -(photo % 4) * 100 + "%" }}
          />
        </IconTile>
      ) : (
        <IconTile
          variant="soft"
          className={cn(
            "bg-muted",
            row.category === "Accessories"
              ? "text-sky-600"
              : row.category === "Speakers"
                ? "text-amber-700 dark:text-amber-300"
                : "text-violet-500",
          )}
        >
          <Icon />
        </IconTile>
      )}
      <span className="grid min-w-0 gap-0.5 text-start">
        <span className="truncate font-medium">{row.name}</span>
        <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {!reorder && (
            <>
              <span>SKU</span>
              <span className="size-1 rounded-full bg-muted-foreground/50" />
            </>
          )}
          <span className="font-mono">{row.sku}</span>
          {reorder && request && (
            <>
              <span className="size-1 rounded-full bg-muted-foreground/50" />
              <StockBadge status={row.urgency} />
            </>
          )}
        </span>
      </span>
    </>
  );
  return request ? (
    <Button
      variant="ghost"
      className="h-auto w-full min-w-0 justify-start gap-3 p-0 font-normal whitespace-normal hover:bg-transparent hover:underline"
      aria-label={row.name}
      onClick={(event) => request("view", [row], event.currentTarget)}
    >
      {detail}
    </Button>
  ) : (
    <div className="flex min-w-0 items-center gap-3">{detail}</div>
  );
}

export function StockHint({
  label,
  children,
  icon: Icon,
  className,
  description,
}: {
  label: string;
  children: ReactNode;
  icon: LucideIcon;
  className?: string;
  description: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className={cn(
            "inline-flex items-center gap-1 rounded-sm text-sm font-medium tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring",
            className,
          )}
        >
          <Icon aria-hidden="true" className="size-3.5" />
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{description}</TooltipContent>
    </Tooltip>
  );
}
