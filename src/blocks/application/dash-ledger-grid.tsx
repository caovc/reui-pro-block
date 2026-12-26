// Use ReUI c-data-grid-1 with the shared native Table and Pager. These two
// ledgers sort directly from the column headers and have no column menus.
import { useTable, type PaginationState, type SortingState } from "@tanstack/react-table";
import { useState, type ReactNode } from "react";
import { DataGrid, dataGridFeatures } from "@/components/reui/data-grid/data-grid";
import type { LedgerColumn } from "./dash-ledger-fields";
import {
  Frame,
  FrameHeader,
  FrameTitle,
  FrameDescription,
  FramePanel,
} from "@/components/reui/frame";
import { NativePager, NativeTable } from "../data/grid-base-engine";
import { GridSearch } from "../data/grid-advanced-shared";

type Props<T extends { id: string }> = {
  title: string;
  description: string;
  data: T[];
  initialSort: keyof T & string;
  columns: LedgerColumn<T>[];
  search: string;
  searchLabel: string;
  onSearch: (value: string) => void;
  toolbar: ReactNode;
  orders?: boolean;
};

export function LedgerGrid<T extends { id: string }>({
  data,
  title,
  description,
  initialSort,
  columns,
  search,
  searchLabel,
  onSearch,
  toolbar,
  orders,
}: Props<T>) {
  const [sorting, setSorting] = useState<SortingState>([{ id: initialSort, desc: true }]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: orders ? 5 : 8,
  });
  const table = useTable({
    features: dataGridFeatures,
    columns,
    data,
    getRowId: (record) => record.id,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    autoResetPageIndex: true,
  });
  return (
    <Frame role="region" aria-label={title} className="min-w-0">
      <FrameHeader className="gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div>
          <FrameTitle>{title}</FrameTitle>
          <FrameDescription>{description}</FrameDescription>
        </div>
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="min-w-0 sm:w-64">
            <GridSearch
              label={searchLabel}
              placeholder={searchLabel}
              value={search}
              onChange={onSearch}
            />
          </div>
          {toolbar}
        </div>
      </FrameHeader>
      <DataGrid
        table={table}
        recordCount={data.length}
        emptyMessage={orders ? "No matching orders." : "No matching royalties."}
        tableLayout={{
          rowBorder: true,
          headerBorder: orders,
          columnsMovable: false,
          columnsPinnable: false,
          columnsVisibility: false,
          width: "auto",
        }}
        tableClassNames={{
          base: orders
            ? "min-w-[64rem] text-sm [&_td]:px-4 [&_td]:py-3 [&_th]:h-8 [&_th]:px-4"
            : "min-w-[51rem] text-sm [&_td]:px-4 [&_td]:py-2 [&_th]:h-10 [&_th]:px-4",
        }}
      >
        <FramePanel className="min-w-0 p-0">
          <NativeTable />
          {!orders && <NativePager />}
        </FramePanel>
        {orders && <NativePager noun="orders" />}
      </DataGrid>
    </Frame>
  );
}
