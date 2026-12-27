import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { ClipboardList, Download, ReceiptText, ShoppingCart, Undo2 } from "lucide-react";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import type { BlockMeta } from "@/data/types";
import { downloadFile } from "@/lib/download";
import { cn } from "@/lib/utils";
import {
  domainSelectionColumn,
  DomainGridSurface,
  useDomainGrid,
  type DomainColumn,
  type SortingState,
} from "./grid-advanced-model-grid";
import { useReviewHistory } from "./grid-advanced-review-ui";
import { StockSheet, type SheetRequest } from "./stock-actions";
import { StockIdentity } from "./stock-cells";
import { StockMenu, StockToolbar, type StockRequest } from "./stock-controls";
import {
  displayedRows,
  stockCsv,
  stockRows,
  type StockFilters,
  type StockRow,
} from "./stock-metrics";
import { initialStock, healthDate, type StockView } from "./stock-seed";
import { LedgerMetrics, StockSnapshot } from "./stock-summary";

type StockGridProps = {
  block: BlockMeta;
  view: StockView;
  columns: DomainColumn<StockRow>[];
  pageSize: number;
};

function BulkBar({
  view,
  rows,
  request,
  clear,
  exportRows,
}: {
  view: StockView;
  rows: StockRow[];
  request: StockRequest;
  clear: () => void;
  exportRows: (items: StockRow[]) => void;
}) {
  const units = rows.reduce((sum, row) => sum + row.suggested, 0);
  return (
    <div
      role="group"
      aria-label="Selected stock"
      className="flex flex-wrap items-center gap-2 border-b bg-muted/50 px-4 py-3"
    >
      <div className="me-auto">
        <p className="text-sm font-medium">
          {rows.length} {rows.length === 1 ? "SKU" : "SKUs"} selected
        </p>
        <p className="text-xs text-muted-foreground">
          {view === "reorder"
            ? "Raise a purchase order for " +
              units.toLocaleString("en-US") +
              " suggested units in one step."
            : view === "ledger"
              ? "Adjust counts, transfer units, or raise a PO in one step."
              : "Review stock needs for these products."}
        </p>
      </div>
      {view === "ledger" ? (
        <>
          <Button
            size="sm"
            variant="outline"
            onClick={(event) => request("adjust", rows, event.currentTarget)}
          >
            Adjust
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={(event) => request("transfer", rows, event.currentTarget)}
          >
            Transfer
          </Button>
        </>
      ) : (
        <Button size="sm" variant="outline" onClick={() => exportRows(rows)}>
          <Download /> Export
        </Button>
      )}
      <Button
        size="sm"
        onClick={(event) =>
          request(view === "health" ? "planner" : "order", rows, event.currentTarget)
        }
      >
        {view === "health" ? "Plan stock" : "Create PO"}
      </Button>
      <Button size="sm" variant="ghost" onClick={clear}>
        Clear
      </Button>
    </div>
  );
}

export function StockGrid({ block, view, columns, pageSize }: StockGridProps) {
  const ledger = view === "ledger";
  const reorder = view === "reorder";
  const health = view === "health";
  const { value: book, commit, undo, canUndo } = useReviewHistory(() => initialStock(view));
  const [sheet, setSheet] = useState<SheetRequest>();
  const [notice, setNotice] = useState("");
  const [filters, setFilters] = useState<StockFilters>(
    health ? { from: "2025-07-07", to: healthDate } : {},
  );
  const [selection, setSelection] = useState<string[]>([]);
  const [sorting, setSorting] = useState<SortingState>(
    reorder ? [{ id: "deficit", desc: true }] : [],
  );
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize });
  const primary = useRef<HTMLButtonElement>(null);
  const all = useMemo(() => stockRows(book), [book]);
  const rows = useMemo(
    () => (reorder ? all.filter((row) => row.deficit > 0) : all),
    [all, reorder],
  );
  const filtered = useMemo(() => displayedRows(rows, filters), [rows, filters]);
  const request = useCallback<StockRequest>(
    (action, targets, trigger) => setSheet({ action, targets, trigger }),
    [],
  );
  const selected = filtered.filter((row) => selection.includes(row.id));
  const gridColumns = useMemo<DomainColumn<StockRow>[]>(
    () => [
      domainSelectionColumn<StockRow>((row) => row.sku + " at " + row.location),
      {
        id: "name",
        header: health ? "Product Info" : "Product",
        accessorKey: "name",
        size: reorder ? 260 : 240,
        cell: ({ row }) => <StockIdentity view={view} row={row.original} request={request} />,
      },
      ...columns,
      {
        id: "actions",
        size: 56,
        enableSorting: false,
        enableHiding: false,
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => <StockMenu view={view} row={row.original} request={request} />,
      },
    ],
    [columns, health, reorder, request, view],
  );
  const table = useDomainGrid({
    data: filtered,
    columns: gridColumns,
    pagination,
    onPaginationChange: setPagination,
    sorting,
    onSortingChange: (next) => {
      setSorting(next);
      setPagination((old) => ({ ...old, pageIndex: 0 }));
    },
    selection,
    onSelectionChange: setSelection,
  });
  const sorted = table.getSortedRowModel().rows.map((row) => row.original);
  const exportRows = (items: StockRow[]) => {
    downloadFile("stock-" + view + ".csv", stockCsv(items, view), "text/csv;charset=utf-8");
    setNotice("Exported " + items.length + " " + (items.length === 1 ? "row." : "rows."));
  };
  const Icon = health ? ClipboardList : ledger ? ReceiptText : ShoppingCart;
  const toolbar = (
    <StockToolbar
      view={view}
      rows={rows}
      filters={filters}
      onFilter={(next) => {
        setFilters(next);
        setPagination((old) => ({ ...old, pageIndex: 0 }));
        setSelection([]);
        setNotice("");
      }}
    >
      <div className={cn("sm:ms-auto", reorder && "max-sm:w-full")}>
        <Button
          ref={primary}
          disabled={!filtered.length}
          onClick={(event) =>
            request(
              health ? "planner" : "order",
              selected.length ? selected : health ? sorted : sorted.slice(0, 1),
              event.currentTarget,
            )
          }
        >
          <Icon />
          {health ? "Stock Planner" : "Create PO"}
        </Button>
      </div>
    </StockToolbar>
  );

  function renderFrame(content: ReactNode) {
    return (
      <Frame dense className={cn("min-w-0", !reorder && "bg-transparent")}>
        {reorder && (
          <FrameHeader className="min-w-0 flex-row items-center gap-2 py-2 max-[375px]:px-2">
            <div className="me-auto min-w-0">
              <FrameTitle>Reorder Queue</FrameTitle>
              <FrameDescription className="text-xs">
                {filtered.length} {filtered.length === 1 ? "SKU" : "SKUs"} below reorder point
              </FrameDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={!sorted.length}
              onClick={() => exportRows(sorted)}
            >
              <Download />
              Export
            </Button>
          </FrameHeader>
        )}
        <FramePanel className="min-w-0 p-0">
          {toolbar}
          {selected.length > 0 && (
            <BulkBar
              view={view}
              rows={selected}
              request={request}
              clear={() => {
                setSelection([]);
                primary.current?.focus();
              }}
              exportRows={(items) => exportRows(sorted.filter((row) => items.includes(row)))}
            />
          )}
          {content}
        </FramePanel>
      </Frame>
    );
  }
  return (
    <section
      aria-label={block.name}
      className="reui-reference min-h-svh w-full min-w-0 p-4 min-[375px]:p-6 lg:px-10 lg:py-10"
    >
      <h1 className="sr-only">{block.name}</h1>
      <div className="mx-auto grid max-w-7xl min-w-0 grid-cols-1 gap-6">
        <div className="grid min-w-0 gap-4">
          {ledger && <LedgerMetrics rows={rows} drafts={book.drafts} />}
          <StockSnapshot view={view} rows={ledger ? rows : filtered} />
        </div>
        {(notice || canUndo || book.drafts.length > 0) && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border p-3 text-sm">
            <p role="status" className="me-auto min-w-0 wrap-anywhere">
              {notice}
            </p>
            {book.drafts.length > 0 && (
              <Button
                size="sm"
                variant="outline"
                onClick={(event) => request("drafts", [], event.currentTarget)}
              >
                Drafts ({book.drafts.length})
              </Button>
            )}
            {canUndo && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  undo();
                  setSelection([]);
                  setNotice("Last change undone.");
                  primary.current?.focus();
                }}
              >
                <Undo2 />
                Undo
              </Button>
            )}
          </div>
        )}
        <DomainGridSurface
          table={table}
          renderFrame={renderFrame}
          scrollArea="horizontal"
          paginationControls={{ sizes: [pageSize, pageSize * 2, 50], className: "px-4 py-2" }}
          className={cn("[&_thead_th]:h-10", health ? "[&_tbody_td]:py-2" : "[&_tbody_td]:py-1.5")}
        />
      </div>
      {sheet && (
        <StockSheet
          view={view}
          book={book}
          choices={filtered}
          request={sheet}
          fallback={primary}
          close={() => setSheet(undefined)}
          save={(next, message) => {
            commit(() => next);
            setNotice(message);
            setSelection([]);
            setSheet(undefined);
          }}
        />
      )}
    </section>
  );
}
