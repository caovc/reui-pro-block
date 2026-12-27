import { useState, type ReactNode } from "react";
import { Funnel, FunnelX, Settings2, User } from "lucide-react";
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header";
import { DataGridColumnVisibility } from "@/components/reui/data-grid/data-grid-column-visibility";
import {
  DataGridTableRowSelect,
  DataGridTableRowSelectAll,
} from "@/components/reui/data-grid/data-grid-table";
import {
  Frame,
  FrameHeader,
  FrameDescription,
  FrameTitle,
  FramePanel,
} from "@/components/reui/frame";
import { Filters } from "@/components/reui/filters/filters";
import type { FilterField } from "@/components/reui/filters/filters-types";
import { createFilterQuery } from "@/components/reui/filters/filters-query";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DomainGridSurface, useDomainGrid, type DomainColumn } from "./grid-advanced-model-grid";
import { DirectoryName } from "./members-controls";
import { matchesDirectory, type Person, type DirectoryEntry } from "./members-people-model";
import type { useDirectory } from "./members-state";
import "../reference.css";

// Both directories use the real ReUI table and selection atoms, as in the
// free c-data-grid-1/3 examples. Only domain columns and row actions differ.
export function DirectoryGrid<T extends Person>({
  contacts = false,
  summary,
  action,
  state,
  columns,
  fields,
  entry,
  menu,
  view,
  bulk,
}: {
  contacts?: boolean;
  summary: [string, string];
  action: ReactNode;
  state: ReturnType<typeof useDirectory<T>>;
  columns: DomainColumn<T>[];
  fields: FilterField[];
  entry: (row: T) => DirectoryEntry;
  menu: (row: T) => ReactNode;
  view: (row: T, from: HTMLElement | null) => void;
  bulk: ReactNode;
}) {
  const [hidden, hide] = useState<string[]>(contacts ? [] : ["Seat"]);

  const title = contacts ? "Contacts" : "Members";
  const label = contacts ? "CRM contacts directory" : "Members directory data grid";
  const elementId = (person: T) => title + "-person-" + person.id;
  const table = useDomainGrid({
    data: state.rows.filter((row) =>
      matchesDirectory({ ...entry(row), name: row.name, email: row.email }, state.query),
    ),
    columns: [
      {
        id: "select",
        size: 32,
        enableResizing: false,
        enableSorting: false,
        enableHiding: false,
        header: () => <DataGridTableRowSelectAll />,
        cell: ({ row }) => <DataGridTableRowSelect row={row} />,
        meta: { cellClassName: "px-2!", headerClassName: "px-2!" },
      },
      {
        id: "name",
        accessorKey: "name",
        header: contacts
          ? "Name"
          : ({ column }) => <DataGridColumnHeader title="Member" column={column} visibility />,
        size: contacts ? 220 : 226,
        enableHiding: false,
        sortDescFirst: false,
        cell: ({ row }) => (
          <DirectoryName
            id={elementId(row.original)}
            person={row.original}
            view={(from) => view(row.original, from)}
          />
        ),
        meta: { autoSize: !contacts, headerTitle: contacts ? "Name" : "Member" },
      },
      ...columns.map((column): DomainColumn<T> => {
        const title = column.header;
        if (contacts || typeof title !== "string") return column;
        return {
          ...column,
          id: column.id ?? title,
          meta: { ...column.meta, headerTitle: title },
          header: ({ column }) => <DataGridColumnHeader column={column} title={title} visibility />,
        };
      }),
      {
        id: "actions",
        size: 60,
        header: () => null,
        enableHiding: false,
        enableSorting: false,
        enableResizing: false,
        cell: ({ row }) => menu(row.original),
        meta: { cellClassName: "text-center" },
      },
    ],
    hidden,
    onHiddenChange: hide,
    sorting: state.sorting,
    onSortingChange: (next) => {
      state.sort(next);
      state.page({ ...state.pagination, pageIndex: 0 });
    },
    selection: state.selection,
    onSelectionChange: state.select,
    pagination: state.pagination,
    onPaginationChange: state.page,
  });
  return (
    <main
      className="reui-reference min-w-0 bg-background px-4 py-12 text-sm text-foreground min-[380px]:px-8"
      aria-label={label}
    >
      <h1 className="sr-only">{label}</h1>
      <Frame className="mx-auto w-full min-w-0 max-w-[76rem]" spacing="sm">
        <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 max-w-full flex-1 basis-32">
            <FrameTitle>{title}</FrameTitle>
            <FrameDescription className="mt-0.5 flex items-center gap-1.5 text-xs">
              <span>{summary[0]}</span>
              <span aria-hidden className="size-1 shrink-0 rounded-full bg-muted-foreground/40" />
              <span>{summary[1]}</span>
            </FrameDescription>
          </div>
          {action}
        </FrameHeader>
        <FramePanel className="min-w-0 p-0">
          <DomainGridSurface
            table={table}
            scrollArea="horizontal"
            layout={{
              dense: !contacts,
              columnsResizable: !contacts,
              columnsMovable: !contacts,
              columnsVisibility: !contacts,
            }}
            paginationControls={{ sizes: [5, 10, 20, 50, 100], className: "max-sm:py-4 sm:py-1.5" }}
            onRowClick={(person) => view(person, document.getElementById(elementId(person)))}
            className="[&_th]:text-sm [&_tbody_td]:py-1.5"
            renderFrame={(content, table) => (
              <>
                <div
                  className={cn(
                    "flex min-w-0 flex-wrap items-center justify-between gap-2 border-b px-3",
                    contacts ? "py-1.5" : "py-2.5",
                  )}
                >
                  <Filters
                    fields={[
                      {
                        id: "name",
                        label: contacts ? "Name" : "Member",
                        icon: <User />,
                        type: "text",
                        placeholder: contacts ? "Search contacts..." : "Search...",
                      },
                      ...fields,
                    ]}
                    query={state.query}
                    onQueryChange={state.filter}
                    className="min-w-0 max-w-full [&_[role=toolbar]]:max-w-full [&_[data-slot=filter-chip]]:max-w-full [&_[data-slot=filter-chip]>button:not(:last-child)]:min-w-0 [&_[data-slot=filter-chip]>button:not(:last-child)]:overflow-hidden [&_[data-slot=filter-chip]>button:not(:last-child)]:whitespace-nowrap max-[380px]:[&_[data-slot=filter-chip]>*:not(:last-child)]:px-1.5 max-[380px]:[&_[data-slot=filter-chip]>*:not(:last-child)]:text-xs"
                    trigger={
                      <Button variant="outline">
                        <Funnel />
                        Filters
                      </Button>
                    }
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    {!!state.query.rules.length && (
                      <Button variant="outline" onClick={() => state.filter(createFilterQuery())}>
                        <FunnelX />
                        Clear
                      </Button>
                    )}
                    {!contacts && (
                      <DataGridColumnVisibility
                        table={table}
                        trigger={
                          <Button variant="outline">
                            <Settings2 />
                            View settings
                          </Button>
                        }
                      />
                    )}
                  </div>
                </div>
                {state.selected.length > 0 && (
                  <div
                    role="group"
                    aria-label="Selection actions"
                    className="flex flex-wrap items-center gap-2 border-b bg-muted/40 px-3 py-1.5"
                  >
                    {bulk}
                  </div>
                )}
                {content}
              </>
            )}
          />
        </FramePanel>
      </Frame>
    </main>
  );
}
