// Reuses the free ReUI c-timeline-3 and c-data-grid-1 building blocks, MIT (c) Keenthemes.
import { useState } from "react";
import {
  CalendarDays,
  Check,
  CircleDashed,
  Copy,
  Database,
  Download,
  Ellipsis,
  Eye,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  Share2,
  TrendingUp,
  TriangleAlert,
  UserCheck,
  UserRoundPlus,
  Wrench,
  Zap,
} from "lucide-react";
import type { BlockProps } from "@/data/types";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import {
  Timeline,
  TimelineItem,
  TimelineIndicator,
  TimelineTitle,
  TimelineContent,
  TimelineHeader,
  TimelineSeparator,
} from "@/components/reui/timeline";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DashboardDialog } from "../application/dash-shared";
import { exportDashboard } from "../application/dash-shared-csv";
import { MetricMenu } from "../application/metrics-gauge-menu";
import { Choice, GridSearch } from "./grid-advanced-shared";
import type { DomainColumn } from "./grid-advanced-model-grid";
import { NativeTable } from "./grid-base-engine";
import { initialRule, useLedger } from "./ops-ledger";
import { LedgerGrid, LedgerPager } from "./ops-ledger-grid";
import { FleetFrame, QueueTools } from "./fleetops-frame";
import { FleetArea } from "./fleetops-plots";
import { routeTime } from "./fleetops-routing-model";
import {
  NewAgent,
  RunDetail,
  RunSettings,
  ShareRuns,
  type RunPanel,
} from "./fleetops-runs-actions";
import {
  changeRun,
  filterRuns,
  incidentLog,
  initialRuns,
  loadRunView,
  runExport,
  runPeriods,
  runThroughput,
  shareRunView,
  statusFilters,
  throughputPeriods,
  type RunRecord,
  type RunView,
} from "./fleetops-runs-model";

function Status({ label }: { label: string }) {
  const color =
    label === "Failed" || label === "Critical"
      ? "bg-rose-500"
      : label === "Major" || label === "Waiting"
        ? "bg-amber-500"
        : label === "Running" || label === "Minor"
          ? "bg-sky-500"
          : label === "Completed"
            ? "bg-emerald-500"
            : "bg-slate-500";
  return (
    <Badge variant="outline" size="sm" className="gap-1">
      <span className={cn("size-1.5 rounded-full", color)} />
      {label}
    </Badge>
  );
}
function Incidents() {
  return (
    <FleetFrame title="Incident Activity">
      <FramePanel className="flex flex-1 flex-col justify-between px-3">
        <Timeline className="ms-8" value={3}>
          {incidentLog.map((item, index) => {
            const Icon = [TriangleAlert, RotateCcw, Database][index];
            return (
              <TimelineItem key={item.title} step={index + 1} className="pb-6 last:pb-0">
                <TimelineHeader>
                  <TimelineSeparator className="start-[-1.5rem]" />
                  <TimelineIndicator
                    className={cn(
                      "flex size-6 items-center justify-center",
                      index
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-muted text-muted-foreground",
                    )}
                  >
                    {index ? <Check className="size-3.5" /> : <CircleDashed className="size-3.5" />}
                  </TimelineIndicator>
                  <TimelineTitle className="flex flex-wrap items-center gap-2 font-medium">
                    {item.title} <Status label={item.severity} />
                  </TimelineTitle>
                </TimelineHeader>
                <TimelineContent className="mt-1.5 space-y-1.5 text-xs text-muted-foreground">
                  <p className="flex items-center gap-1.5">
                    <Icon className="size-3.5" />
                    {item.agent} / {item.time}
                  </p>
                  <p className="leading-relaxed">{item.note}</p>
                </TimelineContent>
              </TimelineItem>
            );
          })}
        </Timeline>
      </FramePanel>
    </FleetFrame>
  );
}

function RunMetrics({ period, show }: { period: string; show: (panel: RunPanel) => void }) {
  const idx = runPeriods.indexOf(period);
  const panels = [
    {
      title: "Autonomous Runs",
      icon: Zap,
      color: "bg-indigo-600",
      summary: ["1,284 runs, 96% clean", "7,970 runs, 95% clean", "32,610 runs, 94% clean"][idx],
      detail: "Includes automated retries. The throughput plot counts each distinct run once.",
      status: "All Statuses",
    },
    {
      title: "Approval Backlog",
      icon: UserCheck,
      color: "bg-amber-600",
      summary: ["12 pending, oldest 38m", "31 pending, oldest 2h", "42 pending, oldest 3h"][idx],
      detail: "A human reviewer must approve a protected action before the run can move forward.",
      status: "Waiting",
    },
    {
      title: "Tool Reliability",
      icon: Wrench,
      color: "bg-emerald-600",
      summary: ["96.2%", "95.6%", "94.3%"][idx] + " of calls succeeded",
      detail: "This measures calls completed without a tool response error or timeout.",
      status: "Failed",
    },
    {
      title: "Open Incidents",
      icon: TriangleAlert,
      color: "bg-rose-600",
      summary: ["1 active, 2 resolved today", "1 active, 5 resolved", "1 active, 16 resolved"][idx],
      detail: incidentLog[0].note,
      status: "Failed",
    },
  ];
  return (
    <Frame className="grid min-w-0 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
      {panels.map(({ title, icon: Icon, color, summary, detail, status }) => (
        <FramePanel key={title} className="relative min-w-0 space-y-4">
          <IconTile
            variant="solid"
            size="sm"
            className={cn("text-white ring-2 ring-background shadow-sm", color)}
          >
            <Icon />
          </IconTile>
          <div className="space-y-1">
            <Button
              variant="ghost"
              className="h-auto max-w-full justify-start p-0 text-sm font-medium whitespace-normal after:absolute after:inset-0 hover:bg-transparent hover:underline"
              onClick={(event) =>
                show({
                  type: "metric",
                  anchor: event.currentTarget,
                  title,
                  summary,
                  detail,
                  status,
                })
              }
            >
              {title}
            </Button>
            <p className="text-xs text-muted-foreground">{summary}</p>
          </div>
        </FramePanel>
      ))}
    </Frame>
  );
}

export default function RunOverview({ block }: BlockProps) {
  const [view, setView] = useState(() => loadRunView(window.location.href));
  const [snapshot, setSnapshot] = useState<RunView | null>(null);
  const [runs, setRuns] = useState(initialRuns);
  const [showIncidents, setShowIncidents] = useState(true);
  const [panel, setPanel] = useState<RunPanel | null>(null);
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState("");
  const throughput = runThroughput(view.range);
  function save(next: RunRecord) {
    setRuns(runs.map((item) => (item.id === next.id ? next : item)));
    setNotice(next.id + " · " + (next.held ? "Paused" : next.status) + " · " + next.owner);
    resetPage();
  }
  const columns: DomainColumn<RunRecord>[] = [
    {
      accessorKey: "agent",
      header: "Agent / Run",
      size: 252,
      enableSorting: false,
      cell: ({ row: { original: item } }) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{item.agent}</p>
          <p className="font-mono text-xs text-muted-foreground">{item.id}</p>
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      size: 156,
      enableSorting: false,
      cell: ({ row: { original: item } }) => <Status label={item.held ? "Paused" : item.status} />,
    },
    { accessorKey: "environment", header: "Environment", size: 160, enableSorting: false },
    {
      accessorKey: "seconds",
      header: "Latency",
      size: 125,
      cell: ({ row }) => (row.original.seconds ? row.original.seconds.toFixed(2) + "s" : "Pending"),
    },
    {
      accessorKey: "age",
      header: "Started",
      size: 140,
      enableSorting: false,
      cell: ({ row }) => (row.original.age ? row.original.age + " min ago" : "Just now"),
    },
    {
      id: "actions",
      header: () => null,
      size: 50,
      enableSorting: false,
      cell: ({ row: { original: record } }) => (
        <MetricMenu
          label={"Actions for " + record.agent}
          triggerIcon={Ellipsis}
          items={[
            {
              name: "Inspect Run",
              icon: Eye,
              dialog: true,
              run: (anchor) => setPanel({ type: "inspect", record, anchor }),
            },
            { name: "Retry", icon: RotateCcw, run: () => save(changeRun(record, "retry")) },
            {
              name: record.held ? "Resume" : "Pause",
              icon: record.held ? Play : Pause,
              disabled: record.status === "Completed",
              run: () => save(changeRun(record, record.held ? "resume" : "hold")),
            },
            {
              name: "Assign Owner",
              icon: UserRoundPlus,
              dialog: true,
              run: (anchor) => setPanel({ type: "assign", record, anchor }),
            },
          ]}
        />
      ),
    },
  ];
  const { table, rows, resetPage } = useLedger({
    columns,
    records: filterRuns(runs, view),
    order: [{ id: "seconds", desc: true }],
    pageSize: 5,
    initial: initialRule("id"),
    fields: (record) => ({ id: record.id }),
  });
  function change(patch: Partial<RunView>) {
    setView({ ...view, ...patch });
    resetPage();
  }
  function close() {
    setPanel(null);
  }
  function refresh() {
    setRuns(
      runs.map((record) => ({
        ...record,
        age: record.age + 1,
        seconds:
          record.status === "Running" ? Number((record.seconds + 0.18).toFixed(2)) : record.seconds,
      })),
    );
    setRevision(revision + 1);
    setNotice("Updated " + routeTime(revision + 1));
  }
  return (
    <main
      aria-label={block.name}
      className="reui-reference mx-auto flex w-full min-w-0 max-w-[1320px] flex-col gap-4 p-3 md:p-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1
            aria-label="Agent Operations"
            className="flex items-center gap-2 text-lg font-semibold tracking-tight"
          >
            Agent Operations{" "}
            <span className="size-2 rounded-full bg-emerald-500">
              <span className="sr-only">Live</span>
            </span>
          </h1>
          <p className="text-sm text-muted-foreground">Live run health, approvals, and incidents</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <CalendarDays
              aria-hidden
              className="pointer-events-none absolute start-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Choice
              label="Dashboard period"
              className="w-40 ps-8"
              options={runPeriods}
              value={view.period}
              onChange={(period) =>
                change({ period, range: throughputPeriods[runPeriods.indexOf(period) + 1] })
              }
            />
          </div>
          <Button
            size="sm"
            aria-label="New Agent"
            onClick={(event) => setPanel({ type: "new", anchor: event.currentTarget })}
          >
            <Plus />
            <span className="hidden sm:inline">New Agent</span>
          </Button>
          <MetricMenu
            label="More options"
            triggerIcon={Ellipsis}
            items={[
              {
                name: "Export Report",
                icon: Download,
                run: () =>
                  exportDashboard(
                    "run-throughput",
                    throughput.rows.map((item) => ({
                      Period: view.range,
                      Time: item.label,
                      Runs: item.value,
                    })),
                  ),
              },
              { name: "Duplicate View", icon: Copy, run: () => setSnapshot(view) },
              {
                name: "Share Dashboard",
                icon: Share2,
                dialog: true,
                run: (anchor) => setPanel({ type: "share", anchor }),
              },
              {
                name: "Workspace Settings",
                icon: Settings,
                separator: true,
                dialog: true,
                run: (anchor) => setPanel({ type: "settings", anchor }),
              },
            ]}
          />
        </div>
      </header>
      {snapshot && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm">
          <p className="me-auto min-w-0 wrap-anywhere">
            Saved view · {snapshot.period} · {snapshot.status}
            {snapshot.query && " · " + snapshot.query}
          </p>
          <Button size="sm" variant="outline" onClick={() => change(snapshot)}>
            Restore view
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSnapshot(null)}>
            Discard copy
          </Button>
        </div>
      )}
      <RunMetrics period={view.period} show={setPanel} />
      <div className={cn("grid min-w-0 gap-4", showIncidents && "lg:grid-cols-3")}>
        <FleetFrame
          title="Run Throughput"
          className={showIncidents ? "lg:col-span-2" : ""}
          actions={
            <Choice
              label="Throughput period"
              options={throughputPeriods}
              value={view.range}
              onChange={(range) => change({ range })}
            />
          }
        >
          <FramePanel className="flex min-w-0 flex-1 flex-col justify-between gap-2 p-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total ({view.range})</p>
              <div className="flex flex-wrap items-center gap-3">
                <strong className="text-2xl font-semibold tracking-tight">
                  {throughput.total.toLocaleString("en-US")}
                </strong>
                <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                  <TrendingUp className="size-4" />+{throughput.delta}%
                </span>
              </div>
            </div>
            <FleetArea rows={throughput.rows} label="Runs" />
          </FramePanel>
        </FleetFrame>
        {showIncidents && <Incidents />}
      </div>
      <LedgerGrid table={table} dividers empty="No runs match this view.">
        <FleetFrame
          title="Run Queue"
          description={rows.length + (rows.length === 1 ? " run" : " runs") + " in view"}
          actions={
            <div className="flex items-center gap-2">
              <Button size="icon-sm" aria-label="Refresh" variant="ghost" onClick={refresh}>
                <RefreshCw />
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!rows.length}
                onClick={() => exportDashboard("agent-runs", rows.map(runExport))}
              >
                <Download />
                Export
              </Button>
            </div>
          }
        >
          <FramePanel className="min-w-0 p-0">
            <div className="flex min-w-0 flex-col gap-2 border-b p-2.5 sm:flex-row">
              <GridSearch
                label="Search runs"
                placeholder="Search agent or run"
                value={view.query}
                onChange={(query) => change({ query: query.slice(0, 100) })}
              />
              <Choice
                label="Run status"
                className="w-40"
                options={statusFilters}
                value={view.status}
                onChange={(status) => change({ status })}
              />
            </div>
            {notice && (
              <p
                role="status"
                className="border-b bg-muted/20 px-3 py-2 text-xs text-muted-foreground"
              >
                {notice}
              </p>
            )}
            <NativeTable />
          </FramePanel>
          <LedgerPager />
        </FleetFrame>
      </LedgerGrid>
      {panel?.type === "new" && (
        <NewAgent
          records={runs}
          anchor={panel.anchor}
          close={close}
          create={(record) => {
            setRuns([record, ...runs]);
            change({ status: "All Statuses", query: record.id });
            setNotice(record.id + " queued locally");
          }}
        />
      )}
      {panel?.type === "settings" && (
        <RunSettings
          visible={showIncidents}
          save={setShowIncidents}
          anchor={panel.anchor}
          close={close}
        />
      )}
      {panel?.type === "share" && (
        <ShareRuns
          link={shareRunView(window.location.href, view)}
          anchor={panel.anchor}
          close={close}
        />
      )}
      {panel?.type === "metric" && (
        <DashboardDialog
          title={panel.title}
          description={panel.summary}
          returnTo={panel.anchor}
          onClose={close}
        >
          <p className="text-sm text-muted-foreground">{panel.detail}</p>
          <Button
            onClick={() => {
              change({ query: "", status: panel.status });
              close();
            }}
          >
            Show {panel.status === "All Statuses" ? "all" : panel.status.toLowerCase()} runs
          </Button>
        </DashboardDialog>
      )}
      {(panel?.type === "inspect" || panel?.type === "assign") && (
        <RunDetail
          assign={panel.type === "assign"}
          record={panel.record}
          anchor={panel.anchor}
          save={save}
          close={close}
        />
      )}
      <QueueTools block={block} />
    </main>
  );
}
