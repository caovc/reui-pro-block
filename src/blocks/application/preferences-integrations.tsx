import {
  useTable,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
} from "@tanstack/react-table";
import { BriefcaseBusiness } from "lucide-react";
import { useMemo, useState } from "react";
import { DataGrid, dataGridFeatures } from "@/components/reui/data-grid/data-grid";
import { DataGridPagination } from "@/components/reui/data-grid/data-grid-pagination";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import type { BlockProps } from "@/data/types";
import { NativeTable } from "../data/grid-base-engine";
import { integrationColumns } from "./preferences-integrations-columns";
import { EditIntegration, PositionDialog } from "./preferences-integrations-dialogs";
import {
  apiRows,
  assignPosition,
  visibleIntegrations,
  type ApiIntegration,
} from "./preferences-integrations-model";

type Panel = { anchor: HTMLButtonElement; row?: ApiIntegration };

// ReUI c-data-grid-1, using its own sorting, visibility, selection,
// horizontal scroll area and pagination controls at every viewport.
export default function ApiIntegrations({ block }: BlockProps) {
  const [rows, setRows] = useState(apiRows);
  const [paused, setPaused] = useState(false);
  const [notice, setNotice] = useState("");
  const [panel, setPanel] = useState<Panel | null>(null);
  const [selection, setSelection] = useState<RowSelectionState>({});
  const [sorting, setSorting] = useState<SortingState>([{ id: "name", desc: false }]);
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
  const data = useMemo(() => visibleIntegrations(rows, paused), [rows, paused]);
  const columns = useMemo(
    () =>
      integrationColumns({
        paused,
        edit: (id, anchor) => setPanel({ anchor, row: rows.find((entry) => entry.id === id) }),
        toggle: (id, enabled) =>
          setRows((current) => current.map((row) => (row.id === id ? { ...row, enabled } : row))),
        announce: setNotice,
      }),
    [paused, rows],
  );
  const table = useTable({
    features: dataGridFeatures,
    data,
    columns,
    getRowId: (entry) => String(entry.id),
    enableRowSelection: true,
    state: { sorting, pagination, rowSelection: selection },
    onRowSelectionChange: setSelection,
    onPaginationChange: setPagination,
    onSortingChange: (next) => {
      setSorting(next);
      setPagination((previous) => ({ ...previous, pageIndex: 0 }));
    },
    autoResetPageIndex: false,
  });
  const selected = rows.filter((row) => selection[String(row.id)]);
  const close = () => setPanel(null);

  return (
    <section aria-label={block.name} className="reui-reference p-4 md:p-12">
      <Frame className="mx-auto max-w-6xl">
        <FrameHeader className="flex-row items-center justify-between gap-3 px-2 py-2.5">
          <div className="min-w-0">
            <FrameTitle>API Integrations</FrameTitle>
            <FrameDescription>
              Manage demo keys, daily traffic and integration status.
            </FrameDescription>
          </div>
          <div className="flex shrink-0 flex-col items-start gap-2 sm:flex-row sm:items-center">
            <FieldLabel className="cursor-pointer font-normal text-muted-foreground">
              <span className="max-sm:sr-only">Pause all</span>
              <Switch
                aria-label="Pause all"
                checked={paused}
                onCheckedChange={(value) => {
                  setPaused(value);
                  setNotice(
                    value ? "All integrations paused." : "Previous integration settings restored.",
                  );
                }}
              />
            </FieldLabel>
            <Button
              aria-label="Positions"
              type="button"
              variant="outline"
              onClick={(event) => setPanel({ anchor: event.currentTarget })}
            >
              <BriefcaseBusiness />
              <span className="hidden sm:inline">Positions</span>
            </Button>
          </div>
        </FrameHeader>
        {(notice || selected.length > 0) && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-2 text-sm">
            <span role="status" className="min-w-0 wrap-anywhere">
              {notice}
            </span>
            {selected.length > 0 && (
              <Button variant="outline" type="button" size="sm" onClick={() => setSelection({})}>
                Clear selection ({selected.length})
              </Button>
            )}
          </div>
        )}
        <DataGrid
          table={table}
          recordCount={data.length}
          tableLayout={{
            rowBorder: true,
            headerBorder: true,
            columnsVisibility: true,
            columnsPinnable: false,
            columnsMovable: false,
            width: "fixed",
          }}
          tableClassNames={{
            base: "min-w-[71rem] text-sm [&_td]:px-2 [&_td]:py-1.5 [&_th]:h-8 [&_th]:px-2 [&_td:first-child]:ps-4 [&_th:first-child]:ps-4",
            headerRow: "h-8",
          }}
        >
          <FramePanel className="min-w-0 p-0">
            <NativeTable />
          </FramePanel>
          <DataGridPagination className="px-2 py-2.5 sm:py-2.5" info="{from} - {to} of {count}" />
        </DataGrid>
      </Frame>
      {panel?.row && (
        <EditIntegration
          row={panel.row}
          rows={rows}
          close={close}
          paused={paused}
          anchor={panel.anchor}
          save={(next) => {
            setRows(rows.map((row) => (row.id === next.id ? next : row)));
            setNotice("Saved " + next.name + ".");
            close();
          }}
        />
      )}
      {panel && !panel.row && (
        <PositionDialog
          anchor={panel.anchor}
          rows={rows}
          selected={selected}
          close={close}
          assign={(owner) => {
            setRows(
              assignPosition(
                rows,
                selected.map((row) => row.id),
                owner,
              ),
            );
            setNotice("Assigned " + selected.length + " to " + owner + ".");
            setSelection({});
            close();
          }}
        />
      )}
    </section>
  );
}
