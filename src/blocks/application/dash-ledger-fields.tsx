import type { ColumnDef } from "@tanstack/react-table";
import type { ReactNode } from "react";
import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid";
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header";

export type LedgerColumn<T extends object> = ColumnDef<DataGridFeatures, T>;

export function ledgerField<T extends object>(
  id: keyof T & string,
  title: string,
  size: number,
  render: (record: T) => ReactNode,
): LedgerColumn<T> {
  return {
    id,
    size,
    accessorFn: (record) => record[id],
    meta: { headerTitle: title },
    header: ({ column }) => <DataGridColumnHeader title={title} column={column} />,
    cell: ({ row }) => render(row.original),
  };
}
