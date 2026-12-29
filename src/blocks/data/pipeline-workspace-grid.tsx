import { useState, type ReactNode } from "react";
import {
  ArrowUpDown,
  Check,
  ChevronRight,
  Copy,
  Ellipsis,
  Lock,
  SquareArrowOutUpRight,
  Trash2,
  X,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { MetricMenu } from "../application/metrics-gauge-menu";
import { FinanceSelect } from "./grid-advanced-finance-controls";
import {
  DomainGridSurface,
  useDomainGrid,
  domainSelectionColumn,
  type DomainColumn,
} from "./grid-advanced-model-grid";
import { invoiceDate, invoiceDaySpan } from "./grid-advanced-invoice-manager-model";
import { Initial } from "./pipeline-common";
import { dollars, salesStages, selectOptions } from "./pipeline-record-model";
import { anchor, accountList, reps, calls, type Opportunity } from "./pipeline-workspace-data";
import {
  abbreviated,
  changeClose,
  clearTask,
  dealsSummary,
  displayLabel,
  pipelineSummary,
  restage,
  splitDeals,
} from "./pipeline-workspace-model";
import { coreColumns, forecastColumns } from "./pipeline-workspace-data";
import type { PipelineState } from "./pipeline-manager";

type Summary = { title: string; rows: Opportunity[]; header: boolean };
type DataRow = { id: string; row?: Opportunity; group?: Summary };
type Column = (typeof coreColumns)[number] | (typeof forecastColumns)[number];
const ink = [
  "bg-sky-500",
  "bg-purple-500",
  "bg-orange-400",
  "bg-blue-600",
  "bg-emerald-500",
  "bg-rose-500",
];
function colorDot(row: Opportunity, by: PipelineState["color"]) {
  return (
    by !== "None" && (
      <span
        className={cn(
          "inline-block size-1.5 shrink-0 rounded-full",
          by === "Stage"
            ? ink[salesStages.indexOf(row.stage)]
            : row.priority === "Hot"
              ? "bg-rose-500"
              : row.priority === "Warm"
                ? "bg-amber-500"
                : "bg-cyan-500",
        )}
      />
    )
  );
}
export function RowMenu({ row, state }: { row: Opportunity; state: PipelineState }) {
  return (
    <MetricMenu
      label={"Actions for " + row.title}
      heading="Deal"
      triggerIcon={Ellipsis}
      items={[
        {
          name: "Open deal",
          icon: SquareArrowOutUpRight,
          dialog: true,
          run: (from) => state.open("view", row, from),
        },
        { name: "Duplicate deal", icon: Copy, run: () => state.clone(row) },
        {
          name: "Mark won",
          icon: Check,
          disabled: row.locked,
          separator: true,
          run: () => state.outcome(row, true),
        },
        { name: "Mark lost", icon: X, disabled: row.locked, run: () => state.outcome(row, false) },
        {
          name: "Clear next step",
          disabled: row.locked || !row.next,
          run: () => state.apply([clearTask(row)]),
        },
        {
          name: "Delete deal",
          icon: Trash2,
          dialog: true,
          separator: true,
          destructive: true,
          disabled: row.locked,
          run: (from) => state.open("delete", row, from),
        },
      ]}
    />
  );
}
function InlineDay({ row, state }: { row: Opportunity; state: PipelineState }) {
  const [open, setOpen] = useState(false);
  const date = parseISO(row.close);
  const slipped = row.original && row.original < row.close;
  return (
    <div className="flex items-center justify-between gap-1">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            aria-label="Close date"
            className={cn(
              "rounded-md px-1 py-1 hover:bg-muted",
              row.close < anchor && "text-destructive",
            )}
          >
            {invoiceDate(row.close)}
          </button>
        </PopoverTrigger>
        <PopoverContent
          className="reui-reference w-auto max-w-[calc(100vw-1rem)] p-0"
          aria-label="Set close date"
        >
          <Calendar
            mode="single"
            required
            defaultMonth={date}
            selected={date}
            disabled={{ before: parseISO(row.opened) }}
            onSelect={(day) => {
              state.apply([changeClose(row, format(day, "yyyy-MM-dd"))]);
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {slipped && (
        <Badge variant="warning-light">+{invoiceDaySpan(row.original, row.close)}d</Badge>
      )}
    </div>
  );
}
function MoneyCell({ value }: { value: number }) {
  return <span className="block text-right tabular-nums">{dollars(value * 100)}</span>;
}
function DealCell({
  column,
  row,
  state,
}: {
  column: Column;
  row: Opportunity;
  state: PipelineState;
}) {
  const financial = dealsSummary([row]);
  switch (column) {
    case "Deal":
      return (
        <button
          className={cn(
            "flex w-full items-center gap-2 truncate text-left font-medium hover:underline",
            state.groupTable !== "None" && "ps-5",
          )}
          aria-label={"Open " + row.title}
          onClick={(e) => state.open("view", row, e.currentTarget)}
        >
          {colorDot(row, state.color)}
          <span className="truncate">{row.title}</span>
          {row.locked && (
            <Lock
              aria-label="Locked by finance"
              className="size-3.5 shrink-0 text-muted-foreground"
            />
          )}
        </button>
      );
    case "Amount":
      return <MoneyCell value={row.amount} />;
    case "Account":
      return row.account;
    case "Close date":
      return row.locked ? (
        <span className="text-muted-foreground">{invoiceDate(row.close)}</span>
      ) : (
        <InlineDay state={state} row={row} />
      );
    case "Owner":
      return row.locked ? (
        <span className="flex items-center gap-2">
          <Initial name={row.owner} className="size-5" />
          {row.owner}
        </span>
      ) : (
        <FinanceSelect
          label="Owner"
          value={row.owner}
          className="w-full border-transparent bg-transparent px-1 shadow-none hover:border-border"
          options={selectOptions(reps)}
          onChange={(owner) => state.apply([{ ...row, owner }])}
        />
      );
    case "Stage":
      return row.locked ? (
        <Badge variant={row.stage === "Closed Won" ? "success-light" : "destructive-light"}>
          {displayLabel(row.stage)}
        </Badge>
      ) : (
        <FinanceSelect
          label="Stage"
          value={row.stage}
          options={salesStages.map((value) => ({ value, label: displayLabel(value) }))}
          onChange={(stage) => state.apply([restage(row, stage)])}
          className="h-6 max-w-full rounded-md px-1.5 text-xs shadow-none"
        />
      );
    case "Forecast":
      return row.locked ? (
        displayLabel(row.stage)
      ) : (
        <FinanceSelect
          label="Forecast"
          value={row.forecast}
          options={selectOptions(calls)}
          onChange={(forecast) => state.apply([{ ...row, forecast }])}
          className="h-6 max-w-full rounded-md px-1.5 text-xs shadow-none"
        />
      );
    case "Confidence":
      return (
        <button
          className="block w-full text-right text-muted-foreground tabular-nums enabled:hover:underline"
          disabled={row.locked}
          aria-label={"Edit confidence for " + row.title}
          onClick={(e) => state.open("edit", row, e.currentTarget)}
        >
          {row.confidence}%
        </button>
      );
    default: {
      const value = financial[metricKey[column]];
      return value ? (
        <MoneyCell value={value} />
      ) : (
        <span className="block text-right text-muted-foreground">—</span>
      );
    }
  }
}
const metricKey = {
  Won: "won",
  Commit: "commit",
  "Best case": "best",
  Pipeline: "pipeline",
} as const;
function groupedCell(column: Column, group: Summary, state: PipelineState): ReactNode {
  const { rows, title, header } = group;
  const summary = pipelineSummary(rows);
  const company = accountList.find(([key]) => key === title);
  if (column === "Deal")
    return (
      <div className="flex items-center gap-2">
        {reps.includes(title) && <Initial name={title} className="size-5" />}
        <span className="truncate font-medium">{displayLabel(title)}</span>
        <span className="text-xs text-muted-foreground">{rows.length}</span>
        {company && (
          <Badge variant="outline">
            {[1, 2, 3, 6].some((i) => accountList[i][0] === title) ? "Customer" : "Prospect"}
          </Badge>
        )}
      </div>
    );
  if (!state.totals) return null;
  switch (column) {
    case "Amount":
      return (
        <span className="block text-right font-medium">
          {header ? dollars(summary.amount * 100) : abbreviated(summary.amount)}{" "}
          <span className="text-muted-foreground">open</span>
        </span>
      );
    case "Close date":
      return header && summary.earliest ? (
        <span className={cn("px-1 font-medium", summary.overdue && "text-destructive")}>
          {invoiceDate(summary.earliest)}
        </span>
      ) : null;
    case "Confidence":
      return <span className="block text-right font-medium">{summary.confidence}%</span>;
    case "Owner": {
      const name = company ? reps[company[3]] : reps.includes(title) ? title : null;
      return name ? (
        <span className="flex items-center gap-2">
          <Initial name={name} className="size-5" />
          {name}
        </span>
      ) : null;
    }
    case "Forecast":
    case "Account":
    case "Stage":
      return null;
    default:
      return <MoneyCell value={dealsSummary(rows)[metricKey[column]]} />;
  }
}
function compare(row: Opportunity, column: Column): string | number {
  switch (column) {
    case "Account":
      return row.account;
    case "Amount":
      return row.amount;
    case "Close date":
      return row.close;
    case "Confidence":
      return row.confidence;
    case "Deal":
      return row.title;
    case "Forecast":
      return row.forecast;
    case "Owner":
      return row.owner;
    case "Stage":
      return salesStages.indexOf(row.stage);
    default:
      return dealsSummary([row])[metricKey[column]];
  }
}
// ReUI uses the column ID in a CSS custom property for resizing.
function columnId(title: string) {
  if (title === "Close date") return "closeDate";
  if (title === "Best case") return "bestCase";
  return title;
}

export function PipelineGrid({ state }: { state: PipelineState }) {
  const [by, sort] = useState<Column>("Close date");
  const [direction, order] = useState(1);
  const [folded, setFolded] = useState<string[]>([]);
  const grouped = splitDeals(state.rows, state.groupTable);
  const data: DataRow[] = [];
  const auto = Boolean(
    state.text || state.flags.length || state.query.rules.length || state.owners.length,
  );
  for (const [title, rows] of Object.entries(grouped)) {
    if (state.groupTable !== "None")
      data.push({ id: "group-" + title, group: { rows, title, header: true } });
    if (
      state.groupTable === "None" ||
      (auto ? !folded.includes(title) : state.expanded.includes(title))
    ) {
      for (const row of rows.sort(
        (a, b) =>
          String(compare(a, by)).localeCompare(String(compare(b, by)), "en", { numeric: true }) *
          direction,
      ))
        data.push({ id: row.id, row });
    }
  }
  if (data.length && state.totals)
    data.push({ id: "totals", group: { title: "All deals", rows: state.rows, header: false } });
  const pick = domainSelectionColumn<DataRow>(({ row }) => row?.title ?? "deal");
  const renderPick = pick.cell;
  pick.cell = (context) => {
    const group = context.row.original.group;
    if (!group) return typeof renderPick === "function" ? renderPick(context) : null;
    if (!group.header) return null;
    const expanded = auto ? !folded.includes(group.title) : state.expanded.includes(group.title);
    return (
      <Button
        aria-expanded={expanded}
        aria-label={(expanded ? "Collapse " : "Expand ") + group.title}
        variant="ghost"
        size="icon-xs"
        onClick={() => {
          if (auto)
            setFolded(
              expanded ? [...folded, group.title] : folded.filter((item) => item !== group.title),
            );
          else
            state.expand(
              expanded
                ? state.expanded.filter((item) => item !== group.title)
                : [...state.expanded, group.title],
            );
        }}
      >
        <ChevronRight className={cn(expanded && "rotate-90")} />
      </Button>
    );
  };
  const fields = state.forecast ? forecastColumns : coreColumns;
  const columns: DomainColumn<DataRow>[] = [
    pick,
    ...fields.map((name): DomainColumn<DataRow> => ({
      id: columnId(name),
      header: () => (
        <button
          className="inline-flex items-center gap-1 hover:text-foreground"
          aria-label={name}
          onClick={() => {
            sort(name);
            order(by === name ? -direction : 1);
          }}
        >
          {name}
          <ArrowUpDown className={cn("size-3", by === name && "text-foreground")} />
        </button>
      ),
      meta: { headerTitle: name, autoSize: name === "Deal", cellClassName: "py-1.5" },
      size:
        name === "Deal"
          ? 260
          : name === "Owner" || name === "Account"
            ? 158
            : name === "Stage" || name === "Close date"
              ? 142
              : name === "Confidence"
                ? 130
                : 122,
      cell: ({ row: { original } }) =>
        original.group ? (
          groupedCell(name, original.group, state)
        ) : original.row ? (
          <DealCell column={name} row={original.row} state={state} />
        ) : null,
    })),
    {
      id: "actions",
      size: 48,
      header: () => null,
      cell: ({ row: { original } }) =>
        original.row ? <RowMenu row={original.row} state={state} /> : null,
    },
  ];
  const table = useDomainGrid({
    data,
    columns,
    canSelect: (record) => !!record.row,
    selection: state.selected,
    onSelectionChange: state.select,
    hidden: state.hidden.map(columnId),
  });
  const picked = state.rows.filter((row) => state.selected.includes(row.id) && !row.locked);
  return (
    <div className="min-w-0">
      {!!state.selected.length && (
        <div
          className="flex flex-wrap items-center gap-2 border-b px-3 py-2 text-xs"
          role="group"
          aria-label="Bulk actions"
        >
          <span>{state.selected.length} selected</span>
          <Button
            size="sm"
            variant="outline"
            disabled={!picked.length}
            onClick={() => {
              state.apply(picked.map((row) => restage(row, "Closed Won")));
              state.select([]);
            }}
          >
            Mark won
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!picked.length}
            onClick={() => {
              state.apply(picked.map((row) => clearTask(row)));
              state.select([]);
            }}
          >
            Clear next step
          </Button>
          <Button size="sm" variant="ghost" onClick={() => state.select([])}>
            Deselect
          </Button>
        </div>
      )}
      <DomainGridSurface
        table={table}
        scrollArea="horizontal"
        layout={{ dense: true, columnsResizable: true }}
        className="rounded-none [&_tbody_tr]:h-[41px] [&_tfoot_td]:font-medium [&_th]:text-sm"
      />
    </div>
  );
}
