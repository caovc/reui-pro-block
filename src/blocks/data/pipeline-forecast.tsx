import {
  ArrowRight,
  CalendarOff,
  ChartLine,
  ChevronDown,
  Clock,
  TriangleAlert,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TabsContent } from "@/components/ui/tabs";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { PipelineBoard } from "./pipeline-board";
import { Initial, PipelineNotice, SalesTeam } from "./pipeline-common";
import { PipelineActions, PipelineViews } from "./pipeline-controls";
import { usePipeline, toggle, type PipelineState } from "./pipeline-manager";
import { reps } from "./pipeline-workspace-data";
import {
  abbreviated,
  dealsSummary,
  pipelineSummary,
  signals,
  target,
} from "./pipeline-workspace-model";
import { PipelineGrid } from "./pipeline-workspace-grid";
import { PipelinePanel } from "./pipeline-workspace-panel";

function Attainment({ state }: { state: PipelineState }) {
  const { won, commit, best, called, gap, percent, pace } = dealsSummary(state.rows);
  const parts = [
    { title: "Won", amount: won, color: "bg-emerald-500" },
    { title: "Commit", amount: commit, color: "bg-blue-600" },
    { title: "Best case", amount: best, color: "bg-blue-400" },
  ];
  const covered = best >= gap;
  return (
    <section
      aria-label="Q3 call"
      className="flex min-w-0 flex-col gap-4 border-b px-3 py-4 sm:px-4 lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <p className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-3xl">
            {abbreviated(called)}{" "}
            <span className="font-medium text-muted-foreground">called of</span>{" "}
            {abbreviated(target)}
          </p>
          <Badge
            radius="full"
            variant={gap === 0 ? "success-light" : "warning-light"}
            className="gap-1 text-xs"
          >
            <TrendingUp className="size-3" />
            {!gap
              ? "Target reached"
              : covered
                ? "Gap covered by best case"
                : abbreviated(gap - best) + " gap after best case"}
          </Badge>
        </div>
        <div className="mt-1.5 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{percent}%</span> attainment{" "}
          <span className="mx-1 text-muted-foreground/50">•</span> Week 2 of 13
        </div>
      </div>
      <div className="w-full max-w-md space-y-1.5 lg:shrink-0">
        <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {parts.map(({ title, amount, color }) => (
            <div key={title} className="flex items-center gap-1.5">
              <dt className="flex items-center gap-1.5 text-muted-foreground">
                <span className={cn("h-2 w-3.5 rounded-full", color)} />
                {title}
              </dt>
              <dd className="font-medium">
                {title === "Best case" && "+"}
                {abbreviated(amount)}
              </dd>
            </div>
          ))}
        </dl>
        <div
          className="relative flex h-2 overflow-hidden rounded-full bg-muted"
          role="meter"
          aria-label="Q3 attainment"
          aria-valuemin={0}
          aria-valuenow={Math.min(100, percent)}
          aria-valuemax={100}
          aria-valuetext={percent + "% attainment"}
        >
          {parts.map(({ title, amount, color }) => (
            <span
              key={title}
              className={cn("shrink-0", color)}
              style={{ width: (100 * amount) / target + "%" }}
            />
          ))}
          <span
            className="absolute inset-y-0 border-l border-background/50"
            style={{ left: (100 * pace) / target + "%" }}
          />
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>
            Pace <strong className="font-medium text-foreground">{abbreviated(pace)}</strong>
          </span>
          <span>
            Gap <strong className="font-medium text-foreground">{abbreviated(gap)}</strong>
          </span>
        </div>
      </div>
    </section>
  );
}

function Owners({ state }: { state: PipelineState }) {
  const visible = state.owners.length ? state.owners : reps;
  const title =
    state.owners.length === 0
      ? "All reps"
      : state.owners.length === 1
        ? state.owners[0]
        : state.owners.length + " reps";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 min-w-0 gap-1.5 px-2 max-[350px]:w-[4.5rem]"
          aria-label={"Filter by rep, " + title}
        >
          <SalesTeam names={visible.slice(0, 3)} />
          <span className="max-lg:hidden">{title}</span>
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="reui-reference w-72 max-w-[calc(100vw-1rem)]">
        <DropdownMenuGroup aria-label="Filter by Rep">
          <DropdownMenuLabel>Filter by Rep</DropdownMenuLabel>
          {reps.map((name) => {
            const { open, amount } = pipelineSummary(state.all.filter((row) => row.owner === name));
            return (
              <DropdownMenuCheckboxItem
                key={name}
                checked={state.owners.includes(name)}
                onSelect={(e) => e.preventDefault()}
                onCheckedChange={() => {
                  state.setOwners(toggle(state.owners, name));
                  state.select([]);
                }}
              >
                <Initial name={name} className="size-5" />
                <span className="min-w-0 truncate">{name}</span>
                <span className="ms-auto shrink-0 text-xs text-muted-foreground">
                  {open} open, {abbreviated(amount)}
                </span>
              </DropdownMenuCheckboxItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
const signalIcons = [ArrowRight, CalendarOff, TriangleAlert, Clock];
function Hygiene({ state }: { state: PipelineState }) {
  return (
    <div className="order-1 min-w-0 max-w-full basis-full overflow-x-auto [scrollbar-width:thin] min-[1390px]:order-none min-[1390px]:basis-auto min-[1390px]:border-s min-[1390px]:ps-2">
      <ButtonGroup aria-label="Forecast hygiene">
        {signals.map((name, i) => {
          const Icon = signalIcons[i];
          const active = state.flags.includes(name);
          const count = state.counts(name);
          return (
            <Button
              aria-label={name + ", " + count + " deals"}
              aria-pressed={active}
              key={name}
              onClick={() => {
                state.setFlags(toggle(state.flags, name));
                state.select([]);
              }}
              variant="outline"
              className="h-8 gap-1.5 px-2 aria-pressed:bg-muted"
            >
              <Icon
                className={name === "Overdue activity" ? "text-destructive" : "text-amber-500"}
              />
              {name}
              <span className="text-muted-foreground">{count}</span>
            </Button>
          );
        })}
      </ButtonGroup>
    </div>
  );
}

export default function PipelineForecast({ block }: BlockProps) {
  const state = usePipeline(true);
  return (
    <main
      aria-label="Forecast call"
      className="reui-reference min-h-dvh w-full min-w-0 bg-background text-sm"
    >
      <h1 className="sr-only">{block.name}</h1>
      <header className="flex min-w-0 items-center gap-2 px-3 pt-3 sm:px-4 sm:pt-4">
        <IconTile size="sm" variant="elevated" className="max-sm:hidden">
          <ChartLine />
        </IconTile>
        <h2 className="shrink-0 text-base font-semibold">Q3 Forecast</h2>
        <span className="text-muted-foreground/50 max-[350px]:hidden">•</span>
        <p className="truncate text-muted-foreground max-[350px]:hidden">Team call, ends Sep 30</p>
        <PipelineActions state={state} />
      </header>
      <PipelineNotice message={state.notice} />
      <Attainment state={state} />
      <PipelineViews
        state={state}
        owners={<Owners state={state} />}
        hygiene={<Hygiene state={state} />}
      >
        <TabsContent value="Board" className="min-w-0">
          <PipelineBoard state={state} />
        </TabsContent>
        <TabsContent value="Table" className="min-w-0">
          <PipelineGrid state={state} />
        </TabsContent>
      </PipelineViews>
      <PipelinePanel state={state} />
    </main>
  );
}
