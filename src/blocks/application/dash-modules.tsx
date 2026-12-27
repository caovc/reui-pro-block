// Native ReUI DataGrid with c-data-grid-1 pagination. Sorting and status facets
// share the same row model as the CSV export, including off-page results.
import {
  useTable,
  type ColumnFiltersState,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
import { ChevronRight, Flag, Package, Undo2 } from "lucide-react";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { dataGridFeatures } from "@/components/reui/data-grid/data-grid";
import { DataGridColumnFilter } from "@/components/reui/data-grid/data-grid-column-filter";
import { Button } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";
import { GridSearch } from "../data/grid-advanced-shared";
import { NativeGrid, NativeTable, NativePager } from "../data/grid-base-engine";
import { exportDashboard } from "./dash-shared-csv";
import { ModuleEditor, ModuleSort, type ModuleCommand } from "./dash-modules-actions";
import { moduleColumns } from "./dash-modules-columns";
import { ModuleHeader, ModuleMetrics } from "./dash-modules-header";
import {
  initialModules,
  moduleMatches,
  moduleReport,
  moduleStatuses,
  newModule,
  type ProjectModule,
} from "./dash-modules-model";

const facets = moduleStatuses.map((value) => ({ label: value, value }));

export default function ModulesDashboard({ block }: { block: BlockMeta }) {
  const [rows, setRows] = useState(initialModules);
  const [archived, setArchived] = useState<number[]>([]);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<ColumnFiltersState>([]);
  const [sort, setSort] = useState<SortingState>([{ id: "name", desc: false }]);
  const [page, setPage] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
  const [view, setView] = useState<ModuleCommand | null>(null);
  const grid = useRef<HTMLElement>(null);
  const firstId = rows[0]?.id;
  const previousFirst = useRef(firstId);
  const top = useRef<HTMLHeadingElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const undo = useRef<HTMLButtonElement>(null);
  const lastArchived = rows.find((row) => row.id === archived.at(-1));
  const active = useMemo(
    () => rows.filter((item) => !archived.includes(item.id)),
    [rows, archived],
  );

  // New and duplicated modules are inserted first. Return keyboard users to
  // the new row without letting the old menu refocus its trigger on exit.
  useLayoutEffect(() => {
    if (previousFirst.current === firstId) return;
    previousFirst.current = firstId;
    grid.current?.querySelector<HTMLButtonElement>(`[data-module-open="${firstId}"]`)?.focus();
  }, [firstId]);

  const first = useCallback(() => setPage((previous) => ({ ...previous, pageIndex: 0 })), []);
  const reset = useCallback(() => {
    setQuery("");
    setFilters([]);
    first();
  }, [first]);
  const add = useCallback(
    (source?: ProjectModule) => {
      setRows((current) => [newModule(current, source), ...current]);
      // Reveal the new row even when previous search or sorting would hide it.
      reset();
      setSort([]);
    },
    [reset],
  );
  const run = useCallback(
    (command: ModuleCommand) => {
      if (command.kind === "favorite") {
        setRows((current) =>
          current.map((item) =>
            item.id === command.item.id ? { ...item, favorite: !item.favorite } : item,
          ),
        );
      } else if (command.kind === "duplicate") add(command.item);
      else setView(command);
    },
    [add],
  );
  const columns = useMemo(() => moduleColumns(run), [run]);
  const table = useTable({
    features: dataGridFeatures,
    data: active,
    columns,
    getRowId: (row) => String(row.id),
    state: { globalFilter: query.trim(), columnFilters: filters, sorting: sort, pagination: page },
    globalFilterFn: (row, _id, text) => moduleMatches(row.original, text),
    getColumnCanGlobalFilter: () => true,
    onColumnFiltersChange: (next) => {
      setFilters(next);
      first();
    },
    onSortingChange: (next) => {
      setSort(next);
      first();
    },
    onPaginationChange: setPage,
    autoResetPageIndex: false,
    enableSortingRemoval: false,
  });
  const sorted = table.getSortedRowModel().rows;
  const focusMetrics = () => {
    top.current?.focus();
    top.current?.parentElement?.scrollIntoView({ block: "start" });
  };
  const focusList = () => heading.current?.focus();
  function archive() {
    if (!view) return;
    setArchived((current) => [...current, view.item.id]);
    if (sorted.length - 1 <= page.pageIndex * page.pageSize && page.pageIndex > 0)
      table.previousPage();
    setView(null);
    requestAnimationFrame(() => undo.current?.focus());
  }
  function save(item: ProjectModule) {
    setRows(rows.map((record) => (record.id === item.id ? item : record)));
    if (view?.item.status !== item.status || view.item.name !== item.name) reset();
    setView(null);
  }
  return (
    <TooltipProvider>
      <section aria-label={block.name} className="reui-reference min-w-0 text-sm">
        <ModuleHeader
          onHome={focusMetrics}
          onList={focusList}
          onExport={
            sorted.length
              ? () =>
                  exportDashboard(
                    "bricklane-modules",
                    moduleReport(sorted.map((row) => row.original)),
                  )
              : undefined
          }
        />
        <div className="mx-auto grid w-full max-w-[70rem] min-w-0 grid-cols-1 gap-9 px-4 py-6 sm:py-8">
          <div className="min-w-0 scroll-mt-16">
            <h1 ref={top} tabIndex={-1} className="sr-only scroll-mt-16">
              Bricklane Operations Dashboard
            </h1>
            <ModuleMetrics />
          </div>
          <NativeGrid
            table={table}
            className="min-w-[62rem] [&_td]:h-16 [&_td]:px-2.5 [&_th]:px-2.5"
          >
            <section ref={grid} className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                <h2
                  className="flex scroll-mt-16 items-center gap-2 rounded-sm font-medium focus-visible:ring-2 focus-visible:ring-ring"
                  tabIndex={-1}
                  ref={heading}
                >
                  <button
                    type="button"
                    className="flex items-center gap-2 font-normal text-muted-foreground hover:text-foreground"
                    onClick={focusMetrics}
                  >
                    <Flag className="size-3.5 fill-warning text-warning" />
                    Bricklane
                  </button>
                  <ChevronRight className="size-3.5 text-muted-foreground" />
                  <Package className="size-4 text-muted-foreground" />
                  Modules
                </h2>
                <div className="flex w-full min-w-0 flex-wrap items-center gap-2 md:w-auto">
                  <div className="flex w-full md:w-48">
                    <GridSearch
                      value={query}
                      label="Search modules"
                      onChange={(next) => {
                        setQuery(next);
                        first();
                      }}
                    />
                  </div>
                  <ModuleSort sorting={sort} change={(next) => table.setSorting(next)} />
                  <DataGridColumnFilter
                    column={table.getColumn("status")}
                    title="Filters"
                    options={facets}
                  />
                  <Button size="sm" onClick={() => add()}>
                    Add Module
                  </Button>
                </div>
              </div>
              {(query || filters.length > 0 || lastArchived) && (
                <div className="flex flex-wrap items-center gap-2 border-b py-1.5 text-xs text-muted-foreground">
                  {(query || filters.length > 0) && (
                    <>
                      <span role="status">
                        {sorted.length} of {active.length} modules
                      </span>
                      <Button size="xs" variant="ghost" onClick={reset}>
                        Reset filters
                      </Button>
                    </>
                  )}
                  {lastArchived && (
                    <>
                      <span className="wrap-anywhere" role="status">
                        {lastArchived.name} archived.
                      </span>
                      <Button
                        ref={undo}
                        size="xs"
                        variant="outline"
                        onClick={() => {
                          setArchived(archived.slice(0, -1));
                          focusList();
                        }}
                      >
                        <Undo2 />
                        Undo
                      </Button>
                    </>
                  )}
                </div>
              )}
              <NativeTable />
              <NativePager noun="modules" />
            </section>
          </NativeGrid>
          {view && (
            <ModuleEditor
              view={view}
              modules={rows}
              close={() => setView(null)}
              save={save}
              onArchive={archive}
              focusList={() => undo.current?.focus()}
            />
          )}
        </div>
      </section>
    </TooltipProvider>
  );
}
