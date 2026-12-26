// The timesheet uses ReUI DataGrid, Frame, c-progress-2 and c-calendar-24.
// Calendar selection is anchored to the chosen week and normalized to Monday.
import { useMemo, useState } from "react";
import { useTable, type ColumnDef } from "@tanstack/react-table";
import { addWeeks } from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from "lucide-react";
import { dataGridFeatures, type DataGridFeatures } from "@/components/reui/data-grid/data-grid";
import {
  Frame,
  FrameHeader,
  FrameTitle,
  FrameDescription,
  FramePanel,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Progress } from "@/components/ui/template-progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { Choice, GridSearch } from "../data/grid-advanced-shared";
import { Identity } from "../data/grid-base-common";
import { NativeGrid, NativePager, NativeTable } from "../data/grid-base-engine";
import LogEditor, { type LogView } from "./dash-worklog-editor";
import {
  billing,
  duration,
  emptyFilters,
  monday,
  targets,
  teams,
  weekText,
  workMatches,
  type Entry,
  type WeekDay,
  type WeekRow,
  type WorkFilters,
} from "./dash-worklog-model";

function WeekSelector({ week, change }: { week: Date; change: (week: Date) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <ButtonGroup aria-label="Week navigation" className="max-w-full lg:ms-auto">
      <Button
        size="icon-sm"
        variant="outline"
        aria-label="Previous week"
        onClick={() => change(addWeeks(week, -1))}
      >
        <ChevronLeft />
      </Button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button size="sm" variant="outline" className="w-42 justify-between font-normal">
            {weekText(week)}
            <CalendarDays className="size-3.5 text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent aria-label="Choose week" className="w-auto p-0">
          <Calendar
            mode="single"
            selected={week}
            defaultMonth={week}
            weekStartsOn={1}
            onSelect={(date) => {
              if (date) change(monday(date));
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      <Button
        size="icon-sm"
        variant="outline"
        aria-label="Next week"
        onClick={() => change(addWeeks(week, 1))}
      >
        <ChevronRight />
      </Button>
    </ButtonGroup>
  );
}

const tones = {
  Client: "**:data-[slot=progress-indicator]:bg-success",
  Internal: "**:data-[slot=progress-indicator]:bg-info",
  Support: "**:data-[slot=progress-indicator]:bg-warning",
};

function DayCell({
  person,
  date,
  day,
  onEdit,
}: {
  person: WeekRow;
  date: WeekDay;
  day: number;
  onEdit: (view: LogView) => void;
}) {
  const entry = person.entries[day];
  const hours = duration(entry?.minutes ?? 0);
  const description = entry
    ? hours + " logged as " + entry.kind.toLowerCase() + ". " + entry.note
    : day > 4
      ? "No weekend hours were logged for this day."
      : "No hours were logged for this day.";
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={date.label + ": " + description}
          className="mx-auto grid w-full min-w-20 place-items-center gap-0.5 rounded-md py-0.5 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          onClick={(event) => onEdit({ person, day, anchor: event.currentTarget, fromCell: true })}
        >
          <span className={entry ? "font-medium tabular-nums" : "text-muted-foreground"}>
            {hours}
          </span>
          <Progress
            aria-hidden="true"
            value={Math.min(100, ((entry?.minutes ?? 0) / 480) * 100)}
            className={cn("w-14", entry && tones[entry.kind])}
          />
          <span className="text-[11px] text-muted-foreground">{entry?.kind ?? "Off"}</span>
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-60 wrap-anywhere">
        {person.name} · {date.title}
        <br />
        {description}
      </TooltipContent>
    </Tooltip>
  );
}

function workColumns(
  days: WeekDay[],
  edit: (view: LogView) => void,
): ColumnDef<DataGridFeatures, WeekRow>[] {
  return [
    {
      id: "person",
      header: "People",
      size: 245,
      cell: ({ row }) => <Identity name={row.original.name} detail={row.original.role} />,
    },
    ...days.map<ColumnDef<DataGridFeatures, WeekRow>>((date, day) => ({
      id: date.key,
      header: date.title,
      size: 113,
      meta: { headerClassName: "text-center", cellClassName: "text-center" },
      cell: ({ row }) => <DayCell person={row.original} date={date} day={day} onEdit={edit} />,
    })),
    {
      id: "total",
      header: "Total",
      size: 120,
      meta: { headerClassName: "text-right", cellClassName: "text-right" },
      cell: ({ row }) => {
        const item = row.original;
        const onTrack = item.targetBand !== "Under target";
        const Icon = onTrack ? TrendingUp : TrendingDown;
        return (
          <div
            className="min-w-20 text-right tabular-nums"
            title={"Weekly target · " + item.target + "h"}
          >
            <p className="font-medium">{duration(item.minutes)}</p>
            <p
              className={cn(
                "mt-1 flex items-center justify-end gap-1 text-xs",
                onTrack
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-amber-700 dark:text-amber-400",
              )}
            >
              <Icon className="size-3" />
              {item.percent}%
            </p>
          </div>
        );
      },
    },
  ];
}

export default function WorklogGrid({
  week,
  days,
  rows,
  onWeek,
  onSave,
  expanded,
  filters,
  onFilter,
}: {
  week: Date;
  days: WeekDay[];
  rows: WeekRow[];
  expanded: boolean;
  onWeek: (date: Date) => void;
  onSave: (person: WeekRow, day: WeekDay, entry: Entry) => void;
  filters: WorkFilters;
  onFilter: (next: WorkFilters) => void;
}) {
  const [view, setView] = useState<LogView | null>(null);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: expanded ? 10 : 5 });
  const data = useMemo(() => rows.filter((row) => workMatches(row, filters)), [rows, filters]);
  const columns = useMemo(() => workColumns(days, setView), [days]);
  const table = useTable({
    features: dataGridFeatures,
    data,
    columns,
    getRowId: (row) => String(row.id),
    state: { pagination },
    onPaginationChange: setPagination,
    autoResetPageIndex: false,
    enableSorting: false,
    enableHiding: false,
  });
  function filter(next: Partial<WorkFilters>) {
    onFilter({ ...filters, ...next });
    table.setPageIndex(0);
  }
  function create(anchor: HTMLElement) {
    const person = table.getRowModel().rows[0]?.original ?? rows[0];
    const day = person.entries.findIndex((entry) => !entry);
    setView({ person, day: Math.max(0, day), anchor });
  }
  const filtered = Object.keys(emptyFilters).some(
    (key) => filters[key as keyof WorkFilters] !== emptyFilters[key as keyof WorkFilters],
  );
  return (
    <NativeGrid
      table={table}
      cellBorder
      className="min-w-[70rem] [&_td]:px-2 [&_td]:py-1 [&_th]:px-2 [&_th]:text-xs [&_th]:font-normal [&_tbody_tr]:h-[66px] [&_td:first-child]:min-w-60"
    >
      <Frame className="min-w-0">
        <FrameHeader className="gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <FrameTitle>Worklogs</FrameTitle>
            <FrameDescription>Weekly client delivery hours</FrameDescription>
          </div>
          <Button
            size="sm"
            className="w-full md:w-auto"
            onClick={(event) => create(event.currentTarget)}
          >
            New Log
          </Button>
        </FrameHeader>
        <FramePanel className="min-w-0 p-0">
          <div className="flex min-w-0 flex-wrap items-center gap-2 border-b px-4 py-2">
            <div className="flex w-full min-w-0 sm:w-48">
              <GridSearch
                label="Search people by name or role"
                value={filters.query}
                onChange={(query) => filter({ query })}
                placeholder="Search people..."
              />
            </div>
            <Choice
              label="People"
              value={filters.team}
              options={teams}
              onChange={(team) => filter({ team })}
              className="w-45"
            />
            <Choice
              label="Tracked time"
              value={filters.target}
              options={targets}
              onChange={(target) => filter({ target })}
              className="w-45"
            />
            <Choice
              label="Billable status"
              value={filters.billing}
              options={billing}
              onChange={(billing) => filter({ billing })}
              className="w-45"
            />
            <WeekSelector
              week={week}
              change={(day) => {
                table.setPageIndex(0);
                onWeek(day);
              }}
            />
          </div>
          {filtered && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-1 text-xs text-muted-foreground">
              <span role="status">
                {data.length} of {rows.length} people
              </span>
              {filters.target !== targets[0] && <span>On target is 90–100% of planned hours.</span>}
              {filters.billing !== billing[0] && (
                <span>Mostly billable means at least 75% client or support time.</span>
              )}
              <Button variant="ghost" size="xs" onClick={() => filter(emptyFilters)}>
                Reset filters
              </Button>
            </div>
          )}
          <NativeTable />
          <NativePager />
        </FramePanel>
        {view && (
          <LogEditor
            view={view}
            days={days}
            people={rows}
            onClose={() => setView(null)}
            onSave={(person, date, entry) => {
              onSave(person, date, entry);
              onFilter(emptyFilters);
              table.setPageIndex(
                Math.floor(rows.findIndex((row) => row.id === person.id) / pagination.pageSize),
              );
              setView(null);
            }}
          />
        )}
      </Frame>
    </NativeGrid>
  );
}
