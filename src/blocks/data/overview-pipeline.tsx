import { useState } from "react";
import {
  Box,
  ChevronRight,
  Download,
  Ellipsis,
  Flag,
  Home,
  LayoutDashboard,
  Link,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import type { BlockProps } from "@/data/types";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { AvatarGroup, AvatarGroupCount } from "@/components/ui/avatar";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
} from "@/components/ui/breadcrumb";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { CopyValue } from "../application/technical-inspector";
import { MetricMenu } from "../application/metrics-gauge-menu";
import { exportDashboard } from "../application/dash-shared-csv";
import { MiniTrend } from "./sparkline-primitives";
import { DomainGridSurface, useDomainGrid, type SortingState } from "./grid-advanced-model-grid";
import { ConfirmPeople, Initials, PeopleForm } from "./members-controls";
import { usePeoplePanel } from "./members-state";
import { DetailRows, DirectoryDetails } from "./members-details";
import { DealFilters, DealForm, InviteTeammate } from "./overview-pipeline-panels";
import { dealColumns } from "./overview-pipeline-grid";
import {
  newDeal,
  pipeline,
  pipelineMetrics,
  salesTeam,
  visibleDeals,
  type Deal,
} from "./overview-pipeline-model";
import "../reference.css";

type Panel =
  | { kind: "new" | "open" | "edit" | "archive"; deal: Deal }
  | { kind: "share" }
  | { kind: "options" };

function dollars(value: number) {
  return (
    "$" + (value >= 1000000 ? (value / 1000000).toFixed(2) + "M" : Math.round(value / 1000) + "K")
  );
}

function SalesCards({ rows }: { rows: Deal[] }) {
  const { open, total, forecast } = pipelineMetrics(rows);
  const cards = [
    {
      name: "Open Pipeline",
      period: open + " open deals",
      values: [1420000, 1680000, 1530000, 1710000, 1700000, 1860000, 1810000, total],
      format: dollars,
      color: "var(--color-sky-500)",
    },
    {
      name: "Weighted Forecast",
      period: "Next 90 days",
      values: [476000, 502000, 492000, 541000, 548000, 579000, 558000, forecast],
      format: dollars,
      color: "var(--color-emerald-500)",
    },
    {
      name: "Win Rate",
      period: "Last 90 days",
      values: [17, 19, 18, 22, 20, 24, 23, 26],
      format: (n: number) => n + "%",
      color: "var(--color-violet-500)",
    },
  ];
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {cards.map(({ name, period, values, format, color }) => (
        <Card key={name} className="min-w-0 gap-6 pb-6">
          <CardHeader>
            <CardTitle className="text-sm font-semibold">{name}</CardTitle>
          </CardHeader>
          <CardContent className="flex items-end justify-between gap-2">
            <div className="shrink-0">
              <p className="text-xs text-muted-foreground">{period}</p>
              <p className="text-xl font-semibold tracking-tight">
                {format(values[values.length - 1])}
              </p>
            </div>
            <div className="w-[44%] min-w-0">
              <MiniTrend
                label={name}
                area
                color={color}
                height={54}
                values={values}
                format={format}
                tooltips
                keyboard
              />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function PipelineOverview(_props: BlockProps) {
  const [rows, save] = useState(pipeline);
  const [invited, invite] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [stages, setStages] = useState<string[]>([]);
  const [favorite, favorites] = useState(false);
  const [archived, archives] = useState(false);
  const [draft, configure] = useState({ favorite: false, archived: false });
  const [sorting, sort] = useState<SortingState>([{ id: "account", desc: false }]);
  const [pagination, page] = useState({ pageSize: 10, pageIndex: 0 });
  const { panel, show, controls, fallback } = usePeoplePanel<Panel>();
  const data = visibleDeals(rows, search, stages, favorite, archived);
  const first = () => page({ ...pagination, pageIndex: 0 });
  function reset() {
    setSearch("");
    setStages([]);
    favorites(false);
    archives(false);
    first();
    sort([{ id: "account", desc: false }]);
  }
  function replace(deal: Deal) {
    save(rows.map((row) => (row.id === deal.id ? deal : row)));
  }
  function add(deal: Deal) {
    reset();
    sort([]);
    save([deal, ...rows]);
    toast.success(deal.account + " added to the pipeline.");
  }
  const table = useDomainGrid({
    data,
    pagination,
    onPaginationChange: page,
    sorting,
    onSortingChange: (next) => {
      sort(next);
      first();
    },
    columns: dealColumns({
      open: (deal, from) => show({ kind: "open", deal }, from),
      bookmark: (deal) => {
        replace({ ...deal, favorite: !deal.favorite });
        if (favorite) document.getElementById("pipeline-deals")?.focus();
      },
      clone: (deal) => {
        add(newDeal(rows, deal));
        document.getElementById("pipeline-deals")?.focus();
      },
      archive: (deal, from) => show({ kind: "archive", deal }, from),
    }),
  });
  const addFrom = (from: HTMLElement) => show({ kind: "new", deal: newDeal(rows) }, from);
  const deal = panel && "deal" in panel ? panel.deal : null;
  const link = window.location.href;
  const copied = () => toast.success("Dashboard link copied.");
  return (
    <main
      className="reui-reference min-w-0 bg-background text-sm text-foreground"
      aria-label="CRM Sales Dashboard"
    >
      <header className="flex min-h-12 flex-wrap items-center justify-between gap-1 border-b px-3 py-2 sm:px-4">
        <Breadcrumb>
          <BreadcrumbList>
            {(
              [
                ["Home", Home],
                ["CRM", LayoutDashboard],
              ] as const
            ).map(([name, Icon]) => (
              <BreadcrumbItem key={name}>
                {name === "CRM" && <span aria-hidden>/</span>}
                <BreadcrumbLink asChild>
                  <button
                    className="inline-flex items-center gap-1.5"
                    aria-label={name}
                    onClick={() => {
                      reset();
                      if (name === "CRM") document.getElementById("pipeline-deals")?.focus();
                    }}
                  >
                    <Icon className="size-3.5" />
                    <span className="hidden sm:inline">{name}</span>
                  </button>
                </BreadcrumbLink>
              </BreadcrumbItem>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
        <div className="flex items-center gap-1 sm:gap-2">
          <AvatarGroup className="me-1 -space-x-2 sm:me-2">
            {salesTeam.slice(0, 3).map((name) => (
              <Initials key={name} size="sm" name={name} />
            ))}
            <AvatarGroupCount className="text-[10px]">+{6 + invited.length}</AvatarGroupCount>
          </AvatarGroup>
          <InviteTeammate invited={invited} save={invite} />
          <Button
            ref={fallback}
            size="sm"
            className="max-sm:size-8 max-sm:p-0"
            aria-label="Add Deal"
            onClick={(event) => addFrom(event.currentTarget)}
          >
            <Plus />
            <span className="hidden sm:inline">Add Deal</span>
          </Button>
          <MetricMenu
            label="More options"
            triggerIcon={Ellipsis}
            items={[
              {
                name: "Copy link",
                icon: Link,
                run: (from) => {
                  if (!navigator.clipboard?.writeText) show({ kind: "share" }, from);
                  else
                    void navigator.clipboard
                      .writeText(link)
                      .then(copied, () => show({ kind: "share" }, from));
                },
              },
              {
                name: "Share",
                icon: Share2,
                dialog: true,
                run: (from) => show({ kind: "share" }, from),
              },
              {
                name: "Export",
                icon: Download,
                disabled: !data.length,
                run: () =>
                  exportDashboard(
                    "pipeline",
                    table.getSortedRowModel().rows.map(({ original: row }) => ({
                      Account: row.account,
                      Domain: row.domain,
                      Owner: row.owner,
                      Type: row.motion,
                      Stage: row.stage,
                      Start: row.start,
                      Close: row.close,
                      Probability: row.probability,
                      USD: row.amount,
                      Favorite: row.favorite ? "Yes" : "No",
                    })),
                  ),
              },
              {
                name: "Refresh",
                icon: RefreshCw,
                run: () => {
                  reset();
                  toast.success("Local pipeline refreshed.");
                },
              },
              {
                name: "Settings",
                icon: Settings,
                separator: true,
                dialog: true,
                run: (from) => {
                  configure({ favorite, archived });
                  show({ kind: "options" }, from);
                },
              },
            ]}
          />
        </div>
      </header>
      <div className="mx-auto grid max-w-[72rem] min-w-0 gap-8 px-4 py-6 sm:px-8 sm:py-8">
        <h1 className="sr-only">CRM Sales Dashboard</h1>
        <SalesCards rows={rows} />
        <section className="min-w-0" aria-labelledby="pipeline-deals">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Flag className="size-4 fill-amber-400 text-amber-400" />
              CRM
              <ChevronRight className="size-3.5" />
              <Box className="size-4" />
              <h2 id="pipeline-deals" tabIndex={-1} className="font-medium text-foreground">
                {archived ? "Archived deals" : favorite ? "Favorite deals" : "Deals"}
              </h2>
            </div>
            <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
              <InputGroup className="w-full min-[375px]:w-48">
                <InputGroupAddon>
                  <Search />
                </InputGroupAddon>
                <InputGroupInput
                  aria-label="Search deals"
                  placeholder="Search deals..."
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    first();
                  }}
                />
              </InputGroup>
              <DealFilters
                order={sorting[0]?.id || ""}
                sort={(id) => {
                  sort([{ id, desc: sorting[0]?.id === id ? !sorting[0].desc : false }]);
                  first();
                }}
                selected={stages}
                filter={(next) => {
                  setStages(next);
                  first();
                }}
              />
              <Button size="sm" onClick={(event) => addFrom(event.currentTarget)}>
                Add Deal
              </Button>
            </div>
          </div>
          <DomainGridSurface
            table={table}
            layout={{ dense: true }}
            className="border-t"
            scrollArea="horizontal"
            paginationControls={{ noun: "deals", sizes: [5, 10, 20, 50] }}
          />
        </section>
      </div>
      {panel?.kind === "share" && (
        <PeopleForm
          title="Share dashboard"
          description="The link opens the original demo. Local deals and invitations stay in this tab."
          controls={controls}
          accept="Done"
          submit={controls.close}
        >
          <div className="flex items-center gap-2">
            <Input
              value={link}
              readOnly
              aria-label="Dashboard link"
              onFocus={(event) => event.currentTarget.select()}
            />
            <CopyValue label="Copy dashboard link" value={link} onCopy={copied} />
          </div>
        </PeopleForm>
      )}
      {panel?.kind === "options" && (
        <PeopleForm
          title="Pipeline settings"
          description="Choose which deals appear in the table and export."
          controls={controls}
          accept="Apply"
          submit={() => {
            first();
            favorites(draft.favorite);
            archives(draft.archived);
            controls.close();
          }}
        >
          <label className="flex justify-between gap-2">
            Favorites only
            <Switch
              checked={draft.favorite}
              onCheckedChange={(favorite) => configure({ ...draft, favorite })}
            />
          </label>
          <label className="flex justify-between gap-2">
            Show archived deals
            <Switch
              checked={draft.archived}
              onCheckedChange={(archived) => configure({ ...draft, archived })}
            />
          </label>
          {invited.length > 0 && (
            <div className="text-sm wrap-anywhere">
              <strong>Local invitations</strong>
              {invited.map((email) => (
                <p key={email}>{email}</p>
              ))}
            </div>
          )}
        </PeopleForm>
      )}
      {deal && (panel?.kind === "new" || panel?.kind === "edit") && (
        <DealForm
          controls={controls}
          create={panel.kind === "new"}
          initial={deal}
          save={(next) => {
            if (panel.kind === "new") add(next);
            else replace(next);
            controls.close();
          }}
        />
      )}
      {deal && panel?.kind === "archive" && (
        <ConfirmPeople
          title={deal.archived ? "Restore deal?" : "Archive deal?"}
          description={
            deal.account +
            (deal.archived
              ? " will return to the active pipeline."
              : " can be restored from archived deals in Settings.")
          }
          controls={controls}
          destructive={!deal.archived}
          accept={deal.archived ? "Restore" : "Archive"}
          onAccept={() => replace({ ...deal, archived: !deal.archived })}
        />
      )}
      {deal && panel?.kind === "open" && (
        <DirectoryDetails
          controls={controls}
          title={deal.account}
          description={deal.domain}
          actions={<Button onClick={() => show({ kind: "edit", deal })}>Edit deal</Button>}
        >
          <div className="p-4">
            <DetailRows
              rows={[
                ["Account type", deal.motion],
                ["Owner", deal.owner],
                ["Stage", deal.stage],
                ["Estimated value", "$" + deal.amount.toLocaleString("en-US")],
                ["Probability", deal.probability + "%"],
                ["Start", deal.start],
                ["Close", deal.close],
              ]}
            />
          </div>
        </DirectoryDetails>
      )}
    </main>
  );
}
