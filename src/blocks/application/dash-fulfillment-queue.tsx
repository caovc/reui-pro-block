// Native ReUI DataGrid with c-data-grid-1 pagination and the free column facet.
// The controlled table keeps selected IDs independent of the active search and page.
import {
  useTable,
  type ColumnFiltersState,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
} from "@tanstack/react-table";
import { Download, Ellipsis, RefreshCw, Settings } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { dataGridFeatures } from "@/components/reui/data-grid/data-grid";
import { DataGridColumnFilter } from "@/components/reui/data-grid/data-grid-column-filter";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Choice, GridSearch } from "../data/grid-advanced-shared";
import { NativeColumns, NativeGrid, NativePager, NativeTable } from "../data/grid-base-engine";
import { DashboardDialog } from "./dash-shared";
import { exportDashboard } from "./dash-shared-csv";
import { AddException, OrderDetails, type OrderView } from "./dash-fulfillment-actions";
import { orderColumns } from "./dash-fulfillment-columns";
import { orders } from "./dash-fulfillment-data";
import {
  orderExport,
  orderMatches,
  statuses,
  updateOrders,
  type Fulfillment,
} from "./dash-fulfillment-model";

const stateOptions = statuses.map((status) => ({ label: status, value: status }));

export default function ExceptionQueue() {
  const [rows, setRows] = useState(orders);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = useState<SortingState>([{ id: "value", desc: true }]);
  const [selection, setSelection] = useState<RowSelectionState>({});
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 5 });
  const [density, setDensity] = useState("Comfortable");
  const [settings, setSettings] = useState<HTMLElement | null>(null);
  const [view, setView] = useState<OrderView | null>(null);
  const [message, setMessage] = useState("");
  const actions = useRef<HTMLButtonElement>(null);
  const moving = useRef(false);
  const columns = useMemo(() => orderColumns(setView), []);

  function firstPage() {
    setPagination((previous) => ({ ...previous, pageIndex: 0 }));
  }
  const table = useTable({
    features: dataGridFeatures,
    data: rows,
    columns,
    getRowId: (order) => String(order.id),
    enableRowSelection: true,
    state: {
      globalFilter: search.trim(),
      columnFilters: filters,
      sorting,
      pagination,
      rowSelection: selection,
    },
    getColumnCanGlobalFilter: () => true,
    globalFilterFn: (row, _id, text) => orderMatches(row.original, text),
    onColumnFiltersChange: (next) => {
      setFilters(next);
      firstPage();
    },
    onSortingChange: (next) => {
      setSorting(next);
      firstPage();
    },
    onPaginationChange: setPagination,
    onRowSelectionChange: setSelection,
    autoResetPageIndex: false,
    columnResizeMode: "onChange",
  });
  const filtered = table.getSortedRowModel().rows;
  const selected = filtered.filter((row) => selection[row.id]).map((row) => row.original);
  const count = filtered.length;
  const hasFilters = !!(search || filters.length);
  function reset() {
    setSearch("");
    setFilters([]);
    setMessage("");
    firstPage();
  }
  function insert(order: Fulfillment) {
    reset();
    setSelection({});
    setRows((current) => [order, ...current]);
    setSorting([{ id: "name", desc: true }]);
    setMessage(order.name + " added to the local queue.");
  }
  function save(command: "Notify" | "Escalate") {
    if (!view) return;
    const ids = view.rows.map((record) => record.id);
    setRows((current) => updateOrders(current, ids, command));
    setSelection({});
    setMessage(
      command === "Notify"
        ? "Notice saved locally. Nothing was sent."
        : "Escalated for manual review.",
    );
    setView(null);
    if (command === "Escalate") {
      firstPage();
      requestAnimationFrame(() => {
        if (!view.anchor?.isConnected) actions.current?.focus();
      });
    }
  }
  function exportOrders() {
    const items = selected.length ? selected : filtered.map((row) => row.original);
    exportDashboard("fulfillment-orders", orderExport(items));
    setMessage(items.length + (items.length === 1 ? " order exported." : " orders exported."));
  }
  function refresh() {
    setRows((current) =>
      current.map((item) =>
        item.state === "Blocked" ? item : { ...item, progress: Math.min(99, item.progress + 1) },
      ),
    );
    setMessage("Progress updated for active orders in the local shift.");
  }

  return (
    <NativeGrid
      table={table}
      resizable
      density={density}
      className={density === "Comfortable" ? "min-w-[74rem] [&_tbody_tr]:h-16" : "min-w-[74rem]"}
      emptyMessage="No orders match these filters."
    >
      <Frame className="min-w-0">
        <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2 px-3 py-2">
          <div>
            <FrameTitle>Exception Queue</FrameTitle>
            <FrameDescription className="text-xs" aria-live="polite">
              {count} of {rows.length} fulfillment records
              {selected.length > 0 && " · " + selected.length + " selected"}
            </FrameDescription>
          </div>
          <AddException rows={rows} onAdd={insert} />
        </FrameHeader>
        <FramePanel className="min-w-0 p-0">
          <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
            <div className="w-full sm:w-60">
              <GridSearch
                label="Search orders"
                placeholder="Search orders..."
                value={search}
                onChange={(value) => {
                  setSearch(value);
                  setMessage("");
                  firstPage();
                }}
              />
            </div>
            <div role="group" aria-label="Filter by order status">
              <DataGridColumnFilter
                column={table.getColumn("state")}
                title="Status"
                options={stateOptions}
              />
            </div>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={reset}>
                Reset filters
              </Button>
            )}
            {!!Object.keys(selection).length && (
              <Button variant="ghost" size="sm" onClick={() => setSelection({})}>
                Clear selection
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  ref={actions}
                  className="sm:ms-auto"
                  variant="outline"
                  aria-label="Exception queue actions"
                >
                  <Ellipsis /> Actions
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-48"
                onCloseAutoFocus={(event) => {
                  if (moving.current) event.preventDefault();
                  moving.current = false;
                }}
              >
                <DropdownMenuItem disabled={!count} onSelect={exportOrders}>
                  <Download />
                  Export CSV
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={refresh}>
                  <RefreshCw />
                  Refresh
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    moving.current = true;
                    setSettings(actions.current);
                  }}
                >
                  <Settings />
                  View settings
                </DropdownMenuItem>
                {selected.length > 0 && (
                  <>
                    <DropdownMenuSeparator />
                    {(["Notify", "Escalate"] as const).map((action) => (
                      <DropdownMenuItem
                        key={action}
                        onSelect={() => {
                          moving.current = true;
                          setView({ action, anchor: actions.current, rows: selected });
                        }}
                      >
                        {action} selected ({selected.length})
                      </DropdownMenuItem>
                    ))}
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          {message && (
            <p className="border-b px-4 py-2 text-xs text-muted-foreground" role="status">
              {message}
            </p>
          )}
          <NativeTable />
        </FramePanel>
        <NativePager />
        {view && <OrderDetails view={view} close={() => setView(null)} onAction={save} />}
        {settings && (
          <DashboardDialog
            title="View settings"
            description="Configure the exception queue for this preview."
            onClose={() => setSettings(null)}
            returnTo={settings}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>Row density</span>
              <Choice
                label="Row density"
                options={["Compact", "Comfortable", "Spacious"]}
                value={density}
                onChange={setDensity}
              />
            </div>
            <NativeColumns table={table} label="Visible columns" />
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setDensity("Comfortable");
                  table.resetColumnVisibility();
                  table.resetColumnSizing();
                  table.resetColumnPinning();
                  table.resetColumnOrder();
                  setSorting([{ id: "value", desc: true }]);
                }}
              >
                Restore defaults
              </Button>
              <Button onClick={() => setSettings(null)}>Done</Button>
            </DialogFooter>
          </DashboardDialog>
        )}
      </Frame>
    </NativeGrid>
  );
}
