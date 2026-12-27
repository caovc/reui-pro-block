import { useRef, useState, type ReactNode } from "react";
import { format, parseISO } from "date-fns";
import type { DateRange } from "react-day-picker";
import {
  ArrowLeftRight,
  CalendarIcon,
  Ellipsis,
  Eye,
  PackageMinus,
  ReceiptText,
  SlidersHorizontal,
  SquarePen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { FinanceSelect } from "./grid-advanced-finance-controls";
import { ReviewSearch } from "./grid-advanced-review-ui";
import type { StockFilters, StockRow } from "./stock-metrics";
import { healthDate, type StockView } from "./stock-seed";

export type StockAction =
  | "view"
  | "adjust"
  | "transfer"
  | "order"
  | "point"
  | "archive"
  | "planner"
  | "drafts";
export type StockRequest = (
  action: StockAction,
  rows: StockRow[],
  trigger: HTMLButtonElement,
) => void;

const menus = {
  ledger: [
    ["View ledger", "view", Eye],
    ["Adjust", "adjust", SlidersHorizontal],
    ["Transfer", "transfer", ArrowLeftRight],
    ["Create PO", "order", ReceiptText],
  ],
  reorder: [
    ["View detail", "view", Eye],
    ["Create PO", "order", ReceiptText],
    ["Edit reorder point", "point", SquarePen],
  ],
  health: [
    ["View product", "view", Eye],
    ["Adjust stock", "adjust", SlidersHorizontal],
    ["Reorder", "order", ReceiptText],
    ["Archive", "archive", PackageMinus],
  ],
} as const;

export function StockMenu({
  view,
  row,
  request,
}: {
  view: StockView;
  row: StockRow;
  request: StockRequest;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const opened = useRef(false);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          ref={trigger}
          variant="ghost"
          size="icon-sm"
          aria-label={"Open actions for " + row.name}
        >
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="reui-reference w-44"
        onCloseAutoFocus={(event) => {
          if (opened.current) event.preventDefault();
          opened.current = false;
        }}
      >
        <DropdownMenuGroup>
          {menus[view].map(([label, action, Icon]) => (
            <DropdownMenuItem
              key={action}
              disabled={action === "order" && row.discontinued}
              variant={action === "archive" ? "destructive" : "default"}
              onSelect={() => {
                if (!trigger.current) return;
                opened.current = true;
                request(action, [row], trigger.current);
              }}
            >
              <Icon />
              {label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type FilterProps = {
  rows: StockRow[];
  filters: StockFilters;
  onFilter: (next: StockFilters) => void;
};

// Adapted from the official free ReUI c-calendar-25 picker. MIT © Keenthemes.
// Use a single month on phones and commit a complete inclusive range.
function UpdatedRange({ filters, onFilter }: Omit<FilterProps, "rows">) {
  const mobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange>();
  const from = filters.from ? parseISO(filters.from) : undefined;
  const to = filters.to ? parseISO(filters.to) : undefined;
  const label =
    from && to ? format(from, "MMM d, yyyy") + " - " + format(to, "MMM d, yyyy") : "Updated dates";
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft({ from, to });
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="outline" className="max-w-full" aria-label={"Updated dates, " + label}>
          <CalendarIcon />
          <span className="truncate">{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="reui-reference w-auto max-w-[calc(100vw-1rem)] p-0">
        <Card className="gap-0 p-0">
          <CardContent className="p-0">
            <Calendar
              mode="range"
              selected={draft}
              defaultMonth={from ?? parseISO(healthDate)}
              numberOfMonths={mobile ? 1 : 2}
              resetOnSelect
              onSelect={setDraft}
            />
          </CardContent>
          <div className="flex justify-between gap-3 border-t p-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onFilter({ ...filters, from: undefined, to: undefined });
                setOpen(false);
              }}
            >
              Clear dates
            </Button>
            <Button
              size="sm"
              disabled={!draft?.from}
              onClick={() => {
                if (!draft?.from) return;
                onFilter({
                  ...filters,
                  from: format(draft.from, "yyyy-MM-dd"),
                  to: format(draft.to ?? draft.from, "yyyy-MM-dd"),
                });
                setOpen(false);
              }}
            >
              Apply dates
            </Button>
          </div>
        </Card>
      </PopoverContent>
    </Popover>
  );
}

export function StockToolbar({
  view,
  rows,
  filters,
  onFilter,
  children,
}: FilterProps & { view: StockView; children: ReactNode }) {
  const facets: Array<
    ["category" | "supplier" | "location" | "status" | "urgency", string, string]
  > =
    view === "reorder"
      ? [
          ["urgency", "All urgency", "w-[150px]"],
          ["supplier", "Supplier", "w-[180px]"],
        ]
      : [
          ["category", "Category", "w-[140px]"],
          ["supplier", "Supplier", view === "health" ? "w-[140px]" : "w-[160px]"],
        ];
  if (view === "ledger")
    facets.push(["location", "Location", "w-[150px]"], ["status", "Status", "w-[140px]"]);
  return (
    <div
      className={cn(
        "flex min-w-0 flex-wrap items-center gap-2 border-b px-4 py-2",
        view === "reorder" && "py-2.5",
      )}
    >
      <div className="w-full min-w-0 sm:w-[220px] [&>[data-slot=input-group]]:w-full">
        <ReviewSearch
          label={
            view === "ledger"
              ? "Search SKUs"
              : view === "reorder"
                ? "Search reorder queue"
                : "Search products"
          }
          value={filters.search ?? ""}
          onChange={(search) => onFilter({ ...filters, search })}
        />
      </div>
      {view === "health" && <UpdatedRange filters={filters} onFilter={onFilter} />}
      {facets.map(([key, label, width]) => {
        const values =
          key === "urgency"
            ? ["Out of stock", "Low stock", "On order"]
            : Array.from(new Set(rows.map((row) => row[key])));
        return (
          <FinanceSelect
            key={key}
            label={label}
            value={filters[key] || "all"}
            className={cn("max-w-full", width, "data-[size=sm]:h-8")}
            options={[{ value: "all", label }, ...values.map((value) => ({ label: value, value }))]}
            onChange={(value) =>
              onFilter({ ...filters, [key]: value === "all" ? undefined : value })
            }
          />
        );
      })}
      {children}
    </div>
  );
}
