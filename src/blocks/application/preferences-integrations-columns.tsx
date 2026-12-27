import type { ColumnDef } from "@tanstack/react-table";
import { SquarePen } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/reui/badge";
import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid";
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header";
import {
  DataGridTableRowSelect,
  DataGridTableRowSelectAll,
} from "@/components/reui/data-grid/data-grid-table";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { defaultKeys, keyValue } from "./editor-keys-model";
import { AppMark } from "./preferences-apps-mark";
import type { ApiIntegration } from "./preferences-integrations-model";
import { CopyValue } from "./technical-inspector";

type Column = ColumnDef<DataGridFeatures, ApiIntegration>;
type Actions = {
  paused: boolean;
  toggle: (id: number, enabled: boolean) => void;
  edit: (id: number, anchor: HTMLButtonElement) => void;
  announce: (message: string) => void;
};

// Reuse the nonfunctional sample labels from the API keys form.
export function sampleLabel(row: ApiIntegration) {
  return keyValue({ ...defaultKeys[3], environment: "Sample", id: row.id, revision: row.revision });
}

function field(
  id: keyof ApiIntegration | "key",
  title: string,
  size: number,
  render: (row: ApiIntegration) => ReactNode,
): Column {
  return {
    id,
    size,
    accessorFn: (row) => (id === "key" ? sampleLabel(row) : row[id]),
    header: ({ column }) => <DataGridColumnHeader column={column} title={title} visibility />,
    cell: ({ row }) => render(row.original),
    enableHiding: id !== "name",
    meta: { headerTitle: title },
  };
}

export function integrationColumns({ paused, edit, toggle, announce }: Actions): Column[] {
  return [
    {
      id: "_select",
      size: 38,
      minSize: 38,
      enableHiding: false,
      enableSorting: false,
      header: () => <DataGridTableRowSelectAll />,
      cell: ({ row }) => <DataGridTableRowSelect row={row} />,
    },
    field("name", "Integration", 450, (row) => (
      <div className="flex min-w-0 items-center gap-4">
        <AppMark name={row.service} size="plain" />
        <div className="min-w-0">
          <p className="truncate font-medium">{row.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {row.service} · {row.detail}
          </p>
        </div>
      </div>
    )),
    field("key", "API Key", 300, (row) => (
      <div className="flex items-center gap-1">
        <Badge variant="outline" className="font-mono font-normal select-text">
          {sampleLabel(row)}
        </Badge>
        <CopyValue
          label="Copy API key"
          value={sampleLabel(row)}
          onCopy={() => announce("Copied the " + row.name + " demo key.")}
          onCopyError={() => announce("Copy unavailable. Select the demo key manually.")}
        />
      </div>
    )),
    field("calls", "Daily Calls", 140, (row) => row.calls.toLocaleString("en-US")),
    field("enabled", "Status", 110, (row) => (
      <Switch
        aria-label={"Enable " + row.name}
        disabled={paused}
        checked={row.enabled}
        onCheckedChange={(enabled) => toggle(row.id, enabled)}
      />
    )),
    {
      id: "_edit",
      size: 104,
      enableHiding: false,
      enableSorting: false,
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label={"Edit " + row.original.name}
              onClick={(event) => edit(row.original.id, event.currentTarget)}
            >
              <SquarePen />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Edit integration</TooltipContent>
        </Tooltip>
      ),
    },
  ];
}
