// Reuses official free ReUI c-calendar-29, c-progress-2, c-filters-7 and
// c-data-grid-7 via the local components, MIT (c) Keenthemes.
import { useId, useMemo, useState } from "react";
import { useTable } from "@tanstack/react-table";
import { ChevronDown, Download, TrendingDown, TrendingUp } from "lucide-react";
import type { BlockProps } from "@/data/types";
import { Badge } from "@/components/reui/badge";
import { FramePanel } from "@/components/reui/frame";
import { DataGrid, dataGridFeatures } from "@/components/reui/data-grid/data-grid";
import type { FilterQuery } from "@/components/reui/filters/filters-types";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { exportDashboard } from "../application/dash-shared-csv";
import ReportRangePicker from "../application/dash-shared-range";
import { defaultReport, type ReportRange } from "../application/dash-shared-range-model";
import { matchesMerchQuery } from "./grid-advanced-merch-review-model";
import { NativeTable } from "./grid-base-engine";
import { initialRule } from "./ops-ledger";
import { LedgerFilters, LedgerPager } from "./ops-ledger-grid";
import { FleetFrame, QueueTools } from "./fleetops-frame";
import { FleetArea } from "./fleetops-plots";
import { caseColumns, caseFields, defaultCaseDetails } from "./fleetops-evaluation-cases";
import {
  caseExport,
  evaluationCases,
  evaluationReport,
  releases,
} from "./fleetops-evaluation-model";

type Report = ReturnType<typeof evaluationReport>;
function SuiteMeter({ suite }: { suite: Report["latest"]["rows"][number] }) {
  const negative = suite.delta < 0;
  const Icon = negative ? TrendingDown : TrendingUp;
  const color = negative ? "text-destructive" : "text-emerald-600 dark:text-emerald-400";
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Icon className={cn("size-3.5", color)} />
        <span className="me-auto">{suite.name}</span>
        <span className={cn("font-medium", color)}>
          {negative ? "" : "+"}
          {suite.delta.toFixed(1)}
        </span>
        <Badge variant={negative ? "destructive-light" : "success-light"} size="sm">
          {suite.passed}/{suite.total}
        </Badge>
      </div>
      <Progress
        value={(suite.passed / suite.total) * 100}
        aria-label={suite.name + " pass rate"}
        className={cn(
          "h-1.5",
          negative
            ? "[&_[data-slot=progress-indicator]]:bg-destructive"
            : "[&_[data-slot=progress-indicator]]:bg-emerald-500",
        )}
      />
    </div>
  );
}
function EvaluationSummary({ report }: { report: Report }) {
  const { latest, end, start, change, rows, markers } = report;
  const trend = change < 0;
  const Trend = trend ? TrendingDown : TrendingUp;
  const summary = [
    { label: "Passed", value: latest.passed },
    { label: "Suites", value: latest.rows.length },
    { label: "Regress", value: latest.regressed },
  ];
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-3">
      <FleetFrame
        className="lg:col-span-2"
        title="Pass Rate Trend"
        actions={<span className="text-xs text-muted-foreground">{releases.join(" to ")}</span>}
      >
        <FramePanel className="flex min-w-0 flex-1 flex-col justify-between gap-1">
          <div>
            <p className="text-xs text-muted-foreground">
              Pass rate ({start} to {end})
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <strong className="text-xl font-semibold tracking-tight">
                {latest.percent.toFixed(1)}%
              </strong>
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-xs font-medium",
                  trend ? "text-destructive" : "text-emerald-600 dark:text-emerald-400",
                )}
              >
                <Trend className="size-4" />
                {change > 0 ? "+" : ""}
                {change.toFixed(1)} pts
              </span>
            </div>
          </div>
          <FleetArea label="Pass rate" rows={rows} markers={markers} height={248} />
        </FramePanel>
      </FleetFrame>
      <FleetFrame
        title="Suite Results"
        actions={<span className="text-xs text-muted-foreground">Reviewed by Robin Ash</span>}
      >
        <Collapsible className="contents">
          <FramePanel className="flex flex-1 flex-col justify-between gap-5">
            <dl className="grid grid-cols-3 gap-2">
              {summary.map((item) => (
                <div key={item.label} className="flex flex-col-reverse">
                  <dt className="text-xs text-muted-foreground">{item.label}</dt>
                  <dd className="text-xl font-semibold">{item.value}</dd>
                </div>
              ))}
            </dl>
            {latest.rows.slice(0, 3).map((suite) => (
              <SuiteMeter key={suite.name} suite={suite} />
            ))}
            <CollapsibleContent className="space-y-5">
              {latest.rows.slice(3).map((suite) => (
                <SuiteMeter key={suite.name} suite={suite} />
              ))}
            </CollapsibleContent>
          </FramePanel>
          <CollapsibleTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Toggle remaining suites"
              className="group h-auto w-full justify-start gap-2 px-3 py-2 text-xs font-normal whitespace-normal text-muted-foreground"
            >
              {latest.passed} of {latest.total} cases passed on {end}
              <ChevronDown className="ms-auto group-aria-expanded:rotate-180" />
            </Button>
          </CollapsibleTrigger>
        </Collapsible>
      </FleetFrame>
    </div>
  );
}

export default function EvaluationOverview({ block }: BlockProps) {
  const switchId = useId();
  const [range, setRange] = useState(defaultReport);
  const [query, setQuery] = useState<FilterQuery>(() => initialRule("name"));
  const [regressions, setRegressions] = useState(false);
  const [revision, setRevision] = useState(0);
  const report = useMemo(() => evaluationReport(range), [range]);
  const cases = useMemo(() => evaluationCases(range.to), [range.to]);
  const rows = useMemo(
    () =>
      cases.filter(
        (item) =>
          (!regressions || item.status === "Regressed") &&
          matchesMerchQuery(
            {
              name: item.name + " " + item.id,
              suite: item.suite,
              agent: item.agent,
              status: item.status,
              impact: item.impact,
              reviewer: item.reviewer,
            },
            query,
          ) !== false,
      ),
    [cases, query, regressions],
  );
  const table = useTable({
    features: dataGridFeatures,
    columns: caseColumns,
    data: rows,
    getRowId: (item) => item.id,
    getRowCanExpand: (row) => !!row.original.note,
    enableExpanding: true,
    initialState: {
      pagination: { pageSize: 5, pageIndex: 0 },
      expanded: defaultCaseDetails(cases),
    },
    autoResetExpanded: false,
    autoResetPageIndex: false,
  });
  function apply(next: ReportRange) {
    setRange(next);
    table.setPageIndex(0);
    table.setExpanded(regressions ? {} : defaultCaseDetails(evaluationCases(next.to)));
  }
  function onlyRegressions(enabled: boolean) {
    setRegressions(enabled);
    table.setPageIndex(0);
    table.setExpanded(enabled ? {} : defaultCaseDetails(cases));
  }
  function download() {
    const entries = table
      .getSortedRowModel()
      .rows.map((row) => ({ From: report.start, To: report.end, ...caseExport(row.original) }));
    exportDashboard("evaluation-report", entries);
  }
  const minute = (2 * 60 + 14 + revision) % 1440;
  const time =
    String(Math.floor(minute / 60)).padStart(2, "0") + ":" + String(minute % 60).padStart(2, "0");
  return (
    <main
      aria-label={block.name}
      className="reui-reference mx-auto flex w-full min-w-0 max-w-[1320px] flex-col gap-4 p-3 md:p-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Evaluation Report</h1>
          <p className="text-sm text-muted-foreground" role="status">
            Nightly evals · generated {report.end}, {time}
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <ReportRangePicker value={range} onChange={apply} />
          <Button aria-label="Export" size="sm" disabled={!rows.length} onClick={download}>
            <Download />
            <span className="hidden sm:inline">Export</span>
          </Button>
        </div>
      </header>
      <EvaluationSummary report={report} />
      <DataGrid
        table={table}
        className="min-w-0"
        recordCount={rows.length}
        i18n={{
          labels: {
            expandRow: "Expand failing case detail",
            collapseRow: "Collapse failing case detail",
          },
        }}
        tableLayout={{
          width: "fixed",
          dense: true,
          rowBorder: true,
          headerBorder: true,
          columnsPinnable: true,
          columnsMovable: true,
          columnsVisibility: true,
        }}
        tableClassNames={{
          base: "text-sm [&_th_button]:text-sm [&_td]:px-2.5 [&_td]:py-1.5",
          headerRow: "h-8",
          bodyRow: "h-[3.25rem]",
        }}
        emptyMessage="No matching evaluation cases."
      >
        <FleetFrame
          title="Case Results"
          description={
            releases[1] + " against " + releases[0] + " · " + report.latest.total + " cases nightly"
          }
          actions={
            <div className="flex items-center gap-2.5">
              <Label htmlFor={switchId} className="font-normal">
                Regressions Only
              </Label>
              <Switch id={switchId} checked={regressions} onCheckedChange={onlyRegressions} />
            </div>
          }
        >
          <FramePanel className="@container min-w-0 p-0">
            <LedgerFilters
              label="Filters"
              fields={caseFields}
              query={query}
              update={(next) => {
                setQuery(next);
                table.setPageIndex(0);
              }}
            />
            <NativeTable />
          </FramePanel>
          <LedgerPager />
        </FleetFrame>
      </DataGrid>
      <QueueTools block={block} refresh={() => setRevision((value) => value + 1)} />
    </main>
  );
}
