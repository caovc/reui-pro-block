import { useState } from "react";
import { Brain, Copy, Database, Ellipsis, Eye, FileDown, Plus } from "lucide-react";
import { toast } from "sonner";
import type { BlockProps } from "@/data/types";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameHeader, FrameTitle, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { createFilterQuery } from "@/components/reui/filters/filters-query";
import type { FilterField } from "@/components/reui/filters/filters-types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { exportDashboard } from "../application/dash-shared-csv";
import { MetricMenu } from "../application/metrics-gauge-menu";
import { invoiceDate, invoiceMoney } from "./grid-advanced-invoice-manager-model";
import { domainSelectionColumn, type DomainColumn } from "./grid-advanced-model-grid";
import { NativeTable } from "./grid-base-engine";
import { LedgerColumns, LedgerFilters, LedgerGrid, LedgerPager } from "./ops-ledger-grid";
import { choiceField, searchField, copyLedgerId, initialRule, useLedger } from "./ops-ledger";
import {
  budgets,
  initialSpend,
  tokenCount,
  tokenExport,
  tokenPools,
  tokenProvider,
  tokenPrompt,
  tokenPrompts,
  type TokenSpend,
} from "./ops-spend-model";
import { FollowUps, NewUsage, UsageDetail } from "./ops-spend-panels";

const filters: FilterField[] = [
  searchField("id", "Usage ID"),
  {
    ...choiceField(
      "provider",
      "Provider",
      tokenPools.map((pool) => pool.name),
    ),
    icon: <Brain />,
    operators: [
      { value: "contains", label: "contains" },
      { value: "is_not", label: "is not" },
    ],
  },
  choiceField(
    "prompt",
    "Prompt",
    tokenPrompts.map((item) => item.name),
  ),
  choiceField("date", "Date", ["Jun 10", "Jun 11", "Jun 12"]),
  choiceField("budget", "Budget", budgets),
];
const sample = initialSpend();

export default function TokenLedger({ block }: BlockProps) {
  const [rows, setRows] = useState(sample);
  const [panel, setPanel] = useState<{ entry?: TokenSpend; anchor: HTMLElement | null } | null>(
    null,
  );
  const close = () => setPanel(null);

  const columns: DomainColumn<TokenSpend>[] = [
    { ...domainSelectionColumn<TokenSpend>((entry) => entry.id), size: 36 },
    {
      accessorKey: "id",
      header: "Usage ID",
      size: 150,
      cell: ({ row: { original: item } }) => (
        <div className="space-y-1">
          <button
            className="block rounded-sm font-mono text-xs hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            onClick={(event) => setPanel({ entry: item, anchor: event.currentTarget })}
          >
            {item.id}
          </button>
          <div className="text-xs text-muted-foreground">{invoiceDate(item.date)}</div>
        </div>
      ),
    },
    {
      id: "provider",
      accessorFn: (token) => tokenProvider(token).name,
      header: "Provider",
      size: 286,
      cell: ({ row: { original: item } }) => {
        const pool = tokenProvider(item);
        return (
          <div className="flex items-center gap-2">
            <IconTile size="sm" variant="frame">
              {pool.id === "PROV-3311" ? <Brain /> : <Database />}
            </IconTile>
            <div className="min-w-0">
              <p className="truncate font-medium">{pool.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {pool.id} · {pool.team}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      id: "prompt",
      accessorFn: (entry) => tokenPrompt(entry).name,
      header: "Prompt",
      size: 185,
      cell: ({ row: { original: item } }) => (
        <div>
          <p className="truncate font-medium" title={tokenPrompt(item).name}>
            {tokenPrompt(item).name}
          </p>
          <p className="text-xs text-muted-foreground">{item.prompt}</p>
        </div>
      ),
    },
    {
      accessorKey: "input",
      header: "Input",
      size: 108,
      cell: ({ row }) => <strong className="font-medium">{tokenCount(row.original.input)}</strong>,
    },
    {
      accessorKey: "output",
      header: "Output",
      size: 108,
      cell: ({ row }) => <strong className="font-medium">{tokenCount(row.original.output)}</strong>,
    },
    {
      accessorKey: "cents",
      header: "Cost",
      size: 120,
      cell: ({ row: { original: item } }) => (
        <span
          className={cn(
            "font-medium tabular-nums",
            item.budget === "Over Budget"
              ? "text-destructive"
              : item.budget === "Within Budget" && "text-emerald-600 dark:text-emerald-400",
          )}
        >
          {invoiceMoney(item.cents, "USD", true)}
        </span>
      ),
    },
    {
      accessorKey: "budget",
      header: "Budget",
      size: 139,
      cell: ({ row: { original: item } }) => (
        <div className="space-y-1">
          <Badge
            variant="outline"
            className={cn(
              "px-1.5 font-normal",
              item.budget === "Over Budget"
                ? "text-destructive"
                : item.budget === "Within Budget"
                  ? "text-emerald-800 dark:text-emerald-300"
                  : "text-amber-800 dark:text-amber-300",
            )}
          >
            {item.budget}
          </Badge>
          <p className="text-xs text-muted-foreground">{item.cap}% cap</p>
        </div>
      ),
    },
    {
      id: "actions",
      header: () => null,
      enableSorting: false,
      enableHiding: false,
      size: 48,
      cell: ({ row: { original: item } }) => (
        <MetricMenu
          label={"Usage row actions for " + item.id}
          triggerIcon={Ellipsis}
          items={[
            {
              name: "Inspect Usage",
              icon: Eye,
              dialog: true,
              run: (anchor) => setPanel({ entry: item, anchor }),
            },
            { name: "Copy ID", icon: Copy, run: () => void copyLedgerId(item.id) },
          ]}
        />
      ),
    },
  ];
  const ledger = useLedger({
    columns,
    records: rows,
    pageSize: 5,
    order: [{ id: "cents", desc: true }],
    initial: initialRule("provider"),
    fields: (item) => ({
      id: item.id,
      provider: tokenProvider(item).name,
      prompt: tokenPrompt(item).name,
      date: invoiceDate(item.date),
      budget: item.budget,
    }),
  });
  const { table, query, update, selected } = ledger;
  const exported = selected.length ? selected : ledger.rows;

  return (
    <main
      aria-label={block.name}
      className="reui-reference mx-auto w-full min-w-0 max-w-7xl px-3 py-12 min-[370px]:px-8"
    >
      <LedgerGrid table={table} dividers empty="No usage entries match your filters.">
        <Frame className="min-w-0">
          <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2 px-3 py-1.5">
            <div>
              <FrameTitle>
                <h1>Token Ledger</h1>
              </FrameTitle>
              <p className="mt-0.5 text-xs text-muted-foreground" role="status">
                {ledger.rows.length} rows · Jun 10 to Jun 12
                {selected.length ? " · " + selected.length + " selected" : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={(event) => setPanel({ anchor: event.currentTarget })}
              >
                <Plus /> Add Entry
              </Button>
              <Button
                size="sm"
                disabled={!exported.length}
                onClick={() => exportDashboard("token-ledger", exported.map(tokenExport))}
              >
                <FileDown /> Export CSV
              </Button>
            </div>
          </FrameHeader>
          <FramePanel className="min-w-0 p-0">
            <LedgerFilters fields={filters} query={query} update={update}>
              <LedgerColumns table={table} />
            </LedgerFilters>
            <NativeTable />
          </FramePanel>
          <LedgerPager />
        </Frame>
      </LedgerGrid>
      <FollowUps inspect={(index, anchor) => setPanel({ entry: sample[index], anchor })} />
      {panel &&
        (panel.entry ? (
          <UsageDetail entry={panel.entry} returnTo={panel.anchor} close={close} />
        ) : (
          <NewUsage
            rows={rows}
            returnTo={panel.anchor}
            close={close}
            save={(entry) => {
              setRows((current) => [entry, ...current]);
              update(createFilterQuery());
              table.setSorting([]);
              toast.success("Added " + entry.id);
              close();
            }}
          />
        ))}
    </main>
  );
}
