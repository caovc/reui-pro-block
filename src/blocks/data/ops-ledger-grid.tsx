// Based on free ReUI c-data-grid-1, c-data-grid-7 and c-filters-7, MIT (c) Keenthemes.
// Keep one sorted, paged model for tables, cards, selection and export.
import type { ReactNode } from "react";
import { FilterX, Funnel, FunnelPlus, SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { DataGrid } from "@/components/reui/data-grid/data-grid";
import { DataGridColumnVisibility } from "@/components/reui/data-grid/data-grid-column-visibility";
import { DataGridPagination } from "@/components/reui/data-grid/data-grid-pagination";
import { Filters } from "@/components/reui/filters/filters";
import { createFilterQuery } from "@/components/reui/filters/filters-query";
import type { FilterField, FilterQuery } from "@/components/reui/filters/filters-types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DomainTable } from "./grid-advanced-model-grid";

export function LedgerGrid<T extends object>({
  table,
  children,
  empty,
  compact = false,
  dividers = false,
}: {
  table: DomainTable<T>;
  children: ReactNode;
  empty: ReactNode;
  compact?: boolean;
  dividers?: boolean;
}) {
  return (
    <DataGrid
      table={table}
      className="min-w-0"
      recordCount={table.getFilteredRowModel().rows.length}
      emptyMessage={empty}
      tableLayout={{ width: "fixed", dense: compact, headerBorder: true, rowBorder: true }}
      tableClassNames={{
        base: cn(
          "text-sm [&_td]:px-2.5 [&_th]:px-2.5 [&_th_button]:text-sm",
          compact ? "[&_td]:py-0.5" : "[&_td]:py-1.5",
          dividers && "[&_th:not(:first-child,:last-child)]:border-e",
        ),
        headerRow: "h-8",
        bodyRow: compact ? "h-10" : "h-[3.25rem]",
      }}
    >
      {children}
    </DataGrid>
  );
}

export function LedgerPager({ noun = "" }: { noun?: string }) {
  return (
    <DataGridPagination
      sizes={[5, 6, 10, 20, 40]}
      info={"{from} - {to} of {count}" + (noun ? " " + noun : "")}
      className="px-3 py-2 sm:py-2.5"
      previousPageLabel="Go to previous page"
      nextPageLabel="Go to next page"
    />
  );
}

export function LedgerColumns<T extends object>({ table }: { table: DomainTable<T> }) {
  const count = table.getVisibleLeafColumns().filter((column) => column.getCanHide()).length;
  return (
    <DataGridColumnVisibility
      table={table}
      trigger={
        <Button variant="outline" size="sm" aria-label="View settings">
          <SlidersHorizontal /> View Settings{" "}
          <Badge radius="full" variant="outline">
            {count}
          </Badge>
        </Button>
      }
    />
  );
}

export function LedgerFilters({
  query,
  update,
  fields,
  children,
  label = "Ledger filters",
  compact = false,
  clear = true,
}: {
  query: FilterQuery;
  update: (next: FilterQuery) => void;
  fields: FilterField[];
  children?: ReactNode;
  label?: string;
  compact?: boolean;
  clear?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-wrap items-center gap-2 border-b px-3 py-2.5",
        compact && "bg-muted/40 md:px-4",
      )}
    >
      <Filters
        className="min-w-0 max-w-full [&_[role=toolbar]]:min-w-0 [&_[role=toolbar]]:max-w-full [&_[data-slot=filter-chip]]:max-w-full [&_[data-slot=filter-chip]_button]:truncate max-sm:[&_[data-slot=filter-chip]]:*:px-1.5 max-sm:[&_[data-slot=filter-chip]]:*:text-xs"
        fields={fields}
        query={query}
        onQueryChange={update}
        trigger={
          <Button variant="outline" size={compact ? "icon-xs" : "sm"} aria-label={label}>
            {compact ? (
              <FunnelPlus />
            ) : (
              <>
                <Funnel /> Filters
              </>
            )}
          </Button>
        }
      />
      <div className="flex max-w-full flex-wrap items-center gap-2 sm:ms-auto">
        {clear && query.rules.length > 0 && (
          <Button size="sm" variant="outline" onClick={() => update(createFilterQuery())}>
            {compact ? (
              "Clear all"
            ) : (
              <>
                <FilterX /> Clear
              </>
            )}
          </Button>
        )}
        {children}
      </div>
    </div>
  );
}
