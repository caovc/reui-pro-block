import { Archive, CalendarDays, Copy, FileText, RotateCcw, Star } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ProgressCircle } from "@/components/reui/progress-circle";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Initials, PeopleMenu } from "./members-controls";
import type { DomainColumn } from "./grid-advanced-model-grid";
import { dealDays, type Deal } from "./overview-pipeline-model";

export function dealColumns({
  open,
  bookmark,
  clone,
  archive,
}: {
  open: (row: Deal, from: HTMLElement) => void;
  bookmark: (row: Deal) => void;
  clone: (row: Deal) => void;
  archive: (row: Deal, from: HTMLElement | null) => void;
}): DomainColumn<Deal>[] {
  return [
    {
      accessorKey: "probability",
      header: "Probability",
      size: 244,
      meta: { cellClassName: "py-2.5" },
      cell: ({ row: { original: row } }) => (
        <div className="flex items-center gap-3">
          <ProgressCircle
            size={36}
            strokeWidth={3}
            value={row.probability}
            aria-hidden
            trackClassName="text-border"
            indicatorClassName={
              row.stage === "Discovery"
                ? "text-sky-500"
                : row.stage === "Proposal"
                  ? "text-orange-400"
                  : "text-emerald-500"
            }
          >
            <span className="text-[9px] font-normal text-muted-foreground">{row.probability}%</span>
          </ProgressCircle>
          <div className="space-y-0.5">
            <p className="font-medium">{row.probability}% probability</p>
            <p className="text-xs text-muted-foreground">
              {row.completed}/{row.steps} steps
            </p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "account",
      header: "Account",
      size: 350,
      meta: { autoSize: true, cellClassName: "py-2.5" },
      cell: ({ row: { original: row } }) => (
        <div className="grid gap-1">
          <span className="max-w-80 truncate font-medium" title={row.account}>
            {row.account}
          </span>
          <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
            <span>{row.motion}</span>·<Initials name={row.owner} className="size-4 text-[9px]" />
            {row.owner}
            <span>·</span>
            <span className="max-w-36 truncate font-mono" title={row.domain}>
              {row.domain}
            </span>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "close",
      header: "Close",
      size: 212,
      cell: ({ row: { original: row } }) => (
        <div className="space-y-1">
          <p className="font-medium">
            {format(parseISO(row.start), "MMM dd")} - {format(parseISO(row.close), "MMM dd")}
          </p>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="size-3.5" />
            {dealDays(row)}-day close window
          </p>
        </div>
      ),
    },
    {
      accessorKey: "stage",
      header: "Stage",
      size: 146,
      cell: ({ row: { original: row } }) => (
        <Badge variant="outline">
          <span
            className={
              "size-1.5 rounded-full " +
              (row.stage === "Discovery"
                ? "bg-sky-500"
                : row.stage === "Proposal"
                  ? "bg-orange-400"
                  : "bg-emerald-500")
            }
          />
          {row.stage}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: () => "Actions",
      enableSorting: false,
      size: 124,
      cell: ({ row: { original: row } }) => (
        <div className="flex items-center justify-end">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={"Open " + row.account}
            onClick={(event) => open(row, event.currentTarget)}
          >
            <FileText />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={(row.favorite ? "Unfavorite " : "Favorite ") + row.account}
            aria-pressed={row.favorite}
            onClick={() => bookmark(row)}
          >
            <Star className={row.favorite ? "fill-amber-400 text-amber-500" : undefined} />
          </Button>
          <PeopleMenu
            label={"More actions for " + row.account}
            actions={[
              { label: "Clone", icon: Copy, run: () => clone(row) },
              {
                label: row.archived ? "Restore" : "Archive",
                icon: row.archived ? RotateCcw : Archive,
                destructive: !row.archived,
                opensPanel: true,
                run: (from) => archive(row, from),
              },
            ]}
          />
        </div>
      ),
    },
  ];
}
