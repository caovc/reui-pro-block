import { useImperativeHandle, useMemo, type ReactNode, type Ref } from "react";
import { useTable, type ColumnDef } from "@tanstack/react-table";
import {
  DataGrid,
  dataGridFeatures,
  type DataGridFeatures,
} from "@/components/reui/data-grid/data-grid";
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table";
import { DataGridPagination } from "@/components/reui/data-grid/data-grid-pagination";
import { DataGridColumnVisibility } from "@/components/reui/data-grid/data-grid-column-visibility";
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header";
import { DataGridScrollArea } from "@/components/reui/data-grid/data-grid-scroll-area";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { SlidersHorizontal, MoreHorizontal } from "lucide-react";
export function BusinessGrid<Row extends ReactNode[]>({
  headers,
  rows,
  rowsForExport,
  getRowActionRef,
  pageSize,
  selectable = false,
  settings = false,
  onRow,
  className = "",
  toolbar,
}: {
  headers: string[];
  rows: Row[];
  rowsForExport?: Ref<() => Row[]>;
  getRowActionRef?: (row: Row) => Ref<HTMLButtonElement> | undefined;
  pageSize?: number;
  selectable?: boolean;
  settings?: boolean;
  onRow?: (i: number) => void;
  className?: string;
  toolbar?: ReactNode;
}) {
  type GridRecord = { id: string; cells: Row };
  const data = useMemo(() => rows.map((cells, i) => ({ id: String(i), cells })), [rows]);
  const columns = useMemo<ColumnDef<DataGridFeatures, GridRecord>[]>(
    () => [
      ...(selectable
        ? [
            {
              id: "select",
              size: 40,
              header: () => null,
              cell: ({
                row,
              }: {
                row: {
                  id: string;
                  getIsSelected: () => boolean;
                  toggleSelected: (v: boolean) => void;
                };
              }) => (
                <Checkbox
                  aria-label={"Select row " + (Number(row.id) + 1)}
                  checked={row.getIsSelected()}
                  onCheckedChange={(v) => row.toggleSelected(!!v)}
                />
              ),
            },
          ]
        : []),
      ...headers.map((title, i) => ({
        id: "c" + i,
        accessorFn: (r: GridRecord) => (typeof r.cells[i] === "string" ? r.cells[i] : ""),
        header: ({
          column,
        }: Parameters<
          Exclude<ColumnDef<DataGridFeatures, GridRecord>["header"], string | undefined>
        >[0]) => <DataGridColumnHeader column={column} title={title} />,
        cell: ({ row }: { row: { original: GridRecord } }) => row.original.cells[i],
        meta: { headerTitle: title },
      })),
      ...(onRow
        ? [
            {
              id: "actions",
              header: "",
              size: 40,
              cell: ({ row }: { row: { original: GridRecord } }) => (
                <Button
                  ref={getRowActionRef?.(row.original.cells)}
                  variant="ghost"
                  size="icon-sm"
                  aria-label={"Open record " + (Number(row.original.id) + 1)}
                  onClick={() => onRow(Number(row.original.id))}
                >
                  <MoreHorizontal />
                </Button>
              ),
            },
          ]
        : []),
    ],
    [getRowActionRef, headers, onRow, selectable],
  );
  const table = useTable({
    features: dataGridFeatures,
    data,
    columns,
    getRowId: (r) => r.id,
    initialState: { pagination: { pageIndex: 0, pageSize: pageSize ?? 100 } },
    manualPagination: !pageSize,
  });
  useImperativeHandle(
    rowsForExport,
    () => () => table.getSortedRowModel().rows.map((row) => row.original.cells),
    [table],
  );
  return (
    <DataGrid
      table={table}
      recordCount={data.length}
      tableLayout={{ rowBorder: true, headerBorder: true, headerBackground: false, width: "auto" }}
      tableClassNames={{ base: "bt-official-grid " + className, bodyRow: "h-14" }}
    >
      <div className="bt-grid-toolbar">
        {toolbar}
        {settings && (
          <DataGridColumnVisibility
            table={table}
            trigger={
              <Button variant="outline">
                <SlidersHorizontal />
                View Settings
              </Button>
            }
          />
        )}
      </div>
      <DataGridScrollArea>
        <DataGridTable />
      </DataGridScrollArea>
      {pageSize && <DataGridPagination sizes={[5, 8, 10, 20]} className="bt-official-pagination" />}
    </DataGrid>
  );
}
