import { useRef, useState } from "react";
import { Bell, Check, ChevronRight, Ellipsis, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { downloadFile } from "@/lib/download";
import {
  readMerchantInventorySummary,
  type MerchantInventoryBook,
} from "./merchant-inventory-model";
import { MerchantToolbarSlot } from "./merchant-toolbar-action";
import { MerchantCycleCount } from "./merchant-cycle-count";
import { merchantPages } from "./merchant-route";

const inbox = [
  {
    title: "Review the autumn forecast",
    detail: "The forecast is ready for the next trading call.",
    target: "/plan/forecast",
  },
  {
    title: "Check purchase orders",
    detail: "Review outstanding quantities by supplier.",
    target: "/buying/orders",
  },
  {
    title: "Review the season budget",
    detail: "Check remaining reserve against your open buys.",
    target: "/buying/otb",
  },
];

export function MerchantToolbar({
  path,
  href,
  book,
  newOrder,
  onChange,
}: {
  path: string;
  href: (path: string) => string;
  book: MerchantInventoryBook;
  newOrder: () => void;
  onChange: (book: MerchantInventoryBook) => void;
}) {
  const more = useRef<HTMLButtonElement>(null);
  const handoff = useRef(false);
  const [counting, setCounting] = useState(false);
  const [read, setRead] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const parts = path.split("/").filter(Boolean);
  const title =
    Object.entries(merchantPages).find(([, url]) => url === path)?.[0] ?? parts.at(-1) ?? "Home";
  const section = parts.length > 1 ? parts[0] : "";
  const total = inbox.length - read.length;
  return (
    <header className="merchant-toolbar">
      <nav aria-label="Breadcrumb" className="merchant-breadcrumb">
        <SidebarTrigger />
        {section && (
          <>
            <a href={href("/home")} className="capitalize text-muted-foreground">
              Home
            </a>
            <ChevronRight size={12} />
            <span className="capitalize">{section}</span>
            <ChevronRight size={12} />
          </>
        )}
        <span className="capitalize">{title === "Settings" ? "Profile" : title}</span>
      </nav>
      <div className="merchant-tools">
        <MerchantToolbarSlot />
        {path === "/home" && (
          <Button size="sm" onClick={newOrder} className="merchant-new-po" aria-label="New PO">
            <Plus />
            <span>New PO</span>
          </Button>
        )}
        {path === "/home" && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                ref={more}
                variant="outline"
                size="icon-sm"
                aria-label="More inventory actions"
              >
                <Ellipsis />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              onCloseAutoFocus={(event) => {
                if (handoff.current) {
                  event.preventDefault();
                  handoff.current = false;
                }
              }}
            >
              <DropdownMenuItem
                onSelect={() => {
                  const stats = readMerchantInventorySummary(book);
                  const rows = [
                    ["Metric", "Value"],
                    ["Stocked SKUs", stats.stocked],
                    ["Total SKUs", stats.total],
                    ["Out of stock", stats.statusCounts["out-of-stock"]],
                    ["Backordered", stats.statusCounts.backordered],
                    ["Available shelves", stats.availableShelves],
                    ["Total shelves", stats.totalShelves],
                    ["Deliveries due in three days", stats.dueWithinThreeDays],
                  ];
                  downloadFile(
                    "merchant-stock-summary.csv",
                    rows.map((row) => row.join(",")).join("\r\n"),
                    "text/csv",
                  );
                }}
              >
                Export summary
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  handoff.current = true;
                  setCounting(true);
                }}
              >
                Start cycle count
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Notifications, ${total} unread`}
              className="relative"
            >
              <Bell />
              {total > 0 && (
                <span className="absolute right-1.5 top-1 size-1.5 rounded-full bg-foreground" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="merchant-notices grid gap-2">
            <div className="flex items-center justify-between">
              <strong>Notifications</strong>
              <Button
                variant="ghost"
                size="sm"
                disabled={!total}
                onClick={() => setRead(inbox.map((item) => item.title))}
              >
                <Check />
                Mark all read
              </Button>
            </div>
            {inbox.map((item) => (
              <a
                key={item.title}
                className="grid gap-1 rounded-md p-2 hover:bg-muted"
                href={href(item.target)}
                onClick={() => {
                  setRead((prev) => [...new Set([...prev, item.title])]);
                  setOpen(false);
                }}
              >
                <span className={read.includes(item.title) ? "text-sm" : "text-sm font-semibold"}>
                  {item.title}
                </span>
                <span className="text-xs text-muted-foreground">{item.detail}</span>
              </a>
            ))}
          </PopoverContent>
        </Popover>
      </div>
      {counting && (
        <MerchantCycleCount
          book={book}
          onChange={onChange}
          onClose={() => setCounting(false)}
          onReturnFocus={() => more.current?.focus()}
        />
      )}
    </header>
  );
}
