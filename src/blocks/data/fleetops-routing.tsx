// The expandable ownership steps adapt c-timeline-3 from free ReUI, MIT (c) Keenthemes.
import { useState } from "react";
import {
  Brain,
  Calendar,
  Check,
  ChevronRight,
  Circle,
  Copy,
  Database,
  Download,
  Ellipsis,
  Eye,
  Flag,
  Hash,
  Layers,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { BlockProps } from "@/data/types";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameHeader, FrameTitle, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import {
  Timeline,
  TimelineContent,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from "@/components/reui/timeline";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { exportDashboard } from "../application/dash-shared-csv";
import { MetricMenu } from "../application/metrics-gauge-menu";
import { Choice } from "./grid-advanced-shared";
import { InvoiceInitials } from "./grid-advanced-invoice-manager-controls";
import { domainSelectionColumn, type DomainColumn } from "./grid-advanced-model-grid";
import { NativeTable } from "./grid-base-engine";
import { choiceField, copyLedgerId, initialRule, searchField, useLedger } from "./ops-ledger";
import { LedgerFilters, LedgerGrid, LedgerPager } from "./ops-ledger-grid";
import { RecordDetails, RecordSheet } from "./ops-record";
import { tokenCount } from "./ops-spend-model";
import { FleetFrame, FleetRange, QueueTools } from "./fleetops-frame";
import { TokenPlot } from "./fleetops-plots";
import {
  checks,
  exportRule,
  latencyLabel,
  routingPeriods,
  routingRules,
  routeTime,
  tokenSeries,
  type RouteRule,
} from "./fleetops-routing-model";

function Failover() {
  return (
    <FleetFrame
      title="Provider Failover"
      description={
        checks.length +
        " failover checks, " +
        checks.filter((step) => step.status === "Blocked").length +
        " blocked"
      }
      flush
    >
      <FramePanel className="px-4 py-4">
        <Timeline value={2} className="ms-8">
          {checks.map((step, index) => (
            <TimelineItem key={step.title} step={index + 1} className="pb-5 last:pb-0">
              <TimelineHeader>
                <TimelineSeparator />
                <TimelineTitle className="font-medium">{step.title}</TimelineTitle>
                <TimelineIndicator
                  className={cn(
                    "flex size-5 items-center justify-center bg-muted",
                    index < 2 && "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {index === 0 ? <Check className="size-3" /> : <Circle className="size-3" />}
                </TimelineIndicator>
              </TimelineHeader>
              <TimelineContent>
                <Collapsible
                  defaultOpen={index === 1}
                  className="mt-2 min-w-0 rounded-xl border bg-muted/40"
                >
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={"Toggle " + step.title + " details"}
                      className="group h-8 w-full min-w-0 justify-start px-3 font-normal text-muted-foreground"
                    >
                      <InvoiceInitials name={step.owner} className="size-5 shrink-0" />
                      <span className="min-w-0 truncate">
                        {step.owner} / {step.role}
                      </span>
                      <ChevronRight className="ms-auto group-aria-expanded:rotate-90" />
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-2 rounded-xl border-t bg-background p-3 text-foreground shadow-xs">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="focus-light">
                        <Flag />
                        {step.level}
                      </Badge>
                      <Badge
                        variant={
                          index === 0
                            ? "success-light"
                            : index === 1
                              ? "warning-light"
                              : "destructive-light"
                        }
                      >
                        {step.status}
                      </Badge>
                    </div>
                    <div className="space-y-1">
                      <p className="font-medium">{step.note}</p>
                      <p className="text-xs text-muted-foreground">{step.description}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 border-t pt-2 text-xs">
                      <div className="me-auto flex -space-x-1">
                        {[...step.reviewers, "+" + step.others].map((initials) => (
                          <span
                            key={initials}
                            className="flex size-6 items-center justify-center rounded-full border bg-background text-[10px] text-muted-foreground"
                          >
                            {initials}
                          </span>
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="size-3.5" />
                        {step.comments}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="size-3.5" />
                        {step.due}
                      </span>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </TimelineContent>
            </TimelineItem>
          ))}
        </Timeline>
      </FramePanel>
    </FleetFrame>
  );
}

const fields = [
  { ...searchField("id", "Reference", <Hash />), placeholder: "Search..." },
  searchField("rule", "Rule"),
  choiceField("scope", "Scope", ["Finance", "Support", "Platform"]),
  choiceField("kind", "Kind", ["Primary", "Fallback", "Guardrail", "Batch"]),
  choiceField("status", "Status", ["Healthy", "Blocked", "Paused"]),
];

function RuleLedger({ rules, updated }: { rules: RouteRule[]; updated: string }) {
  const [active, setActive] = useState<{ item: RouteRule; anchor: HTMLElement | null } | null>(
    null,
  );
  const columns: DomainColumn<RouteRule>[] = [
    { ...domainSelectionColumn<RouteRule>((item) => item.id), size: 33 },
    {
      accessorKey: "id",
      header: "Reference",
      size: 150,
      cell: ({ row: { original: item } }) => (
        <div className="space-y-1">
          <p className="font-mono text-xs">{item.id}</p>
          <p className="text-xs text-muted-foreground">{item.date}</p>
        </div>
      ),
    },
    {
      accessorKey: "rule",
      header: "Rule",
      size: 484,
      cell: ({ row: { original: item } }) => {
        const Icon =
          item.kind === "Guardrail"
            ? ShieldCheck
            : item.kind === "Batch"
              ? Layers
              : item.kind === "Fallback"
                ? Sparkles
                : Database;
        return (
          <div className="flex items-center gap-2">
            <IconTile variant="frame" size="sm">
              <Icon />
            </IconTile>
            <div className="min-w-0">
              <p className="truncate font-medium">{item.rule}</p>
              <p className="truncate text-xs text-muted-foreground">
                {item.provider} / {item.policy}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "scope",
      header: "Scope",
      size: 170,
      cell: ({ row: { original: item } }) => (
        <div>
          <p className="font-medium">{item.scope}</p>
          <p className="text-xs text-muted-foreground">{latencyLabel(item.latency)} p95</p>
        </div>
      ),
    },
    {
      accessorKey: "kind",
      header: "Kind",
      size: 120,
      cell: ({ row }) => <Badge variant="secondary">{row.original.kind}</Badge>,
    },
    {
      accessorKey: "tokens",
      header: "Tokens",
      size: 96,
      cell: ({ row }) => <span className="font-medium">{tokenCount(row.original.tokens)}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      size: 100,
      cell: ({ row }) => (
        <Badge
          variant="outline"
          className={cn(
            row.original.status === "Healthy"
              ? "text-emerald-700 dark:text-emerald-300"
              : row.original.status === "Paused"
                ? "text-violet-600 dark:text-violet-300"
                : "text-destructive",
          )}
        >
          {row.original.status}
        </Badge>
      ),
    },
    {
      id: "actions",
      size: 48,
      header: () => null,
      enableSorting: false,
      cell: ({ row: { original: item } }) => (
        <MetricMenu
          label={"Routing rule actions for " + item.id}
          triggerIcon={Ellipsis}
          items={[
            {
              name: "Open Rule",
              icon: Eye,
              dialog: true,
              run: (anchor) => setActive({ item, anchor }),
            },
            { name: "Copy ID", icon: Copy, run: () => void copyLedgerId(item.id) },
            {
              name: "Export",
              icon: Download,
              run: () => exportDashboard(item.id, [exportRule(item)]),
            },
          ]}
        />
      ),
    },
  ];
  const { table, query, update, rows, selected } = useLedger({
    columns,
    records: rules,
    pageSize: 5,
    order: [{ id: "id", desc: true }],
    initial: initialRule("id"),
    fields: ({ id, rule, scope, kind, status }) => ({ id, rule, scope, kind, status }),
  });
  const exported = selected.length ? selected : rows;
  return (
    <LedgerGrid table={table} dividers empty="No routing rules match your filters.">
      <FleetFrame
        title="Routing Rules"
        description={
          rows.length +
          " rules, " +
          rows.filter((item) => item.status === "Blocked").length +
          " at risk, p95 refreshed " +
          updated +
          "." +
          (selected.length ? " " + selected.length + " selected" : "")
        }
        actions={
          <Button
            size="sm"
            disabled={!rows.length}
            onClick={() => exportDashboard("routing-rules", exported.map(exportRule))}
          >
            <Download />
            Export
          </Button>
        }
      >
        <FramePanel className="min-w-0 p-0">
          <LedgerFilters query={query} fields={fields} update={update} />
          <NativeTable />
        </FramePanel>
        <LedgerPager />
      </FleetFrame>
      {active && (
        <RecordSheet
          title={active.item.rule}
          description={active.item.id + " · " + active.item.provider}
          close={() => setActive(null)}
          returnTo={active.anchor}
          footer={
            <Button onClick={() => exportDashboard(active.item.id, [exportRule(active.item)])}>
              <Download /> Export rule
            </Button>
          }
        >
          <RecordDetails
            items={[
              ["Policy", active.item.policy],
              ["Scope", active.item.scope],
              ["Kind", active.item.kind],
              ["Status", active.item.status],
              ["p95 latency", latencyLabel(active.item.latency)],
              ["Tokens", active.item.tokens.toLocaleString("en-US")],
            ]}
          />
          <p className="rounded-lg border p-3 text-sm text-muted-foreground">
            {active.item.status === "Blocked"
              ? "Review this safety rule with the assigned analyst."
              : active.item.status === "Paused"
                ? "This batch waits for the next scheduled run."
                : "Traffic is using the selected provider route."}
          </p>
        </RecordSheet>
      )}
    </LedgerGrid>
  );
}

export default function RoutingOverview({ block }: BlockProps) {
  const [revision, setRevision] = useState(0);
  const [period, setPeriod] = useState(routingPeriods[1]);
  const [plotPeriod, setPlotPeriod] = useState(period);
  const rules = routingRules(revision);
  const providers = new Set(rules.map((item) => item.provider)).size;
  const updated = routeTime(revision);
  const index = routingPeriods.indexOf(period);
  const metrics = [
    {
      label: "Provider Health",
      amount: ["99.99", "99.92", "99.76"][index],
      unit: "%",
      trend: "+0.38%",
      icon: Database,
      detail: providers + " providers reporting at " + updated + ".",
      footer: "Failover ready",
      note: "2 pools",
    },
    {
      label: "Token Volume",
      amount: ["12.8", "48.9", "139.6"][index],
      unit: "M",
      trend: "+12.4%",
      icon: Brain,
      detail: "Help Desk Assistant used 2.35M today.",
      footer: "Daily budget",
      note: "62%",
    },
    {
      label: "Safety Drift",
      amount: ["1", "3", "8"][index],
      unit: index === 0 ? " policy" : " policies",
      trend: "-17.6%",
      icon: ShieldCheck,
      detail: "Privacy review is due at 14:00.",
      footer: "Review SLA",
      note: "6h",
    },
  ];
  return (
    <main
      aria-label={block.name}
      className="reui-reference mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-6 px-4 py-12 min-[370px]:px-8"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight">AI Operations</h1>
            <Badge variant="outline">{metrics[1].amount}M Tokens</Badge>
          </div>
          <p className="text-xs text-muted-foreground" role="status">
            {providers} providers, {rules.length} routing rules, updated {updated}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <FleetRange
            value={period}
            options={routingPeriods}
            onChange={(value) => {
              setPeriod(value);
              setPlotPeriod(value);
            }}
          />
          <Button size="sm" variant="outline" onClick={() => setRevision((value) => value + 1)}>
            <RefreshCw />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() =>
              exportDashboard(
                "ai-operations",
                metrics.map((item) => ({
                  Metric: item.label,
                  Value: item.amount + item.unit,
                  Change: item.trend,
                  Period: period,
                  Updated: updated,
                })),
              )
            }
          >
            <Download />
            Export
          </Button>
        </div>
      </header>
      <div className="grid gap-6 lg:grid-cols-3">
        {metrics.map(
          ({ label, amount, unit, icon: Icon, trend, detail, footer, note }, position) => (
            <Frame key={label} dense>
              <FrameHeader className="flex-row items-center justify-between px-4 py-2">
                <FrameTitle className="text-muted-foreground">{label}</FrameTitle>
                <Icon className="size-4 text-muted-foreground" />
              </FrameHeader>
              <FramePanel className="space-y-2.5 p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-2xl font-medium tracking-tight">
                    {amount}
                    <span className="text-muted-foreground/50">{unit}</span>
                  </p>
                  <Badge
                    variant={
                      position === 2
                        ? "warning-light"
                        : position === 1
                          ? "focus-light"
                          : "success-light"
                    }
                  >
                    {position === 2 ? <TrendingDown /> : <TrendingUp />}
                    {trend}
                  </Badge>
                </div>
                <div className="space-y-1 border-t pt-2.5 text-xs text-muted-foreground">
                  <p>{detail}</p>
                  <p>
                    {footer}: <span className="font-medium text-foreground">{note}</span>
                  </p>
                </div>
              </FramePanel>
            </Frame>
          ),
        )}
      </div>
      <div className="grid min-w-0 gap-6 lg:grid-cols-3">
        <Failover />
        <FleetFrame
          title="Token Activity"
          description="Input, output, and blocked calls"
          className="lg:col-span-2"
          flush
          actions={
            <Choice
              label="Token activity period"
              value={plotPeriod}
              onChange={setPlotPeriod}
              options={routingPeriods}
            />
          }
        >
          <FramePanel className="flex min-w-0 flex-col justify-end p-4 pt-10">
            <TokenPlot rows={tokenSeries(plotPeriod)} />
          </FramePanel>
        </FleetFrame>
      </div>
      <RuleLedger rules={rules} updated={updated} />
      <QueueTools block={block} />
    </main>
  );
}
