import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ChevronsUpDown,
  Download,
  Ellipsis,
  MapPin,
  Package,
  Search,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { DomainRecordGrid, type DomainField } from "@/blocks/data/grid-advanced-model-grid";
import { FinanceSelect } from "@/blocks/data/grid-advanced-finance-controls";
import { Badge } from "@/components/reui/badge";
import { DataGridTableRowSelect } from "@/components/reui/data-grid/data-grid-table";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { downloadFile } from "@/lib/download";
import {
  ManifestInventorySheet,
  type ManifestInventoryAction,
  type ManifestInventoryCommit,
} from "./manifest-inventory-forms";
import {
  applyManifestOrder,
  manifestInventoryMoney,
  manifestOrderTotal,
  manifestOrderUnits,
  manifestReorderCsv,
  manifestStockStatus,
  manifestStatusVariant,
  manifestStockStatuses,
  queueManifestCount,
  readManifestInventorySummary,
  readManifestReorder,
  readManifestStock,
  type ManifestInventoryBook,
  type ManifestPurchaseOrder,
  type ManifestStockItem,
} from "./manifest-inventory-model";
import "./manifest-inventory.css";

function ManifestStockActions({
  item,
  onRequest,
}: {
  item: ManifestStockItem;
  onRequest: (action: ManifestInventoryAction, opener: HTMLButtonElement | null) => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const openingSheet = useRef(false);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          ref={trigger}
          variant="ghost"
          size="icon-sm"
          aria-label={`Open actions for ${item.sku}`}
        >
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        onCloseAutoFocus={(event) => {
          if (openingSheet.current) event.preventDefault();
          openingSheet.current = false;
        }}
      >
        <DropdownMenuGroup>
          {[
            { label: "View ledger", action: "ledger" },
            { label: "Adjust stock", action: "adjust" },
            { label: "Edit item", action: "edit" },
            { label: "Transfer", action: "transfer" },
            { label: "Create PO", action: "po" },
          ].map((entry) => (
            <DropdownMenuItem
              key={entry.action}
              disabled={entry.action === "po" && item.discontinued}
              onSelect={() => {
                openingSheet.current = true;
                onRequest(entry.action as ManifestInventoryAction, trigger.current);
              }}
            >
              {entry.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ManifestOrderActions({
  order,
  onRequest,
  onMutationClose,
}: {
  order: ManifestPurchaseOrder;
  onRequest: (action: "Receive" | "Cancel", opener: HTMLButtonElement | null) => void;
  onMutationClose: (event: Event) => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const openingDialog = useRef(false);
  const cancelling = useRef(false);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          ref={trigger}
          variant="ghost"
          size="icon-sm"
          aria-label={`Open actions for ${order.number}`}
        >
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        onCloseAutoFocus={(event) => {
          if (openingDialog.current) {
            openingDialog.current = false;
            event.preventDefault();
          } else if (cancelling.current) {
            cancelling.current = false;
            // A Draft filter removes this row, so finish after its menu closes.
            onRequest("Cancel", trigger.current);
            onMutationClose(event);
          }
        }}
      >
        <DropdownMenuGroup>
          <DropdownMenuItem
            onSelect={() => {
              openingDialog.current = true;
              onRequest("Receive", trigger.current);
            }}
          >
            Receive
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => {
              cancelling.current = true;
            }}
          >
            Cancel
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ManifestInventoryBreadcrumb({
  storeName,
  page,
  href,
  onNavigate,
}: {
  storeName: string;
  page: string;
  href: (page: string) => string;
  onNavigate: (page: string) => void;
}) {
  const leaf = page === "Inventory" ? "Stock ledger" : page;
  function activate(event: React.MouseEvent<HTMLAnchorElement>, target: string) {
    if (event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    onNavigate(target);
  }
  return (
    <Breadcrumb className="surge-breadcrumb manifest-inventory-breadcrumb">
      <BreadcrumbList>
        <BreadcrumbItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="surge-store-switcher"
                aria-label={`Open store menu for ${storeName}`}
              >
                <span className="surge-store-dot" aria-hidden="true" />
                <span className="surge-store-name">{storeName}</span>
                <ChevronsUpDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>Store</DropdownMenuLabel>
              <DropdownMenuGroup>
                {["Products", "Inventory", "Orders"].map((target) => (
                  <DropdownMenuItem asChild key={target}>
                    <a href={href(target)} onClick={(event) => activate(event, target)}>
                      {target}
                    </a>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem className="manifest-inventory-breadcrumb-parent">
          <BreadcrumbLink
            href={href("Stock ledger")}
            onClick={(event) => activate(event, "Stock ledger")}
          >
            Inventory
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator className="manifest-inventory-breadcrumb-parent" />
        <BreadcrumbItem>
          <BreadcrumbPage>{leaf}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

function ManifestHealth({ book, queue = false }: { book: ManifestInventoryBook; queue?: boolean }) {
  const summary = readManifestInventorySummary(book);
  const items = queue ? summary.queue : book.items;
  const statuses = queue
    ? ["Low stock", "Out of stock"].map((status) => ({
        status,
        count: items.filter((item) => readManifestReorder(item).urgency === status).length,
      }))
    : summary.statuses;
  const value = queue
    ? items.reduce((cents, item) => cents + readManifestStock(item).onHand * item.unitCostCents, 0)
    : summary.stockValueCents;
  return (
    <Frame
      dense
      className="manifest-inventory-health"
      role="region"
      aria-label={queue ? "Reorder urgency" : "Stock health"}
    >
      <FrameHeader>
        <FrameTitle>{queue ? "Reorder urgency" : "Stock health"}</FrameTitle>
        <FrameDescription>
          {queue ? "What to restock first" : "Stock value and status"}
        </FrameDescription>
      </FrameHeader>
      <FramePanel className="manifest-inventory-health-panel">
        <div className="manifest-inventory-health-value">
          <small>{queue ? "At-risk inventory value" : "Total Stock Value"}</small>
          <strong>{manifestInventoryMoney(value)}</strong>
        </div>
        <div className="manifest-inventory-health-breakdown">
          <p>
            <strong>{items.length}</strong> {queue ? "SKUs needing action" : "SKUs"}
          </p>
          <div className="manifest-inventory-health-track">
            {statuses
              .filter((status) => status.count > 0)
              .map((status) => (
                <Progress
                  key={status.status}
                  value={100}
                  aria-label={`${status.status}: ${status.count} of ${items.length} SKUs`}
                  data-stock-status={status.status}
                  style={{ flex: status.count }}
                />
              ))}
          </div>
          <ul>
            {statuses.map((status) => (
              <li key={status.status} data-stock-status={status.status}>
                <i aria-hidden="true" />
                <span>
                  {status.status}: <b>{status.count}</b>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </FramePanel>
    </Frame>
  );
}
function StockMetrics({ book }: { book: ManifestInventoryBook }) {
  const summary = readManifestInventorySummary(book);
  return (
    <div className="manifest-inventory-metrics" role="region" aria-label="Inventory Metrics">
      {[
        {
          title: "Days of Cover",
          description: "At current run rate",
          value: summary.daysOfCover === null ? "—" : `${summary.daysOfCover.toFixed(1)}d`,
          caption: `${summary.averageLead.toFixed(1)}d avg lead time`,
        },
        {
          title: "Reorder Risk",
          description: "At or below point",
          value: String(summary.queue.length),
          caption: `of ${book.items.length} SKUs`,
          warning: true,
        },
        {
          title: "Units On Hand",
          description: "Across all SKUs",
          value: summary.onHand.toLocaleString("en-US"),
          caption: `${summary.available.toLocaleString("en-US")} available`,
        },
        {
          title: "Allocated",
          description: "Committed to orders",
          value: summary.allocated.toLocaleString("en-US"),
          caption: `${book.items.length} SKUs tracked`,
        },
      ].map((metric) => (
        <Frame dense key={metric.title} className="manifest-inventory-metric">
          <FramePanel>
            <h2>{metric.title}</h2>
            <p>{metric.description}</p>
            <strong data-warning={metric.warning}>{metric.value}</strong>
            <small>{metric.caption}</small>
          </FramePanel>
        </Frame>
      ))}
    </div>
  );
}
function StockHint({
  children,
  label,
  description,
}: {
  children: ReactNode;
  label: string;
  description: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="sm" className="manifest-inventory-hint" aria-label={label}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{description}</TooltipContent>
    </Tooltip>
  );
}

export function ManifestInventory({
  page,
  book,
  onCommit,
  href,
}: {
  page: string;
  book: ManifestInventoryBook;
  onCommit: ManifestInventoryCommit;
  href: (page: string) => string;
}) {
  const queue = page === "Reorder queue";
  const purchase = page === "Purchase orders";
  const title = queue ? "Reorder queue" : purchase ? "Purchase orders" : "Inventory";
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [supplier, setSupplier] = useState("all");
  const [location, setLocation] = useState("all");
  const [status, setStatus] = useState("all");
  const [selection, setSelection] = useState<string[]>([]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: queue ? 6 : 8 });
  const [modal, setModal] = useState<{ action: ManifestInventoryAction; ids: string[] }>();
  const [receiving, setReceiving] = useState<string>();
  const [problem, setProblem] = useState("");
  const origin = useRef<HTMLElement | null>(null);
  const searchInput = useRef<HTMLInputElement | null>(null);
  const summary = useMemo(() => readManifestInventorySummary(book), [book]);
  const filteredItems = useMemo(
    () =>
      (queue ? summary.queue : book.items)
        .filter(
          (item) =>
            `${item.name} ${item.sku} ${item.category}`
              .toLowerCase()
              .includes(search.trim().toLowerCase()) &&
            (category === "all" || item.category === category) &&
            (supplier === "all" || item.supplierId === supplier) &&
            (location === "all" || item.locations.some((entry) => entry.locationId === location)) &&
            (status === "all" ||
              (queue ? readManifestReorder(item).urgency : manifestStockStatus(item)) === status),
        )
        .sort((a, b) =>
          queue ? readManifestReorder(b).deficit - readManifestReorder(a).deficit : 0,
        ),
    [book, summary.queue, queue, search, category, supplier, location, status],
  );
  const filteredOrders = book.orders
    .filter(
      (order) =>
        `${order.number} ${book.suppliers.find((entry) => entry.id === order.supplierId)?.name}`
          .toLowerCase()
          .includes(search.trim().toLowerCase()) &&
        (status === "all" || order.status === status),
    )
    .toSorted((a, b) =>
      (b.receivedAt || b.expectedAt || b.raisedAt).localeCompare(
        a.receivedAt || a.expectedAt || a.raisedAt,
      ),
    );
  const selected = book.items.filter((item) => selection.includes(item.id));
  const selectedModalItems = book.items.filter((item) => modal?.ids.includes(item.id));
  const receivingOrder = book.orders.find((order) => order.id === receiving);
  function changeFilter(set: (value: string) => void, value: string) {
    set(value);
    setPagination((current) => ({ ...current, pageIndex: 0 }));
  }
  function open(action: ManifestInventoryAction, ids: string[], opener?: HTMLElement | null) {
    if (opener) origin.current = opener;
    setModal({ action, ids });
  }
  function finishOrder(id: string, action: "Receive" | "Cancel") {
    try {
      applyManifestOrder(book, id, action);
      onCommit((current) => applyManifestOrder(current, id, action));
      setReceiving(undefined);
      setProblem("");
      toast.success(
        action === "Receive"
          ? "Purchase order received and stock updated"
          : "Purchase order cancelled",
      );
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "Could not update the purchase order.");
    }
  }
  const productField: DomainField<ManifestStockItem> = {
    id: "product",
    title: "Product",
    size: queue ? 260 : 250,
    value: (item) => `${item.name} ${item.sku}`,
    render: (item) => (
      <div className="manifest-inventory-product">
        <img src={item.image} alt="" />
        <div>
          <Button
            variant="link"
            onClick={(event) => open("ledger", [item.id], event.currentTarget)}
          >
            {item.name}
          </Button>
          <small>
            {queue ? item.sku : `SKU · ${item.sku}`}
            {queue && (
              <Badge variant={manifestStatusVariant(readManifestReorder(item).urgency)}>
                {readManifestReorder(item).urgency}
              </Badge>
            )}
          </small>
        </div>
      </div>
    ),
  };
  const stockFields: DomainField<ManifestStockItem>[] = [
    {
      id: "select",
      title: "Select all",
      size: 40,
      value: (item) => item.id,
      hideable: false,
      render: (_, __, row) => <DataGridTableRowSelect row={row} />,
    },
    productField,
  ];
  if (queue)
    stockFields.push(
      {
        id: "available",
        title: "Available",
        size: 110,
        value: (item) => readManifestStock(item).available,
      },
      { id: "reorder", title: "Reorder point", size: 140, value: (item) => item.reorderPoint },
      {
        id: "deficit",
        title: "Deficit",
        size: 120,
        value: (item) => readManifestReorder(item).deficit,
        render: (item) => (
          <StockHint
            label={`Deficit hint, ${readManifestReorder(item).deficit} units below reorder point`}
            description={`Available ${readManifestStock(item).available}; reorder point ${item.reorderPoint}. The suggested order covers lead time and safety stock, rounded to ${item.packSize} units.`}
          >
            <AlertTriangle />
            {readManifestReorder(item).deficit}
          </StockHint>
        ),
      },
      {
        id: "suggested",
        title: "Suggested PO",
        size: 135,
        value: (item) => readManifestReorder(item).suggested,
        render: (item) => (
          <Badge variant="secondary">
            <Package />
            {readManifestReorder(item).suggested}
          </Badge>
        ),
      },
      {
        id: "supplier",
        title: "Supplier",
        size: 180,
        value: (item) => book.suppliers.find((entry) => entry.id === item.supplierId)?.name ?? "",
        render: (item) => (
          <div>
            {book.suppliers.find((entry) => entry.id === item.supplierId)?.name}
            <small className="manifest-inventory-secondary">
              <Truck />
              {item.leadDays}d lead
            </small>
          </div>
        ),
      },
      {
        id: "cover",
        title: "Days of cover",
        size: 135,
        value: (item) => readManifestReorder(item).daysOfCover ?? Infinity,
        render: (item) => (
          <StockHint
            label={`Days of cover warning, ${readManifestReorder(item).daysOfCover ?? "unknown"} days remaining`}
            description={`Available units divided by ${item.dailyDemand} units of daily demand. Supplier lead time is ${item.leadDays} days.`}
          >
            {readManifestReorder(item).daysOfCover ?? "—"} days
          </StockHint>
        ),
      },
    );
  else
    stockFields.push(
      {
        id: "location",
        title: "Location",
        size: 185,
        value: (item) =>
          book.locations.find((entry) => entry.id === item.locations[0]?.locationId)?.name ?? "",
        render: (item) => {
          const held = item.locations
            .filter((entry) => entry.onHand || entry.allocated)
            .toSorted((a, b) => b.onHand - a.onHand);
          const place = held[0] ?? item.locations[0];
          return (
            <div className="manifest-inventory-location">
              <a href={href("Locations")}>
                <MapPin />
                {book.locations.find((entry) => entry.id === place.locationId)?.name}
              </a>
              {held.length > 1 && <span>+{held.length - 1}</span>}
              <small>{place.bin}</small>
            </div>
          );
        },
      },
      {
        id: "onHand",
        title: "On hand",
        size: 105,
        value: (item) => readManifestStock(item).onHand,
      },
      {
        id: "allocated",
        title: "Allocated",
        size: 110,
        className: "text-muted-foreground",
        value: (item) => readManifestStock(item).allocated,
      },
      {
        id: "available",
        title: "Available",
        size: 110,
        value: (item) => readManifestStock(item).available,
        render: (item) => (
          <span data-stock-risk={readManifestStock(item).available <= item.reorderPoint}>
            {readManifestStock(item).available <= item.reorderPoint && <AlertTriangle />}
            {readManifestStock(item).available}
          </span>
        ),
      },
      {
        id: "reorder",
        title: "Reorder point",
        size: 135,
        className: "text-muted-foreground",
        value: (item) => item.reorderPoint,
      },
      {
        id: "status",
        title: "Status",
        size: 140,
        value: manifestStockStatus,
        render: (item) => (
          <Badge variant={manifestStatusVariant(manifestStockStatus(item))}>
            {manifestStockStatus(item)}
          </Badge>
        ),
      },
    );
  stockFields.push({
    id: "actions",
    title: "",
    header: () => null,
    size: 45,
    hideable: false,
    value: () => "",
    render: (item) => (
      <ManifestStockActions
        item={item}
        onRequest={(action, opener) => open(action, [item.id], opener)}
      />
    ),
  });
  const orderFields: DomainField<ManifestPurchaseOrder>[] = [
    {
      id: "order",
      title: "Order",
      size: 250,
      value: (order) => order.number,
      render: (order) => (
        <div className="manifest-po-identity">
          <strong>{order.number}</strong>
          <small>{book.suppliers.find((entry) => entry.id === order.supplierId)?.name}</small>
        </div>
      ),
    },
    {
      id: "items",
      title: "Items",
      size: 200,
      value: manifestOrderUnits,
      render: (order) =>
        `${order.lines.length} ${order.lines.length === 1 ? "SKU" : "SKUs"} · ${manifestOrderUnits(order)} units`,
    },
    {
      id: "total",
      title: "Total",
      size: 140,
      value: manifestOrderTotal,
      render: (order) => (
        <strong>
          {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
            manifestOrderTotal(order) / 100,
          )}
        </strong>
      ),
    },
    {
      id: "location",
      title: "Receive into",
      size: 185,
      className: "text-muted-foreground",
      value: (order) => book.locations.find((entry) => entry.id === order.locationId)?.name ?? "",
    },
    {
      id: "status",
      title: "Status",
      size: 140,
      value: (order) => order.status,
      render: (order) => (
        <Badge variant={manifestStatusVariant(order.status)}>{order.status}</Badge>
      ),
    },
    {
      id: "date",
      title: "Date",
      size: 145,
      value: (order) => order.receivedAt || order.expectedAt || order.raisedAt,
      render: (order) => (
        <div>
          {new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            timeZone: "UTC",
          }).format(
            new Date(`${order.receivedAt || order.expectedAt || order.raisedAt}T12:00:00Z`),
          )}
          <small className="manifest-inventory-secondary">
            {order.receivedAt ? "Received" : order.expectedAt ? "Expected" : "Raised"}
          </small>
        </div>
      ),
    },
    {
      id: "actions",
      title: "",
      header: () => null,
      size: 45,
      value: () => "",
      render: (order) =>
        order.status === "Draft" ? (
          <ManifestOrderActions
            order={order}
            onRequest={(action, opener) => {
              origin.current = opener;
              if (action === "Receive") setReceiving(order.id);
              else finishOrder(order.id, "Cancel");
            }}
            onMutationClose={(event) => {
              // The row's action button disappears after cancellation.
              searchInput.current?.focus();
              if (document.activeElement === searchInput.current) event.preventDefault();
            }}
          />
        ) : null,
    },
  ];
  const searchControl = (
    <InputGroup className="manifest-inventory-search">
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      <InputGroupInput
        ref={searchInput}
        aria-label={
          purchase ? "Search purchase orders" : queue ? "Search reorder queue" : "Search SKUs"
        }
        placeholder={
          purchase
            ? "Search PO or supplier..."
            : queue
              ? "Search SKU or product..."
              : "Search SKUs..."
        }
        value={search}
        onChange={(event) => changeFilter(setSearch, event.target.value)}
      />
    </InputGroup>
  );
  const statusFilter = (
    <FinanceSelect
      label={purchase ? "Purchase order status" : queue ? "Reorder urgency" : "Stock status"}
      value={status}
      options={[
        { value: "all", label: purchase ? "All statuses" : queue ? "All urgency" : "Status" },
        ...(purchase
          ? ["Draft", "Received", "Cancelled"]
          : queue
            ? ["Low stock", "Out of stock"]
            : manifestStockStatuses
        ).map((value) => ({ value, label: value })),
      ]}
      onChange={(value) => changeFilter(setStatus, value)}
    />
  );
  const filterBar = (
    <div className="manifest-inventory-toolbar">
      {searchControl}
      {!purchase && !queue && (
        <FinanceSelect
          label="Category"
          value={category}
          options={[
            { value: "all", label: "Category" },
            ...[...new Set(book.items.map((item) => item.category))].map((value) => ({
              value,
              label: value,
            })),
          ]}
          onChange={(value) => changeFilter(setCategory, value)}
        />
      )}
      {queue && statusFilter}
      {!purchase && (
        <FinanceSelect
          label="Supplier"
          value={supplier}
          options={[
            { value: "all", label: "Supplier" },
            ...book.suppliers.map((entry) => ({ value: entry.id, label: entry.name })),
          ]}
          onChange={(value) => changeFilter(setSupplier, value)}
        />
      )}
      {!purchase && !queue && (
        <FinanceSelect
          label="Location"
          value={location}
          options={[
            { value: "all", label: "Location" },
            ...book.locations.map((entry) => ({ value: entry.id, label: entry.name })),
          ]}
          onChange={(value) => changeFilter(setLocation, value)}
        />
      )}
      {(purchase || !queue) && statusFilter}
    </div>
  );
  return (
    <section
      className="manifest-inventory"
      aria-label={purchase ? "Purchase orders" : queue ? "Reorder queue" : "Stock ledger"}
    >
      <div className="manifest-inventory-heading">
        <h1>{title}</h1>
        <Badge variant="secondary">
          {purchase
            ? `${book.orders.filter((order) => order.status === "Draft").length} open`
            : `${queue ? summary.queue.length : book.items.length} SKUs`}
        </Badge>
      </div>
      {!purchase && (
        <>
          {!queue && <StockMetrics book={book} />}
          <ManifestHealth book={book} queue={queue} />
        </>
      )}
      {problem && (
        <Alert variant="destructive">
          <AlertDescription>{problem}</AlertDescription>
        </Alert>
      )}
      <Frame dense className="manifest-inventory-table-frame">
        {queue && (
          <FrameHeader className="manifest-inventory-table-heading">
            <div>
              <FrameTitle>Reorder queue</FrameTitle>
              <FrameDescription>{summary.queue.length} SKUs below reorder point</FrameDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                downloadFile(
                  "manifest-reorder-queue.csv",
                  manifestReorderCsv(book, filteredItems),
                  "text/csv;charset=utf-8",
                );
                toast.success("Reorder queue exported");
              }}
            >
              <Download />
              Export
            </Button>
          </FrameHeader>
        )}
        <FramePanel className="manifest-inventory-table-panel">
          {filterBar}
          {!purchase && selected.length > 0 && (
            <div className="manifest-inventory-selection">
              <div>
                <strong>
                  {selected.length} {selected.length === 1 ? "SKU" : "SKUs"} selected
                </strong>
                <small>Adjust counts, transfer units, or raise a PO in one step.</small>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={(event) => {
                  if (selected.length === 1) open("adjust", selection, event.currentTarget);
                  else {
                    const id = `CNT-LOCAL-${book.movements.filter((movement) => movement.title.startsWith("Cycle count requested")).length + 1}`;
                    onCommit((current) => queueManifestCount(current, id, selection));
                    toast.success(`${selected.length} SKUs sent to cycle count ${id}`);
                  }
                }}
              >
                Adjust
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={(event) => open("transfer", selection, event.currentTarget)}
              >
                Transfer
              </Button>
              <Button size="sm" onClick={(event) => open("po", selection, event.currentTarget)}>
                Create PO
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setSelection([])}>
                Clear
              </Button>
            </div>
          )}
          {purchase ? (
            <DomainRecordGrid
              data={filteredOrders}
              fields={orderFields}
              getRowId={(order) => order.id}
              pagination={pagination}
              onPaginationChange={setPagination}
              paginationControls={{ sizes: [8, 10, 25, 50] }}
              scrollArea="horizontal"
            />
          ) : (
            <DomainRecordGrid
              data={filteredItems}
              fields={stockFields}
              getRowId={(item) => item.id}
              selection={selection}
              onSelectionChange={setSelection}
              pagination={pagination}
              onPaginationChange={setPagination}
              paginationControls={{ sizes: queue ? [6, 10, 25, 50] : [8, 10, 25, 50] }}
              scrollArea="horizontal"
            />
          )}
        </FramePanel>
      </Frame>
      {modal && selectedModalItems.length > 0 && (
        <ManifestInventorySheet
          key={`${modal.action}-${modal.ids.join("-")}`}
          book={book}
          items={selectedModalItems}
          action={modal.action}
          onCommit={onCommit}
          onClose={() => setModal(undefined)}
          returnFocus={origin}
          fallbackFocus={searchInput}
          href={href}
        />
      )}
      <AlertDialog
        open={Boolean(receivingOrder)}
        onOpenChange={(open) => !open && setReceiving(undefined)}
      >
        <AlertDialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            requestAnimationFrame(() => {
              (origin.current?.isConnected ? origin.current : searchInput.current)?.focus();
            });
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Receive {receivingOrder?.number}?</AlertDialogTitle>
            <AlertDialogDescription>
              This adds {receivingOrder ? manifestOrderUnits(receivingOrder) : 0} units to{" "}
              {book.locations.find((entry) => entry.id === receivingOrder?.locationId)?.name} and
              records a restock on each SKU. It cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep as draft</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => receivingOrder && finishOrder(receivingOrder.id, "Receive")}
              disabled={receivingOrder?.status !== "Draft"}
            >
              Receive stock
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
