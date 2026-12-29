import { activityIcons } from "./pipeline-icons";
import {
  ArrowRight,
  Banknote,
  BriefcaseBusiness,
  Building2,
  CalendarOff,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock,
  Code,
  Factory,
  Hospital,
  Landmark,
  Lock,
  Plus,
  Radio,
  Store,
  TriangleAlert,
  Truck,
  X,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { invoiceDate, invoiceDaySpan } from "./grid-advanced-invoice-manager-model";
import { Initial } from "./pipeline-common";
import { DealLanes } from "./pipeline-lanes";
import { toggle, type PipelineState } from "./pipeline-manager";
import { closed, dollars, salesStages } from "./pipeline-record-model";
import { anchor, accountList, type Opportunity } from "./pipeline-workspace-data";
import {
  abbreviated,
  accountFor,
  displayLabel,
  inQuarter,
  moveVisible,
  moves,
  pipelineSummary,
  signalsFor,
  splitDeals,
  staleDays,
  target,
} from "./pipeline-workspace-model";

const companies = [
  Radio,
  Truck,
  Code,
  Factory,
  Hospital,
  Store,
  Truck,
  Zap,
  BriefcaseBusiness,
  Building2,
  Landmark,
  Hospital,
  Store,
];
const stageTones = [
  "bg-sky-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-blue-600",
  "bg-emerald-500",
  "bg-rose-500",
];
const fills = [
  "text-zinc-500",
  "text-blue-300",
  "text-blue-400",
  "text-blue-600",
  "text-emerald-500",
  "text-rose-500",
  "text-neutral-400",
];
const buckets = [
  "bg-zinc-500",
  "bg-blue-300",
  "bg-blue-400",
  "bg-blue-600",
  "bg-emerald-500",
  "bg-rose-500",
  "bg-neutral-400",
];
function StageBar({ row }: { row: Opportunity }) {
  return (
    <div
      role="meter"
      aria-label="Win probability"
      aria-valuenow={row.confidence}
      aria-valuemin={0}
      aria-valuemax={100}
      className="ms-auto flex items-center gap-0.5 text-muted-foreground"
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 w-2.5 rounded-sm",
            i < Math.round(row.confidence / 20) ? "bg-foreground/70" : "bg-foreground/10",
          )}
        />
      ))}
      <span className="ms-1">{row.confidence}%</span>
    </div>
  );
}
function Action({ row }: { row: Opportunity }) {
  const ended = closed(row.stage);
  const overdue = row.due < anchor;
  const Icon = ended ? CircleCheck : !row.next ? CalendarOff : activityIcons[row.kind];
  return (
    <p
      className={cn(
        "flex min-w-0 items-center gap-1 text-xs",
        ended
          ? "text-muted-foreground"
          : !row.next
            ? "text-amber-600 dark:text-amber-400"
            : overdue && "text-destructive",
      )}
    >
      <Icon
        className={cn(
          "size-3.5 shrink-0",
          !ended && row.next && !overdue && "text-muted-foreground",
        )}
      />
      <span className="truncate">
        {ended ? row.note || displayLabel(row.stage) : row.next || "No next step booked"}
      </span>
      {!ended && row.next && (
        <>
          <span className="text-muted-foreground/40">•</span>
          <span className={cn("shrink-0", !overdue && "text-muted-foreground")}>
            {overdue && "Was due "}
            {invoiceDate(row.due)}
          </span>
          {overdue && <Clock className="size-3 shrink-0" />}
        </>
      )}
    </p>
  );
}
function Deadline({ row }: { row: Opportunity }) {
  const flags = signalsFor(row);
  const ended = closed(row.stage);
  const left = invoiceDaySpan(anchor, row.close);
  return (
    <div className="flex h-5 items-center gap-1 text-xs text-muted-foreground">
      <span
        className={cn(
          "inline-flex min-w-0 items-center gap-1 truncate",
          row.stage === "Closed Won"
            ? "text-emerald-600"
            : row.stage === "Closed Lost" || left < 0
              ? "text-destructive"
              : "",
        )}
      >
        {ended ? (
          row.stage === "Closed Won" ? (
            <>
              <Check className="size-3.5" /> Won
            </>
          ) : (
            <>
              <X className="size-3.5" /> Lost
            </>
          )
        ) : (
          "Closes"
        )}{" "}
        {invoiceDate(row.close)}
        {!ended && left <= 14 && (
          <>
            <span className="text-muted-foreground/50">•</span>
            {left < 0 ? -left + "d overdue" : left ? "in " + left + "d" : "Today"}
          </>
        )}
      </span>
      {flags.includes("Slipped") && (
        <ArrowRight
          aria-label={"Slipped from " + invoiceDate(row.original)}
          className="size-3.5 text-amber-500"
        />
      )}
      {flags.includes("Rotting") && (
        <TriangleAlert
          aria-label={"No activity for " + staleDays(row) + " days"}
          className="size-3.5 text-amber-500"
        />
      )}
      {row.owner === "Unassigned" ? (
        <span
          className="ms-auto size-5 rounded-full border border-dashed"
          aria-label="Unassigned"
        />
      ) : (
        <Initial name={row.owner} className="ms-auto size-5" />
      )}
    </div>
  );
}
function ForecastCard({ row, state }: { row: Opportunity; state: PipelineState }) {
  const company = accountFor(row);
  const Brand = companies[accountList.indexOf(company)] ?? Building2;
  return (
    <div className="space-y-2 rounded-xl border bg-card p-4 text-xs shadow-xs">
      <strong className="block text-base font-semibold tabular-nums">
        {dollars(row.amount * 100)}
      </strong>
      <div className="flex items-center gap-2.5">
        <IconTile size="sm" variant="outline">
          <Brand />
        </IconTile>
        <div className="min-w-0">
          <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
            <span className="truncate">{row.title}</span>
            {row.locked && (
              <Lock
                aria-label="Locked by finance"
                className="size-3.5 shrink-0 text-muted-foreground"
              />
            )}
          </p>
          <p className="truncate text-muted-foreground">
            {row.account} <span className="ms-1 font-mono">{company[1]}</span>
          </p>
        </div>
      </div>
      <div className="flex h-5 items-center gap-1">
        <Badge
          className="h-5 gap-1 px-1 text-xs"
          variant={
            closed(row.stage)
              ? row.stage === "Closed Won"
                ? "success-light"
                : "destructive-light"
              : "outline"
          }
        >
          {state.color !== "None" && (
            <span
              className={cn(
                "size-1.5 rounded-full",
                state.color === "Stage"
                  ? "bg-current/25"
                  : row.priority === "Hot"
                    ? "bg-rose-500"
                    : row.priority === "Warm"
                      ? "bg-amber-500"
                      : "bg-sky-500",
              )}
            />
          )}
          {displayLabel(row.stage)}
        </Badge>
        <StageBar row={row} />
      </div>
      <Deadline row={row} />
      <Action row={row} />
    </div>
  );
}
function TaskCard({ row, state }: { row: Opportunity; state: PipelineState }) {
  const tone =
    state.color === "Stage"
      ? stageTones[salesStages.indexOf(row.stage)]
      : row.priority === "Hot"
        ? "bg-rose-500"
        : row.priority === "Warm"
          ? "bg-amber-500"
          : "bg-sky-500";
  return (
    <div className="space-y-2 rounded-xl border bg-card p-3 text-sm shadow-xs">
      <div className="flex items-center gap-2 font-medium">
        {state.color !== "None" && <span className={cn("size-2 shrink-0 rounded-full", tone)} />}
        <span className="truncate">{row.title}</span>
        {row.locked && (
          <Lock
            aria-label="Locked by finance"
            className="size-3.5 shrink-0 text-muted-foreground"
          />
        )}
      </div>
      <Action row={row} />
      <div className="flex items-center gap-2">
        <Banknote className="size-4 text-muted-foreground" />
        <span className="font-medium">{dollars(row.amount * 100)}</span>
        <Badge
          variant={
            row.priority === "Hot"
              ? "destructive-light"
              : row.priority === "Warm"
                ? "warning-light"
                : "secondary"
          }
        >
          {row.priority}
        </Badge>
        <span className="ms-auto text-xs text-muted-foreground">{row.confidence}%</span>
      </div>
      <Deadline row={row} />
    </div>
  );
}
function Header({
  name,
  items,
  state,
}: {
  name: string;
  items: Opportunity[];
  state: PipelineState;
}) {
  const folded = state.collapsed.includes(name);
  const bucket = state.groupBoard === "Forecast";
  const index = (bucket ? moves : salesStages).findIndex((entry) => entry === name);
  const color = (bucket ? buckets : stageTones)[index] ?? "bg-foreground/40";
  const amount = items.reduce((sum, item) => sum + item.amount, 0);
  const current = state.forecast
    ? items.reduce((sum, item) => sum + (inQuarter(item) ? item.amount : 0), 0)
    : amount;
  const percent = Math.round((current / target) * 100);
  const weighted = pipelineSummary(items).weighted;
  return (
    <div className="space-y-1 px-1">
      <div className={cn("flex items-center gap-1.5", folded && "flex-col-reverse")}>
        <span className={cn("size-2.5 shrink-0 rounded-full", color)} />
        <h3
          className={cn("truncate text-sm font-semibold", folded && "[writing-mode:vertical-rl]")}
        >
          {displayLabel(name)}
        </h3>
        <span className="text-xs text-muted-foreground">{items.length}</span>
        {!state.forecast && (
          <Button
            variant="ghost"
            size="icon-xs"
            aria-expanded={!folded}
            aria-label={(folded ? "Expand " : "Collapse ") + displayLabel(name) + " lane"}
            className={cn(!folded && "ms-auto")}
            onClick={() => state.collapse(toggle(state.collapsed, name))}
          >
            {folded ? <ChevronRight /> : <ChevronLeft />}
          </Button>
        )}
      </div>
      {!folded && state.totals && (
        <>
          <p className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">
              {abbreviated(name === "Omit" ? amount : current)}
            </span>
            {" · "}
            {state.forecast
              ? name === "Omit"
                ? "Outside the call"
                : percent + "% of target"
              : abbreviated(weighted) + " weighted"}
            {state.forecast &&
              current < amount &&
              name !== "Omit" &&
              " · +" + abbreviated(amount - current) + " later"}
          </p>
          {state.forecast && (
            <Progress
              value={Math.min(100, percent)}
              aria-label={displayLabel(name) + " share of target"}
              className={cn(
                "mt-2 h-1.5 bg-foreground/10 [&_[data-slot=progress-indicator]]:bg-current",
                bucket && fills[index],
              )}
            />
          )}
        </>
      )}
    </div>
  );
}
export function PipelineBoard({ state }: { state: PipelineState }) {
  const group = state.groupBoard;
  const lanes = splitDeals(state.rows, group, group === "Stage" || group === "Forecast");
  return (
    <DealLanes
      title={state.forecast ? "Forecast board" : "Deal board"}
      lanes={lanes}
      folded={state.collapsed}
      width="w-[min(17.5rem,88vw)] bg-muted/15 p-1"
      header={(name, items) => <Header name={name} items={items} state={state} />}
      tile={(row) =>
        state.forecast ? (
          <ForecastCard state={state} row={row} />
        ) : (
          <TaskCard state={state} row={row} />
        )
      }
      footer={(name) =>
        name === "Closed Won" || name === "Closed Lost" ? null : (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-full text-muted-foreground"
            aria-label={"Add a deal to " + name}
            onClick={(e) => state.add(e.currentTarget, group, name)}
          >
            <Plus />
            Add deal
          </Button>
        )
      }
      open={(row, trigger) => state.open("view", row, trigger)}
      commit={(after, id, destination, column) => {
        if (column) return;
        const next = moveVisible(state.all, group, after, id);
        if (next === state.all) return;
        if (state.collapsed.includes(destination))
          state.collapse(toggle(state.collapsed, destination));
        state.commit(next, "Moved deal in " + displayLabel(destination) + ".");
      }}
    />
  );
}
