import { useState } from "react";
import {
  BriefcaseBusiness,
  CalendarClock,
  Clock,
  Copy,
  Inbox,
  CircleCheck,
  Download,
  Ellipsis,
  Eye,
  Flag,
  Funnel,
  LayoutGrid,
  List,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import type { BlockProps } from "@/data/types";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { exportDashboard } from "../application/dash-shared-csv";
import { MetricMenu } from "../application/metrics-gauge-menu";
import { type DomainColumn, type DomainTable } from "./grid-advanced-model-grid";
import { GridTabs } from "./grid-advanced-shared";
import { NativeTable } from "./grid-base-engine";
import { Identity } from "./grid-base-common";
import { LedgerFilters, LedgerGrid, LedgerPager } from "./ops-ledger-grid";
import { choiceField, copyLedgerId, initialRule, useLedger } from "./ops-ledger";
import { RecordDetails, RecordSheet } from "./ops-record";
import {
  initialPrompts,
  stagePercent,
  promptExport,
  promptInTab,
  promptOwners,
  promptTabs,
  reviewPrompt,
  type Prompt,
  type PromptTab,
} from "./ops-prompts-model";

const filters = [
  choiceField("risk", "Risk", ["Critical", "High", "Medium", "Low"]),
  choiceField("owner", "Owner", Object.keys(promptOwners)),
  choiceField("status", "Status", ["Review required", "Draft", "Live", "Ready", "Stale"]),
  choiceField("check", "Check", ["Safety", "Owner", "Evaluation", "Routing"]),
];

function Signal({ value }: { value: string }) {
  const tone = /Critical|Safety|Stale/.test(value)
    ? "bg-rose-500"
    : /High|Review required/.test(value)
      ? "bg-amber-500"
      : /Ready|Routing|Live/.test(value)
        ? "bg-emerald-500"
        : /Evaluation|Owner/.test(value)
          ? "bg-violet-500"
          : /Medium|Draft/.test(value)
            ? "bg-sky-500"
            : "bg-zinc-400";
  return (
    <Badge variant="outline" className="gap-1 px-1.5 font-normal">
      <span className={cn("size-1.5 rounded-full", tone)} />
      {value}
    </Badge>
  );
}

function Display({
  table,
  compact,
  change,
}: {
  table: DomainTable<Prompt>;
  compact: boolean;
  change: (value: boolean) => void;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size="sm" variant="outline">
          <SlidersHorizontal /> Display
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="reui-reference w-60 gap-3">
        <div className="font-medium">Display</div>
        <label className="flex items-center justify-between gap-2">
          Compact rows{" "}
          <Switch checked={compact} onCheckedChange={change} aria-label="Compact rows" />
        </label>
        <p className="border-t pt-2 text-xs text-muted-foreground">Columns</p>
        {table
          .getAllLeafColumns()
          .filter((col) => col.getCanHide())
          .map((col) => (
            <label key={col.id} className="flex items-center justify-between gap-2">
              {col.columnDef.meta?.headerTitle}
              <Switch
                size="sm"
                aria-label={col.columnDef.meta?.headerTitle}
                checked={col.getIsVisible()}
                onCheckedChange={(value) => col.toggleVisibility(value)}
              />
            </label>
          ))}
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            table.resetColumnVisibility();
            change(false);
          }}
        >
          Reset display
        </Button>
      </PopoverContent>
    </Popover>
  );
}

export default function PromptQueue({ block }: BlockProps) {
  const [items, setItems] = useState(initialPrompts);
  const [tab, setTab] = useState<PromptTab>("Overview");
  const [cards, setCards] = useState(false);
  const [filtering, setFiltering] = useState(true);
  const [compact, setCompact] = useState(false);
  const [inspector, setInspector] = useState<{ id: string; anchor: HTMLElement | null } | null>(
    null,
  );
  const active = items.find((item) => item.id === inspector?.id);

  function change(item: Prompt, status: "Ready" | "Stale") {
    setItems((previous) => reviewPrompt(previous, item.id, status));
    toast.success(item.name + " marked " + status.toLowerCase());
  }

  function actions(item: Prompt) {
    const open = (anchor: HTMLElement | null) => setInspector({ id: item.id, anchor });
    return (
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon-xs"
          aria-label={"Open " + item.name}
          onClick={(event) => open(event.currentTarget)}
        >
          <Eye />
        </Button>
        <Button
          variant="outline"
          size="icon-xs"
          aria-label={"Mark " + item.name + " ready"}
          disabled={item.status === "Ready"}
          onClick={() => change(item, "Ready")}
        >
          <CircleCheck />
        </Button>
        <MetricMenu
          label={"More actions for " + item.name}
          triggerVariant="outline"
          triggerIcon={Ellipsis}
          items={[
            { name: "Copy ID", icon: Copy, run: () => void copyLedgerId(item.id) },
            {
              name: "Flag stale",
              icon: Flag,
              disabled: item.status === "Stale",
              run: () => change(item, "Stale"),
            },
          ]}
        />
      </div>
    );
  }

  const columns: DomainColumn<Prompt>[] = [
    {
      accessorKey: "name",
      header: "Prompt",
      enableHiding: false,
      size: 340,
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div>
            <p className="font-medium">{item.name}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {item.provider} {item.checkId} · Updated Jun {item.updated}, 2026
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: "owner",
      header: "Owner",
      size: 220,
      cell: ({ row }) => (
        <Identity
          name={row.original.owner}
          detail={promptOwners[row.original.owner]}
          photo={false}
        />
      ),
    },
    {
      accessorKey: "risk",
      header: "Risk",
      size: 120,
      cell: ({ row }) => <Signal value={row.original.risk} />,
    },
    {
      accessorKey: "status",
      header: "Status",
      size: 148,
      cell: ({ row }) => <Signal value={row.original.status} />,
    },
    {
      accessorKey: "check",
      header: "Check",
      size: 132,
      cell: ({ row }) => <Signal value={row.original.check} />,
    },
    {
      accessorKey: "due",
      header: "Due",
      size: 119,
      cell: ({ row }) => "Jun " + row.original.due + ", 2026",
    },
    {
      id: "actions",
      header: "Actions",
      size: 122,
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => actions(row.original),
    },
  ];

  const { table, rows, query, update, resetPage } = useLedger({
    records: items.filter((item) => promptInTab(item, tab)),
    columns,
    pageSize: 10,
    order: [{ id: "due", desc: false }],
    initial: initialRule("risk", "is"),
    fields: ({ risk, status, owner, check }) => ({ risk, status, owner, check }),
  });
  const visible = (id: string) => table.getColumn(id)?.getIsVisible();
  const empty = "No prompts in this queue match your filters.";
  return (
    <main
      aria-label={block.name}
      className="reui-reference mx-auto w-full min-w-0 max-w-7xl px-4 py-12 min-[370px]:px-8"
    >
      <LedgerGrid table={table} compact={compact} empty={empty}>
        <header className="flex flex-wrap items-center justify-between gap-2.5 border-b py-2.5">
          <h1 className="flex items-center gap-2 text-sm font-medium">
            <BriefcaseBusiness className="size-4 text-muted-foreground" />
            Prompt Queue
          </h1>
          <div className="flex min-w-0 flex-wrap gap-2">
            <ToggleGroup
              aria-label="Prompt queue view"
              type="single"
              variant="outline"
              size="sm"
              spacing={0}
              value={cards ? "cards" : "list"}
              onValueChange={(value) => {
                if (value) setCards(value === "cards");
              }}
            >
              <ToggleGroupItem value="cards" aria-label="Card view">
                <LayoutGrid />
              </ToggleGroupItem>
              <ToggleGroupItem value="list" aria-label="List view">
                <List />
              </ToggleGroupItem>
            </ToggleGroup>
            <Button
              size="sm"
              variant="outline"
              aria-pressed={filtering}
              onClick={() => setFiltering((open) => !open)}
            >
              <Funnel /> Filter
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!rows.length}
              onClick={() => exportDashboard("prompt-registry", rows.map(promptExport))}
            >
              <Download /> Export
            </Button>
            <Display table={table} compact={compact} change={setCompact} />
          </div>
        </header>
        <div className="min-w-0 [&_[role=tablist]]:flex-nowrap [&_[role=tablist]]:overflow-x-auto [&_[role=tablist]]:px-1">
          <GridTabs
            label="Prompt queue"
            value={tab}
            items={[...promptTabs]}
            onChange={(value) => {
              setTab(value as PromptTab);
              resetPage();
            }}
          >
            {filtering && (
              <LedgerFilters
                compact
                label="Add prompt filter"
                query={query}
                update={update}
                fields={filters}
              />
            )}
            {cards ? (
              <div className="grid gap-3 py-4 md:grid-cols-2 md:px-6 lg:grid-cols-3">
                {!rows.length && (
                  <p
                    role="status"
                    className="col-span-full py-12 text-center text-sm text-muted-foreground"
                  >
                    {empty}
                  </p>
                )}
                {table.getRowModel().rows.map(({ original: item }) => (
                  <Card key={item.id} className="min-w-0 gap-0 overflow-hidden py-0 shadow-none">
                    <CardHeader className={cn("block space-y-2 border-b p-4", compact && "py-2")}>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="me-auto text-xs text-muted-foreground">WQ {item.id}</span>
                        {visible("risk") && <Signal value={item.risk} />}
                        {actions(item)}
                      </div>
                      <CardTitle className="text-sm">{item.name}</CardTitle>
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Inbox className="size-3.5" />
                        {item.provider} {item.checkId}
                      </p>
                    </CardHeader>
                    <CardContent
                      className={cn("flex flex-col gap-3 p-4 text-sm", compact && "py-2")}
                    >
                      <div className="flex flex-wrap gap-2">
                        {visible("status") && <Signal value={item.status} />}
                        {visible("check") && <Signal value={item.check} />}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {visible("owner") && (
                          <Identity
                            name={item.owner}
                            detail={promptOwners[item.owner]}
                            photo={false}
                          />
                        )}
                        {visible("due") && (
                          <span className="text-xs text-muted-foreground">
                            {item.updated === item.due
                              ? "Same day"
                              : item.due - item.updated + "d window"}
                          </span>
                        )}
                      </div>
                      {visible("status") && (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex justify-between gap-2 text-xs">
                            <span className="text-muted-foreground">Stage</span>
                            {item.status} - {stagePercent(item.status)}%
                          </div>
                          <Progress
                            aria-label="Prompt stage progress"
                            value={stagePercent(item.status)}
                            className={cn(
                              "h-1.5",
                              item.status === "Stale"
                                ? "[&>*]:bg-rose-500"
                                : item.status === "Draft"
                                  ? "[&>*]:bg-sky-500"
                                  : item.status === "Review required"
                                    ? "[&>*]:bg-amber-500"
                                    : "[&>*]:bg-emerald-500",
                            )}
                          />
                        </div>
                      )}
                    </CardContent>
                    <CardFooter className="mt-auto flex flex-wrap divide-x border-t bg-muted/40 p-0">
                      {visible("due") && (
                        <div className="min-w-28 flex-1 px-3 py-2 text-sm">
                          <p className="flex items-center gap-2 text-xs text-muted-foreground">
                            <CalendarClock className="size-3.5" />
                            Due
                          </p>
                          Jun {item.due}, 2026
                        </div>
                      )}
                      <div className="min-w-28 flex-1 px-3 py-2 text-sm text-muted-foreground">
                        <p className="flex items-center gap-2 text-xs">
                          <Clock className="size-3.5" />
                          Updated
                        </p>
                        Jun {item.updated}, 2026
                      </div>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            ) : (
              <NativeTable />
            )}
            <div className="border-t">
              <LedgerPager noun="prompts" />
            </div>
          </GridTabs>
        </div>
      </LedgerGrid>
      {active && inspector && (
        <RecordSheet
          title={active.name}
          description={active.provider + " · " + active.checkId}
          returnTo={inspector.anchor}
          close={() => setInspector(null)}
          footer={
            <>
              <Button
                variant="outline"
                disabled={active.status === "Stale"}
                onClick={() => change(active, "Stale")}
              >
                Flag stale
              </Button>
              <Button disabled={active.status === "Ready"} onClick={() => change(active, "Ready")}>
                Mark ready
              </Button>
            </>
          }
        >
          <Identity name={active.owner} detail={promptOwners[active.owner]} photo={false} />
          <RecordDetails
            items={[
              ["Risk", <Signal key="risk" value={active.risk} />],
              ["Status", <Signal key="status" value={active.status} />],
              ["Check", active.check],
              ["Due", "Jun " + active.due + ", 2026"],
            ]}
          />
          <div className="space-y-2">
            <h2 className="font-medium">Review history</h2>
            <p className="text-muted-foreground">Updated Jun {active.updated}, 2026</p>
            {active.history.map((line, index) => (
              <p key={index}>{line}</p>
            ))}
          </div>
        </RecordSheet>
      )}
    </main>
  );
}
