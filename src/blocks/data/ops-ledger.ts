// Free ReUI c-filters-7 keeps the query, rows and pagination in sync. MIT (c) Keenthemes.
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { createFilterQuery, createFilterRule } from "@/components/reui/filters/filters-query";
import type { FilterField, FilterQuery } from "@/components/reui/filters/filters-types";
import { matchesMerchQuery } from "./grid-advanced-merch-review-model";
import { useDomainGrid, type DomainColumn, type SortingState } from "./grid-advanced-model-grid";
export function choiceField(id: string, label: string, options: readonly string[]): FilterField {
  return {
    id,
    label,
    type: "select",
    options: [...new Set(options)].map((value) => ({ value, label: value })),
  };
}

export function searchField(id: string, label: string, icon?: ReactNode): FilterField {
  return {
    id,
    label,
    icon,
    type: "text",
    placeholder: "Search " + label.toLowerCase() + "s...",
    operators: [
      { value: "contains", label: "contains" },
      { value: "not_contains", label: "does not contain" },
      { value: "is", label: "is" },
      { value: "is_not", label: "is not" },
    ],
  };
}

export function initialRule(id: string, operator = "contains", value?: string) {
  return createFilterQuery([
    createFilterRule({ id: "initial-" + id, path: [id], operator, value }),
  ]);
}

export function useLedger<T extends { id: string }>({
  records,
  columns,
  pageSize,
  order,
  initial,
  fields,
}: {
  records: T[];
  columns: DomainColumn<T>[];
  pageSize: number;
  order: SortingState;
  initial: FilterQuery;
  fields: (record: T) => Record<string, string | number>;
}) {
  const [query, setQuery] = useState<FilterQuery>(initial);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize });
  const [sorting, setSorting] = useState(order);
  const [selection, setSelection] = useState<string[]>([]);
  const matching = records.filter((record) => matchesMerchQuery(fields(record), query) !== false);
  const table = useDomainGrid({
    columns,
    data: matching,
    selection,
    onSelectionChange: setSelection,
    pagination,
    onPaginationChange: setPagination,
    sorting,
    onSortingChange: setSorting,
  });
  const rows = table.getSortedRowModel().rows.map((row) => row.original);
  const selected = rows.filter((row) => selection.includes(row.id));
  function resetPage() {
    setPagination((current) => ({ ...current, pageIndex: 0 }));
    setSelection([]);
  }
  function update(next: FilterQuery) {
    setQuery(next);
    resetPage();
  }
  return {
    table,
    rows,
    selected,
    query,
    update,
    resetPage,
    clearSelection: () => setSelection([]),
  };
}

export async function copyLedgerId(id: string) {
  try {
    await navigator.clipboard.writeText(id);
    toast.success("Copied " + id);
  } catch {
    toast.error("Clipboard unavailable. Select the ID in the record details.");
  }
}
