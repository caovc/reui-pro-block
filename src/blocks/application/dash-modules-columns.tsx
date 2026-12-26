import type { ColumnDef } from "@tanstack/react-table";
import { CalendarDays } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid";
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header";
import { ModuleProgress, ModuleCommands, type CommandHandler } from "./dash-modules-actions";
import { cn } from "@/lib/utils";
import { HistoryAvatar } from "./history-shared";
import { progress, windowDates, type ProjectModule } from "./dash-modules-model";

const badgeStyle = {
  "In Progress": { dot: "bg-warning", label: "text-amber-800 dark:text-amber-400" },
  Planned: { dot: "bg-info", label: "text-violet-700 dark:text-violet-300" },
  Backlog: { dot: "bg-muted-foreground/50", label: "text-muted-foreground" },
};

export function moduleColumns(run: CommandHandler): ColumnDef<DataGridFeatures, ProjectModule>[] {
  return [
    {
      id: "progress",
      accessorFn: progress,
      size: 220,
      enableGlobalFilter: false,
      header: ({ column }) => <DataGridColumnHeader column={column} title="Progress" />,
      cell: ({ row }) => <ModuleProgress item={row.original} />,
    },
    {
      id: "name",
      accessorKey: "name",
      size: 318,
      enableGlobalFilter: true,
      enableHiding: false,
      header: ({ column }) => <DataGridColumnHeader column={column} title="Module" />,
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="min-w-0 max-w-[22rem]">
            <button
              type="button"
              className="block max-w-full truncate rounded-sm font-medium hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              onClick={(event) => run({ item, kind: "open", anchor: event.currentTarget })}
            >
              {item.name}
            </button>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              {item.kind}
              <span aria-hidden="true">·</span>
              <HistoryAvatar name={item.owner} className="size-4" />
              {item.owner}
              <span aria-hidden="true">·</span>
              <span className="truncate font-mono" title={item.domain}>
                {item.domain}
              </span>
            </p>
          </div>
        );
      },
    },
    {
      id: "start",
      accessorKey: "start",
      size: 186,
      enableGlobalFilter: false,
      header: ({ column }) => <DataGridColumnHeader column={column} title="Window" />,
      cell: ({ row }) => (
        <>
          <p className="font-medium">{windowDates(row.original)}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="size-3.5" />
            {row.original.days}-day window
          </p>
        </>
      ),
    },
    {
      id: "status",
      accessorKey: "status",
      size: 138,
      enableGlobalFilter: false,
      header: ({ column }) => <DataGridColumnHeader column={column} title="Status" />,
      filterFn: (row, _id, filters) =>
        !Array.isArray(filters) || !filters.length || filters.includes(row.original.status),
      cell: ({ row }) => {
        const { status } = row.original;
        const style = badgeStyle[status];
        return (
          <Badge variant="outline" size="sm" className={cn("gap-1 font-normal", style.label)}>
            <span className={cn("size-1.5 rounded-full", style.dot)} />
            {status}
          </Badge>
        );
      },
    },
    {
      id: "_actions",
      header: "Actions",
      size: 114,
      enableHiding: false,
      enableSorting: false,
      enableGlobalFilter: false,
      cell: ({ row }) => <ModuleCommands item={row.original} run={run} />,
    },
  ];
}
