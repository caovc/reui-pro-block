import { useState, useRef } from "react";
import {
  ArrowUpRight,
  Bell,
  BellOff,
  ChartNoAxesCombined,
  Database,
  Download,
  Ellipsis,
  Eye,
  FileText,
  Flag,
  ListFilter,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import type { BlockProps } from "@/data/types";
import { exportDashboard } from "../application/dash-shared-csv";
import { MetricMenu } from "../application/metrics-gauge-menu";
import { PeriodButtons } from "./chart-chrome";
import { GridTabs, Meter } from "./grid-advanced-shared";
import { InvoiceInitials } from "./grid-advanced-invoice-manager-controls";
import type { DomainColumn } from "./grid-advanced-model-grid";
import { NativeTable } from "./grid-base-engine";
import { initialRule, useLedger } from "./ops-ledger";
import { LedgerGrid, LedgerPager } from "./ops-ledger-grid";
import { RecordDetails, RecordSheet } from "./ops-record";
import { tokenCount } from "./ops-spend-model";
import { CostCards } from "./fleetops-cost-cards";
import {
  costPeriods,
  costViews,
  costActivity,
  costExport,
  costSubset,
  shortDollars,
  spendPace,
  type CostRecord,
} from "./fleetops-cost-model";
import { FleetFrame, FleetRange, QueueTools } from "./fleetops-frame";
import { SpendPlot } from "./fleetops-plots";
import { routeTime } from "./fleetops-routing-model";

function CostStatus({ state }: { state: string }) {
  return (
    <Badge
      size="sm"
      variant={
        state === "Over Budget"
          ? "destructive-light"
          : state === "Nearing Cap"
            ? "warning-light"
            : "success-light"
      }
    >
      {state}
    </Badge>
  );
}
function CostBreakdown({
  record,
  budget,
  anchor,
  close,
}: {
  record: CostRecord;
  budget: boolean;
  anchor: HTMLElement | null;
  close: () => void;
}) {
  return (
    <RecordSheet
      title={budget ? "Budget for " + record.name : record.name}
      description={record.id + " · " + record.scope}
      returnTo={anchor}
      close={close}
    >
      <RecordDetails
        items={[
          ["Owner", record.owner],
          ["Provider", record.provider],
          ["State", <CostStatus key="state" state={record.state} />],
          ["Actual spend", "$" + record.spend.toLocaleString("en-US")],
          ["Allocation", "$" + record.limit.toLocaleString("en-US")],
        ]}
      />
      {budget ? (
        <div className="space-y-3 text-sm">
          <Meter
            label="Budget consumed"
            value={Math.min(100, (100 * record.spend) / record.limit)}
            color={record.spend > record.limit ? "bg-destructive" : "bg-amber-500"}
          />
          <p>
            {record.spend > record.limit ? "Over by " : "Remaining "}
            <strong>${Math.abs(record.limit - record.spend).toLocaleString("en-US")}</strong>
          </p>
          <p className="text-muted-foreground">
            Owners review usage when spend reaches 80% of the allocation.
          </p>
        </div>
      ) : (
        <RecordDetails
          items={[
            ["Tokens", tokenCount(record.millions * 1000000)],
            ["USD per million", record.unit.toFixed(2)],
            ["Updated", record.minutes + " min ago"],
          ]}
        />
      )}
    </RecordSheet>
  );
}
const windows = ["7D", "30D", "90D"];

export default function CostDashboard({ block }: BlockProps) {
  const [period, setPeriod] = useState(costPeriods[1]);
  const [view, setView] = useState(costViews[0]);
  const [revision, setRevision] = useState(0);
  const [muted, setMuted] = useState<string[]>([]);
  const [detail, setDetail] = useState<{
    record: CostRecord;
    budget: boolean;
    anchor: HTMLElement | null;
  } | null>(null);
  const activity = useRef<HTMLDivElement>(null);
  const totals = spendPace(period);
  const records = costActivity(period);
  const index = costPeriods.indexOf(period);
  const columns: DomainColumn<CostRecord>[] = [
    {
      accessorKey: "name",
      header: "Target",
      size: 272,
      cell: ({ row: { original: item } }) => {
        const Icon =
          item.scope === "Provider"
            ? Database
            : item.scope === "Policy"
              ? ShieldCheck
              : item.scope === "Route"
                ? Workflow
                : FileText;
        return (
          <div className="flex items-center gap-2">
            <IconTile size="sm" variant="frame">
              <Icon />
            </IconTile>
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <p className="truncate font-medium">{item.name}</p>
                {muted.includes(item.id) && (
                  <BellOff aria-label="Alerts muted" className="size-3.5 text-muted-foreground" />
                )}
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {item.id} · {item.provider}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "scope",
      header: "Scope",
      size: 108,
      cell: ({ row }) => <Badge variant="secondary">{row.original.scope}</Badge>,
    },
    {
      accessorKey: "owner",
      header: "Owner",
      size: 147,
      cell: ({ row }) => (
        <span className="inline-flex items-center gap-2">
          <InvoiceInitials className="size-6" name={row.original.owner} />
          {row.original.owner}
        </span>
      ),
    },
    {
      accessorKey: "spend",
      header: "Spend",
      size: 141,
      cell: ({ row: { original: item } }) => (
        <div>
          <p className="font-medium">{shortDollars(item.spend)}</p>
          <p className="text-xs text-muted-foreground">
            {Math.round((item.spend * 100) / item.limit)}% of {shortDollars(item.limit)}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "state",
      header: "State",
      size: 126,
      cell: ({ row }) => <CostStatus state={row.original.state} />,
    },
    {
      accessorKey: "unit",
      header: "Unit Cost",
      size: 133,
      cell: ({ row: { original: item } }) => (
        <div>
          <p className="font-medium">${item.unit.toFixed(2)}/1M</p>
          <p className="text-xs text-muted-foreground">
            {tokenCount(item.millions * 1000000)} tokens
          </p>
        </div>
      ),
    },
    {
      accessorKey: "minutes",
      header: "Updated",
      size: 119,
      cell: ({ row }) => (
        <span className="text-muted-foreground">{row.original.minutes} min ago</span>
      ),
    },
    {
      id: "actions",
      header: () => null,
      enableSorting: false,
      size: 48,
      cell: ({ row: { original: item } }) => {
        const quiet = muted.includes(item.id);
        return (
          <MetricMenu
            triggerIcon={Ellipsis}
            label={"Open actions for " + item.name}
            items={[
              {
                name: "Open Activity",
                icon: Eye,
                dialog: true,
                run: (anchor) => setDetail({ record: item, anchor, budget: false }),
              },
              {
                name: "View Budget",
                icon: ChartNoAxesCombined,
                dialog: true,
                run: (anchor) => setDetail({ record: item, anchor, budget: true }),
              },
              {
                name: "Export Row",
                icon: Download,
                run: () => exportDashboard(item.id, [costExport(item, quiet)]),
              },
              {
                name: quiet ? "Unmute Alerts" : "Mute Alerts",
                icon: quiet ? Bell : BellOff,
                separator: true,
                run: () =>
                  setMuted(quiet ? muted.filter((id) => id !== item.id) : [...muted, item.id]),
              },
            ]}
          />
        );
      },
    },
  ];
  const { table, rows, resetPage } = useLedger({
    records: costSubset(records, view),
    columns,
    pageSize: 5,
    order: [{ id: "minutes", desc: false }],
    initial: initialRule("id"),
    fields: (record) => ({ id: record.id }),
  });
  function showView(next: string, jump = false) {
    setView(next);
    resetPage();
    if (jump)
      requestAnimationFrame(() => {
        const tab = activity.current?.querySelector<HTMLElement>("[role=tab][aria-selected=true]");
        tab?.focus({ preventScroll: true });
        activity.current?.scrollIntoView({ block: "start" });
      });
  }
  const summary = totals.routes.map((item) => ({
    Period: period,
    Provider: item.name,
    USD: item.spend,
    Cap: item.limit,
    Tokens: item.millions * 1000000,
    State: item.state,
  }));
  return (
    <main
      aria-label={block.name}
      className="reui-reference mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5 px-4 py-10 min-[380px]:px-8"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">Cost Dashboard</h1>
            <Badge variant="warning-light">{totals.percent}% Cap</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Model spend, token pace, and budget exceptions across Bricklane AI.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FleetRange
            value={period}
            options={costPeriods}
            onChange={(next) => {
              setPeriod(next);
              resetPage();
            }}
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() => exportDashboard("cost-summary", summary)}
          >
            <Download /> Export Summary
          </Button>
          <Button size="sm" onClick={() => showView("Budget Events", true)}>
            <Flag /> Review Events
          </Button>
        </div>
      </header>
      <CostCards period={period} records={records} />
      <div className="grid min-w-0 gap-5 lg:grid-cols-3">
        <FleetFrame
          title="Spend Pace"
          description="Actual spend against budget pace"
          className="lg:col-span-2"
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportDashboard("spend-pace", totals.rows)}
            >
              <Download /> Export
            </Button>
          }
        >
          <FramePanel className="flex min-w-0 flex-1 flex-col justify-between gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <p className="text-xs font-medium tracking-wider text-muted-foreground">
                  {["Last 7 days", "Month to date", "Last 90 days"][index].toUpperCase()}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-2xl font-semibold tracking-tight">
                    {shortDollars(totals.spend, 0)}
                  </strong>
                  <Badge variant="warning-light">{totals.percent}% Cap</Badge>
                </div>
              </div>
              <PeriodButtons
                value={windows[index]}
                label="Spend period"
                options={windows}
                onChange={(next) => {
                  setPeriod(costPeriods[windows.indexOf(next)]);
                  resetPage();
                }}
              />
            </div>
            <SpendPlot rows={totals.rows} />
          </FramePanel>
        </FleetFrame>
        <FleetFrame
          title="Provider Mix"
          description="Spend share by active route"
          actions={
            <Button size="sm" variant="outline" onClick={() => showView("Providers", true)}>
              View All <ArrowUpRight />
            </Button>
          }
        >
          <FramePanel className="flex flex-1 flex-col gap-4">
            <div>
              <p className="text-xs font-medium tracking-wider text-muted-foreground">
                PROVIDER SPEND
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <strong className="text-2xl font-semibold tracking-tight">
                  {shortDollars(totals.spend, 0)}
                </strong>
                <Badge variant="secondary">{totals.routes.length} Routes</Badge>
              </div>
            </div>
            <div className="flex h-3 gap-0.5 overflow-hidden rounded-md" aria-hidden>
              {totals.routes.map((item) => (
                <div
                  key={item.id}
                  style={{ backgroundColor: item.color, flexGrow: item.spend, flexBasis: 0 }}
                />
              ))}
            </div>
            <ul className="flex flex-1 flex-col justify-between divide-y">
              {totals.routes.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-1 py-2"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="size-2 shrink-0 rounded-xs"
                      style={{ backgroundColor: item.color }}
                    />
                    <span>
                      <span className="block text-sm font-medium">{item.name}</span>
                      <span className="block text-xs text-muted-foreground">{item.purpose}</span>
                    </span>
                  </span>
                  <span className="ms-auto text-end">
                    <span className="block text-sm font-medium">{shortDollars(item.spend)}</span>
                    <CostStatus state={item.state} />
                  </span>
                </li>
              ))}
            </ul>
            <p className="flex gap-2 rounded-lg border bg-muted/20 p-3 text-xs text-muted-foreground">
              <ListFilter className="size-4 shrink-0" />
              Harbor has the highest utilization. Cedar and Slate have spare capacity.
            </p>
          </FramePanel>
        </FleetFrame>
      </div>
      <div ref={activity} className="min-w-0 scroll-mt-5">
        <LedgerGrid table={table} empty="No activity in this view.">
          <FleetFrame
            title="Cost Activity"
            description={
              rows.length +
              " records across spend, routing, and prompt owners." +
              (revision ? " Updated " + routeTime(revision) : "")
            }
            actions={
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  exportDashboard(
                    "cost-activity",
                    rows.map((item) => costExport(item, muted.includes(item.id))),
                  )
                }
              >
                <Download /> Export
              </Button>
            }
          >
            <FramePanel className="min-w-0 p-0">
              <GridTabs
                label="Cost activity"
                value={view}
                onChange={showView}
                items={costViews.map((name) => ({ name, count: costSubset(records, name).length }))}
              >
                <NativeTable />
              </GridTabs>
            </FramePanel>
            <LedgerPager />
          </FleetFrame>
        </LedgerGrid>
      </div>
      {detail && <CostBreakdown {...detail} close={() => setDetail(null)} />}
      <QueueTools block={block} refresh={() => setRevision((value) => value + 1)} />
    </main>
  );
}
