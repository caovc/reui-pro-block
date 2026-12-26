import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  BadgeCheck,
  Bell,
  BellOff,
  CircleCheck,
  CircleX,
  Copy,
  Database,
  Ellipsis,
  FileCode,
  Pencil,
  Plus,
  Trash2,
  TrendingDown,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { BlockMeta } from "@/data/types";
import { STRATA_NOW_MS, strataOwner } from "@/templates/workflow/strata-domain";
import { SLO_DAY_MS } from "@/templates/workflow/strata-slo-engine";
import { BurnPlot, BurnWindowMeter } from "../data/bar-burn-plots";
import { InspectorCode, RecordNavigator } from "./technical-inspector";
import { ObjectiveForm } from "./technical-slo-form";
import {
  burnWindows,
  compactCount,
  duplicateObjective,
  estimateBudget,
  eventUnit,
  indicatorNames,
  initialObjectives,
  measureObjective,
  openSlo,
  thresholdFor,
  utcDay,
  type ObjectiveDraft,
  type ObjectiveRecord,
  type ObjectiveStats,
} from "./technical-slo-model";

const healthLabels = {
  exhausted: ["Exhausted", "destructive-light"],
  "at-risk": ["At risk", "warning-light"],
  healthy: ["Healthy", "success-light"],
  "no-data": ["No data", "outline"],
} as const;

function clock(ms: number) {
  return new Date(ms).toISOString().slice(11, 16) + " UTC";
}

function fraction(numerator: number, denominator: number) {
  const percent = (numerator / denominator) * 100;
  return percent > 0 && percent < 0.1 ? "<0.1%" : Number(percent.toFixed(1)) + "%";
}

function Entry({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 grid-cols-[32%_1fr] gap-2 py-2.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 wrap-anywhere tabular-nums">
        {children}
      </dd>
    </div>
  );
}

function Definition({ values }: { values: ObjectiveDraft }) {
  const owner = strataOwner(values.ownerId);
  const metric = thresholdFor(values.indicator);
  return (
    <section>
      <h4 className="text-sm font-semibold">Definition</h4>
      <dl className="mt-1 divide-y">
        <Entry label="Indicator">
          {indicatorNames[values.indicator]} {metric && "· " + values.threshold + " " + metric.unit}
        </Entry>
        <Entry label="Good event">{values.goodEvent || "Unspecified"}</Entry>
        <Entry label="Service">
          <Database className="size-3.5" />
          {values.serviceId}
        </Entry>
        <Entry label="Owner">
          {owner && (
            <Avatar aria-hidden className="size-5 text-[10px]">
              <AvatarFallback>
                {owner.name
                  .split(" ")
                  .map((piece) => piece[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
          )}
          {owner?.name ?? values.ownerId}
        </Entry>
      </dl>
    </section>
  );
}

function PlotFrame({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <Frame spacing="sm" className="min-w-0">
      <FrameHeader className="flex-row items-center gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg border bg-background shadow-xs">
          <Icon className="size-4" />
        </span>
        <div>
          <FrameTitle>{title}</FrameTitle>
          <FrameDescription>{subtitle}</FrameDescription>
        </div>
      </FrameHeader>
      <FramePanel className="min-w-0">{children}</FramePanel>
    </Frame>
  );
}

function BurnDown({ stats, record }: { stats: ObjectiveStats; record: ObjectiveRecord }) {
  const today = stats.daily.length - 1;
  const [active, setActive] = useState(today);
  const [range, setRange] = useState<[number, number] | null>(null);
  const pointer = useRef<number | null>(null);
  const anchor = useRef<number | null>(null);
  const values = [...stats.remaining, ...stats.forecast];
  const labels = values.map((_, i) => utcDay(STRATA_NOW_MS + (i - today) * SLO_DAY_MS));
  const counted = stats.events.filter((event) => !record.excluded.includes(event.id));
  const incidents = counted.map((event) => stats.daily.findIndex((day) => day.end > event.time));
  const spent = counted.reduce((total, event) => total + event.failures, 0);
  const selected =
    range && stats.daily.slice(range[0], range[1] + 1).reduce((sum, day) => sum + day.bad, 0);
  function select(from: number, to: number) {
    const end = Math.min(today, to);
    setRange([Math.min(from, end), Math.max(from, end)]);
  }
  function reset() {
    anchor.current = null;
    pointer.current = null;
    setRange(null);
  }
  const current = stats.remaining[today];
  return (
    <PlotFrame icon={TrendingDown} title="Burn-Down" subtitle="Budget left, day by day">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-baseline gap-1.5 text-sm text-muted-foreground">
          <strong
            className={
              "text-3xl font-semibold tabular-nums " +
              (current < 0 ? "text-destructive" : "text-foreground")
            }
          >
            {Math.round(Math.abs(current))}%
          </strong>
          {current < 0 ? "over budget" : "left"}
        </p>
        <p className="max-w-64 text-sm text-muted-foreground">
          {counted.length
            ? `${counted.length} incident${counted.length === 1 ? "" : "s"} spent ${fraction(spent, stats.allowedBad)} of the budget.`
            : "Forecast uses the last 3 days of traffic."}
        </p>
      </div>
      <div
        role="group"
        aria-label="Daily error budget"
        aria-description="Use the arrow keys to explore. Hold Shift while using the arrows to total a range of measured days."
        tabIndex={0}
        className="rounded-lg focus-visible:outline-2 focus-visible:outline-ring"
        onKeyDownCapture={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          event.stopPropagation();
          const next = Math.max(
            0,
            Math.min(values.length - 1, active + (event.key === "ArrowLeft" ? -1 : 1)),
          );
          if (event.shiftKey && active <= today && next <= today) {
            anchor.current ??= active;
            select(anchor.current, next);
          } else reset();
          setActive(next);
        }}
      >
        <BurnPlot
          mode="budget"
          label="Error budget and seven-day forecast"
          values={values}
          active={active}
          onActive={setActive}
          timeline={{ labels, today, incidents }}
          even
          selected={range}
          onDragStart={(index) => {
            reset();
            if (index <= today) {
              pointer.current = index;
              select(index, index);
            }
          }}
          onDragMove={(index) => {
            if (pointer.current !== null) select(pointer.current, index);
          }}
          onDragEnd={() => {
            pointer.current = null;
          }}
        />
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <i className="w-4 border-t border-dashed border-current" />
          Even burn
        </span>
        <span className="flex items-center gap-1.5">
          <i className="size-2 rounded-full border border-current" />
          Forecast
        </span>
        {incidents.length > 0 && (
          <span className="flex items-center gap-1.5">
            <i className="size-2 rounded-full border border-destructive ring-2 ring-destructive/20" />
            Incident
          </span>
        )}
      </div>
      <div className="mt-3 flex min-h-8 flex-wrap items-center justify-center gap-2 border-t pt-2 text-xs text-muted-foreground">
        {range && selected !== null ? (
          <>
            <span role="status">
              {labels[range[0]]} – {labels[range[1]]} · {fraction(selected, stats.allowedBad)} spent
            </span>
            <Button type="button" size="xs" variant="outline" onClick={reset}>
              Clear range
            </Button>
          </>
        ) : (
          <>
            <span aria-live="polite" className="sr-only">
              {labels[active]} · {Math.round(values[active])}% remaining
            </span>
            Drag across days or use Shift + Arrow to total spend
          </>
        )}
      </div>
    </PlotFrame>
  );
}

function Overview({ stats, record }: { stats: ObjectiveStats; record: ObjectiveRecord }) {
  const { values } = record;
  const { time } = estimateBudget(values);
  return (
    <>
      {stats.health === "exhausted" && (
        <Alert variant="destructive">
          <CircleX />
          <AlertTitle>Deploy Freeze</AlertTitle>
          <AlertDescription>
            The budget is {Math.abs(Math.round(stats.remainingPct ?? 0))}% over. Releases to{" "}
            {values.serviceId} need SRE approval until it recovers.
          </AlertDescription>
        </Alert>
      )}
      <BurnDown key={values.windowDays} stats={stats} record={record} />
      <section>
        <h4 className="text-sm font-semibold">Budget</h4>
        <dl className="mt-1 divide-y">
          <Entry label="Attainment">
            {stats.observedGoodPct?.toFixed(3)}%{" "}
            <span className="text-muted-foreground">target {values.objectivePct}%</span>
          </Entry>
          <Entry label="Allowance">
            {time}
            <span className="text-muted-foreground">
              or {compactCount.format(stats.allowedBad)} {eventUnit(values)}
            </span>
          </Entry>
          <Entry label="Spent">
            {Math.round((stats.bad / stats.allowedBad) * 100)}%{" "}
            <span className="text-muted-foreground">
              {Math.round(stats.bad).toLocaleString("en-US")} bad {eventUnit(values)}
            </span>
          </Entry>
          <Entry label="Runs out">
            {stats.daysLeft === 0
              ? "Already spent"
              : stats.daysLeft === null
                ? "No recent errors"
                : "In " + stats.daysLeft.toFixed(1) + " days"}
          </Entry>
        </dl>
      </section>
    </>
  );
}

function BurnRate({ stats }: { stats: ObjectiveStats }) {
  const rates = stats.hourly;
  const [active, setActive] = useState(rates.length - 1);
  const peak = Math.max(...rates);
  const times = rates.map(
    (_, index) => STRATA_NOW_MS - ((rates.length - 1 - index) * SLO_DAY_MS) / 24,
  );
  return (
    <div className="space-y-6">
      <PlotFrame icon={Activity} title="Hourly Burn" subtitle="Last 72 hours, log scale">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-muted-foreground">
          <p>
            <strong className="text-3xl font-semibold text-foreground tabular-nums">
              {rates.at(-1)?.toFixed(2)}×
            </strong>{" "}
            last hour
          </p>
          <p>
            Peak {peak.toFixed(2)}× on {utcDay(times[rates.indexOf(peak)])}
          </p>
        </div>
        <div
          role="group"
          aria-label="Hourly burn history"
          tabIndex={0}
          className="rounded-lg focus-visible:outline-2 focus-visible:outline-ring"
          onKeyDownCapture={(event) => {
            if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
            event.preventDefault();
            event.stopPropagation();
            setActive(
              Math.max(
                0,
                Math.min(rates.length - 1, active + (event.key === "ArrowRight" ? 1 : -1)),
              ),
            );
          }}
        >
          <BurnPlot
            mode="rate"
            label="72-hour logarithmic burn rate"
            values={rates}
            active={active}
            onActive={setActive}
            timeline={{ labels: times.map(utcDay), today: rates.length - 1, incidents: [] }}
          />
        </div>
        <p className="text-center text-xs text-muted-foreground tabular-nums" role="status">
          {utcDay(times[active])}, {clock(times[active])} · {rates[active].toFixed(2)}×
        </p>
      </PlotFrame>
      <section>
        <h4 className="text-sm font-semibold">Windows</h4>
        <ul className="mt-2 space-y-2">
          {burnWindows.map(({ label }, i) => (
            <li key={label} className="flex min-w-0 items-center gap-2 text-sm tabular-nums">
              <span className="w-20 text-muted-foreground">{label}</span>
              <BurnWindowMeter label={label} value={Number(stats.rates[i].toFixed(3))} />
              <span className="min-w-14 text-right">{stats.rates[i].toFixed(2)}×</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h4 className="text-sm font-semibold">Alert Rules</h4>
        <ul className="mt-2 divide-y">
          {stats.rules.map((rule) => (
            <li
              key={rule.name}
              className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
            >
              <div className="space-y-1">
                <p className="flex items-center gap-2 font-medium">
                  {rule.name}
                  <Badge variant="outline" size="sm">
                    {rule.action}
                  </Badge>
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {rule.channels} · {rule.long.toFixed(2)}× and {rule.short.toFixed(2)}× vs{" "}
                  {rule.limit}×
                </p>
              </div>
              <Badge
                variant={
                  rule.status === "Firing"
                    ? "destructive-light"
                    : rule.status === "Clear"
                      ? "success-light"
                      : "outline"
                }
              >
                {rule.status}
              </Badge>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">
          An active rule notifies #sre-oncall when both windows exceed the threshold.
        </p>
      </section>
    </div>
  );
}

function Events({
  record,
  stats,
  onChange,
}: {
  record: ObjectiveRecord;
  stats: ObjectiveStats;
  onChange: (excluded: string[]) => void;
}) {
  if (!stats.events.length)
    return <p className="text-sm text-muted-foreground">No incidents in this window.</p>;
  return (
    <>
      <ul className="divide-y">
        {stats.events.map((event) => {
          const counts = !record.excluded.includes(event.id);
          return (
            <li
              key={event.id}
              className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0"
            >
              <div className="min-w-0 space-y-2">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  {event.name}
                  <Badge size="sm" variant="outline">
                    Incident
                  </Badge>
                </p>
                <p className="text-sm text-muted-foreground">
                  {event.failures.toLocaleString("en-US")} failed {eventUnit(record.values)}
                </p>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
                  <code>{event.id}</code>
                  <span>
                    {utcDay(event.time)}, {clock(event.time)}
                  </span>
                  <span>{event.minutes}m</span>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span
                  className={
                    counts ? "font-medium text-destructive" : "text-muted-foreground line-through"
                  }
                >
                  {fraction(event.failures, stats.allowedBad)}
                </span>
                <span className="text-muted-foreground">{counts ? "Counts" : "Excluded"}</span>
                <Switch
                  aria-label={`Count ${event.name} toward the budget`}
                  checked={counts}
                  onCheckedChange={(checked) =>
                    onChange(
                      checked
                        ? record.excluded.filter((id) => id !== event.id)
                        : [...record.excluded, event.id],
                    )
                  }
                />
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-muted-foreground">
        Exclude an incident to remove its failures from this budget. Switch it back on to include
        them again.
      </p>
    </>
  );
}

function CreatedObjective({ onClose }: { onClose: () => void }) {
  const [saved, setSaved] = useState<ObjectiveDraft | null>(null);
  const [editing, setEditing] = useState(false);
  if (!saved || editing) {
    return (
      <div className="space-y-5">
        {!saved && (
          <p className="text-sm text-muted-foreground">Set an objective for a Bricklane service.</p>
        )}
        <ObjectiveForm
          value={saved ?? undefined}
          onSave={(draft) => {
            setSaved(draft);
            setEditing(false);
          }}
          onCancel={saved ? () => setEditing(false) : onClose}
        />
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <Alert variant="success" role="status">
        <CircleCheck />
        <AlertTitle>SLO created</AlertTitle>
        <AlertDescription>Saved in this preview until the panel closes.</AlertDescription>
      </Alert>
      <h3 className="text-lg font-semibold wrap-anywhere">{saved.name}</h3>
      <p className="text-sm">
        {saved.objectivePct}% over {saved.windowDays} days · {estimateBudget(saved).time} allowed
      </p>
      <Definition values={saved} />
      <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
        <Button variant="outline" onClick={() => setEditing(true)}>
          <Pencil />
          Edit
        </Button>
        <Button variant="outline" onClick={() => setSaved(null)}>
          <Plus />
          New SLO
        </Button>
        <Button onClick={onClose}>Done</Button>
      </div>
    </div>
  );
}

function ObjectiveInspector() {
  const [records, setRecords] = useState(initialObjectives);
  const [index, setIndex] = useState(0);
  const record = records[index];
  const stats = useMemo(() => (record ? measureObjective(record) : null), [record]);
  const [tab, setTab] = useState("overview");
  const [message, setMessage] = useState("");
  const [manual, setManual] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [removed, setRemoved] = useState<{ record: ObjectiveRecord; index: number } | null>(null);
  const nextId = useRef(119);
  const menu = useRef<HTMLButtonElement>(null);

  function select(next: number) {
    setIndex(next);
    setTab("overview");
    setManual("");
    setMessage("");
  }

  function update(changes: Partial<ObjectiveRecord>) {
    setRecords((items) =>
      items.map((item) => (item.id === record.id ? { ...item, ...changes } : item)),
    );
    setManual("");
    setMessage("");
  }

  function duplicate() {
    const copy = duplicateObjective(record, "SLO-" + nextId.current++);
    setRecords([...records.slice(0, index + 1), copy, ...records.slice(index + 1)]);
    select(index + 1);
    setMessage("SLO duplicated.");
  }

  function remove() {
    setRemoved({ record, index });
    setRecords(records.filter((item) => item.id !== record.id));
    select(Math.max(0, Math.min(index, records.length - 2)));
  }

  function restore() {
    if (!removed) return;
    setRecords([
      ...records.slice(0, removed.index),
      removed.record,
      ...records.slice(removed.index),
    ]);
    select(removed.index);
    setRemoved(null);
    setMessage("SLO restored.");
  }

  async function copyDefinition() {
    const serialized = openSlo(record);
    try {
      await navigator.clipboard.writeText(serialized);
      setMessage("Copied as OpenSLO.");
      setManual("");
    } catch {
      setMessage("Clipboard unavailable. Select and copy the definition below.");
      setManual(serialized);
    }
  }

  const undo = removed && (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2 text-sm"
    >
      <span className="min-w-0 flex-1 wrap-anywhere">{removed.record.values.name} deleted.</span>
      <Button size="sm" variant="outline" onClick={restore}>
        <Undo2 />
        Undo
      </Button>
    </div>
  );
  if (!record)
    return (
      <div className="space-y-4">
        <p>No SLOs left in this preview.</p>
        {undo}
      </div>
    );
  const { values, muted } = record;
  const [label, variant] = healthLabels[stats?.health ?? "no-data"];
  const unavailable = !stats && (
    <Alert>
      <Activity />
      <AlertTitle>No measurements yet</AlertTitle>
      <AlertDescription>
        This service and indicator have no matching observations. Restore the measured definition to
        see its history.
      </AlertDescription>
    </Alert>
  );
  return (
    <div className="min-w-0 space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <RecordNavigator
          kind="SLO"
          id={record.id}
          index={index}
          count={records.length}
          onSelect={select}
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button ref={menu} aria-label="More SLO actions" variant="ghost" size="icon-sm">
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="reui-reference">
            <DropdownMenuItem onSelect={() => void copyDefinition()}>
              <FileCode />
              Copy as OpenSLO
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={duplicate}>
              <Copy />
              Duplicate SLO
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(true)}>
              <Trash2 />
              Delete SLO
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <AlertDialog open={deleting} onOpenChange={setDeleting}>
          <AlertDialogContent
            className="reui-reference"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              menu.current?.focus();
            }}
          >
            <AlertDialogHeader>
              <AlertDialogTitle>Delete SLO?</AlertDialogTitle>
              <AlertDialogDescription className="wrap-anywhere">
                Remove {values.name} from this preview? You can undo the last deletion.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={remove}>
                Delete SLO
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-lg leading-tight font-semibold wrap-anywhere">{values.name}</h3>
          <span role="status">
            <Badge size="sm" variant={variant}>
              {label}
            </Badge>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <BadgeCheck className="size-3.5" />
            {indicatorNames[values.indicator]}
          </span>
          <span>
            {values.objectivePct}% over {values.windowDays} days
          </span>
          <span className="flex items-center gap-1">
            <Database className="size-3.5" />
            {values.serviceId}
          </span>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button
            size="sm"
            variant="outline"
            disabled={!values.alertsEnabled}
            onClick={() => update({ muted: !muted })}
          >
            {muted ? <Bell /> : <BellOff />}
            {!values.alertsEnabled ? "Alerts Off" : muted ? "Unmute Alerts" : "Mute Alerts"}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setTab("settings")}>
            <Pencil />
            Edit
          </Button>
        </div>
      </div>
      {undo}
      {message && (
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      )}
      {manual && (
        <InspectorCode
          title="openslo.json"
          copyLabel="Copy OpenSLO"
          language="json"
          code={manual}
        />
      )}
      <Tabs key={record.id} value={tab} onValueChange={setTab} className="min-w-0 gap-5">
        <div className="overflow-x-auto border-y px-0.5 py-1">
          <TabsList
            variant="line"
            aria-label="SLO details"
            className="min-w-full max-sm:gap-0 max-sm:px-0 max-sm:*:gap-1 max-sm:*:px-1 max-sm:*:text-xs"
          >
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="burn">Burn Rate</TabsTrigger>
            <TabsTrigger value="events">
              Events
              <Badge size="sm" variant="outline">
                {stats?.events.length ?? 0}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="overview" className="min-w-0 space-y-5">
          {stats ? <Overview stats={stats} record={record} /> : unavailable}
          <Definition values={values} />
        </TabsContent>
        <TabsContent value="burn" className="min-w-0">
          {stats ? <BurnRate stats={stats} /> : unavailable}
        </TabsContent>
        <TabsContent value="events" className="min-w-0 space-y-4">
          {stats ? (
            <Events stats={stats} record={record} onChange={(excluded) => update({ excluded })} />
          ) : (
            unavailable
          )}
        </TabsContent>
        <TabsContent value="settings" className="min-w-0">
          <ObjectiveForm
            value={values}
            onCancel={() => setTab("overview")}
            onSave={(draft) => {
              update({ values: draft });
              setTab("overview");
              setMessage("Changes saved.");
            }}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function SloPanel({ block, onClose }: { block: BlockMeta; onClose: () => void }) {
  return block.id === "sheet-21" ? <CreatedObjective onClose={onClose} /> : <ObjectiveInspector />;
}
