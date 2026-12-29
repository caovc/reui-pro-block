import { useState } from "react";
import {
  ArrowLeft,
  Bell,
  BellOff,
  Check,
  CircleDashed,
  Copy,
  Ellipsis,
  MessageSquareText,
  PanelRight,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperSeparator,
  StepperTrigger,
} from "@/components/reui/stepper";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MetricMenu } from "../application/metrics-gauge-menu";
import { FinanceSelect } from "./grid-advanced-finance-controls";
import { invoiceDate } from "./grid-advanced-invoice-manager-model";
import { DeskFacts, DeskLines } from "./pipeline-desk-lines";
import { Dot, Initial, SalesTeam } from "./pipeline-common";
import { age, changeStage, follow, stale, totals, type DeskDeal } from "./pipeline-desk-model";
import {
  closed,
  deskTeam,
  dollars,
  probability,
  salesStages,
  selectOptions,
  weighted,
  type Stage,
  type Touch,
} from "./pipeline-record-model";
import { cn } from "@/lib/utils";

function SalesPath({ stage, onChange }: { stage: Stage; onChange: (stage: Stage) => void }) {
  const [open, setOpen] = useState(false);
  const current = closed(stage) ? 5 : salesStages.indexOf(stage) + 1;
  return (
    <Stepper
      role="navigation"
      aria-label="Deal stage"
      value={current}
      onValueChange={(step) => {
        if (step === 5) setOpen(true);
        else onChange(salesStages[step - 1]);
      }}
    >
      <StepperNav>
        {salesStages.slice(0, 5).map((next, i) => {
          const active = current === i + 1;
          const complete = i + 1 < current || (i === 4 && stage === "Closed Won");
          const label = i < 4 ? "Move to " + next : "Close the deal";
          const indicator = (
            <StepperIndicator
              className={cn(
                "size-5 border border-background bg-muted-foreground/50 text-white ring-1 ring-muted-foreground/30 data-[state=active]:bg-emerald-500 data-[state=completed]:bg-emerald-500",
                active && "ring-emerald-500",
                active &&
                  stage === "Closed Lost" &&
                  "ring-destructive data-[state=active]:bg-destructive",
              )}
            >
              {complete ? <Check className="size-3.5" /> : <CircleDashed className="size-3" />}
            </StepperIndicator>
          );
          return (
            <StepperItem key={next} step={i + 1} completed={complete}>
              {i === 4 ? (
                <DropdownMenu open={open} onOpenChange={setOpen}>
                  <DropdownMenuTrigger asChild>
                    <Button size="icon-xs" variant="ghost" aria-label={label} title={label}>
                      {indicator}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="reui-reference" align="end">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>Close As</DropdownMenuLabel>
                      <DropdownMenuItem onSelect={() => onChange("Closed Won")}>
                        Mark Won
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => onChange("Closed Lost")}>
                        Mark Lost
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <>
                  <StepperTrigger
                    role="button"
                    aria-controls={undefined}
                    aria-selected={undefined}
                    aria-current={active ? "step" : undefined}
                    tabIndex={0}
                    aria-label={label}
                    title={label}
                    className="justify-center p-0.5"
                  >
                    {indicator}
                  </StepperTrigger>
                  <StepperSeparator
                    className={cn(
                      "border-t-2 border-dashed bg-transparent!",
                      i + 1 < current && "border-emerald-500",
                    )}
                  />
                </>
              )}
            </StepperItem>
          );
        })}
      </StepperNav>
    </Stepper>
  );
}
type Props = {
  deal: DeskDeal;
  visible: boolean;
  back: () => void;
  activity: (kind?: Touch) => void;
  change: (next: DeskDeal) => void;
  clone: () => void;
  remove: (trigger: HTMLElement | null) => void;
};
export function DeskDetail({ deal, visible, back, activity, change, clone, remove }: Props) {
  const { total } = totals(deal);
  const followed = deal.followers.includes(deskTeam[0]);
  const advance = (stage: Stage) => change(changeStage(deal, stage));
  return (
    <section
      aria-label="Deal detail"
      className={cn("@container min-h-0 min-w-0 flex-col xl:flex", visible ? "flex" : "hidden")}
    >
      <header className="shrink-0 border-b">
        <div className="flex h-11 items-center gap-1 px-2 sm:gap-2 sm:px-3">
          <Button
            size="icon-xs"
            variant="ghost"
            className="xl:hidden"
            aria-label="Back to deals"
            onClick={back}
          >
            <ArrowLeft />
          </Button>
          <h2 className="truncate text-sm font-semibold">{deal.account.company}</h2>
          <span className="hidden text-xs text-muted-foreground @lg:block">{deal.id}</span>
          <Button
            size="sm"
            variant="outline"
            className="ms-auto px-2 xl:hidden"
            onClick={() => activity()}
          >
            <PanelRight />
            Activity
          </Button>
          <Button
            size="sm"
            variant="outline"
            aria-label="Add Note"
            className="max-xl:size-7 max-xl:border-0 max-xl:p-0 xl:ms-auto"
            onClick={() => activity("Note")}
          >
            <MessageSquareText />
            <span className="max-xl:hidden">Add Note</span>
          </Button>
          <MetricMenu
            label="More deal actions"
            heading={deal.id}
            triggerIcon={Ellipsis}
            items={[
              { name: "Duplicate Deal", icon: Copy, run: clone },
              {
                name: "Delete Deal",
                icon: Trash2,
                destructive: true,
                separator: true,
                dialog: true,
                run: remove,
              },
            ]}
          />
        </div>
        <div className="flex h-11 min-w-0 items-center gap-2 px-3 text-xs">
          <div className="flex min-w-0 flex-1 items-center">
            <span className="truncate font-medium" title={deal.plan}>
              {deal.plan}
            </span>
            <span className="hidden shrink-0 text-muted-foreground @xl:inline">
              <Dot />
              {closed(deal.stage) ? "Closed" : "Closes"} {invoiceDate(deal.close)}
            </span>
            <span className="shrink-0 text-muted-foreground">
              <Dot />
              {closed(deal.stage) ? deal.stage : age(deal) + "d in " + deal.stage}
            </span>
          </div>
          {stale(deal) && <Badge variant="warning-light">Stalled</Badge>}
          <Popover>
            <PopoverTrigger asChild>
              <button className="rounded-full" aria-label={deal.followers.length + " followers"}>
                <SalesTeam names={deal.followers} />
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="reui-reference w-56 space-y-2 p-3"
              aria-label="Followers"
            >
              {deal.followers.map((name) => (
                <p key={name} className="flex items-center gap-2 text-sm">
                  <Initial name={name} />
                  {name}
                </p>
              ))}
            </PopoverContent>
          </Popover>
          <Button
            size="icon-xs"
            variant="ghost"
            aria-pressed={followed}
            aria-label="Follow deal"
            onClick={() => change(follow(deal))}
          >
            {followed ? <Bell /> : <BellOff />}
          </Button>
        </div>
      </header>
      <div className="min-h-0 flex-1 space-y-3.5 overflow-x-hidden overflow-y-auto p-3">
        <section className="rounded-2xl border p-3">
          <div className="flex flex-col gap-4 @2xl:flex-row @2xl:items-end @2xl:justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Deal Value</p>
              <p className="my-1 text-2xl font-semibold tracking-tight tabular-nums [overflow-wrap:anywhere]">
                {dollars(total)}
              </p>
              <p className="text-xs text-muted-foreground">
                {probability[deal.stage]}% win probability
                <Dot />
                {dollars(weighted(total, deal.stage))} weighted
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 @2xl:flex @2xl:flex-wrap">
              <FinanceSelect
                label="Deal owner"
                value={deal.owner}
                options={selectOptions(deskTeam)}
                onChange={(owner) => change({ ...deal, owner })}
                className="col-span-2 w-full @2xl:w-40"
              />
              <Button
                size="sm"
                variant="outline"
                disabled={deal.stage === "Closed Lost"}
                onClick={() => advance("Closed Lost")}
              >
                <X />
                Mark Lost
              </Button>
              <Button
                size="sm"
                disabled={deal.stage === "Closed Won"}
                onClick={() => advance("Closed Won")}
              >
                <Check />
                Mark Won
              </Button>
            </div>
          </div>
          <div className="mt-5">
            <SalesPath stage={deal.stage} onChange={advance} />
          </div>
        </section>
        <DeskFacts deal={deal} compose={() => activity("Email")} />
        <DeskLines deal={deal} change={change} />
      </div>
    </section>
  );
}
