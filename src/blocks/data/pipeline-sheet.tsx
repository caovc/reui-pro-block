import { useState, type ReactNode } from "react";
import {
  Check,
  CircleDollarSign,
  ListChecks,
  Mail,
  MessageSquareText,
  Phone,
  Plus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { BlockProps } from "@/data/types";
import { Badge } from "@/components/reui/badge";
import {
  Timeline,
  TimelineHeader,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
  TimelineDate,
  TimelineContent,
  TimelineIndicator,
} from "@/components/reui/timeline";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetClose,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { FinanceSelect } from "./grid-advanced-finance-controls";
import { DashboardDialog } from "../application/dash-shared";
import { Dot, Initial, SalesFields, SalesTeam, StageBadge } from "./pipeline-common";
import {
  addJournal,
  deskTeam,
  history,
  probability,
  salesStages,
  selectOptions,
  shortCurrency,
  weighted,
  type Stage,
  type Touch,
  type JournalItem,
} from "./pipeline-record-model";

function Part({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 border-b px-4 py-4 sm:px-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-xs font-medium uppercase text-muted-foreground">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}
function Author({ name }: { name: string }) {
  return (
    <span className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
      <Initial name={name} className="size-5" />
      {name}
    </span>
  );
}
function DealJournal({ entries }: { entries: JournalItem[] }) {
  return (
    <Timeline value={entries.length} className="ms-6">
      {entries.map((entry, index) => {
        const Icon =
          entry.type === "Call" ? Phone : entry.type === "Email" ? Mail : MessageSquareText;
        return (
          <TimelineItem key={entry.id} step={index + 1}>
            <TimelineHeader>
              <TimelineSeparator />
              <TimelineIndicator className="flex size-5 items-center justify-center bg-background">
                <Icon className="size-3" />
              </TimelineIndicator>
              <div className="flex flex-wrap items-start justify-between gap-1">
                <TimelineTitle>{entry.title}</TimelineTitle>
                <TimelineDate className="text-xs">{entry.when}</TimelineDate>
              </div>
            </TimelineHeader>
            <TimelineContent className="break-words text-sm [overflow-wrap:anywhere]">
              <p>{entry.content}</p>
              <Author name={entry.author} />
            </TimelineContent>
          </TimelineItem>
        );
      })}
    </Timeline>
  );
}
type Compose = { type: Touch; trigger: HTMLButtonElement };
function LocalEntry({
  compose,
  onClose,
  submit,
}: {
  compose: Compose;
  onClose: () => void;
  submit: (type: Touch, note: string) => void;
}) {
  const [text, setText] = useState("");
  const [kind, setKind] = useState(compose.type);
  const note = compose.type === "Note";
  const title = note ? "Add note" : "Log activity";
  return (
    <DashboardDialog
      title={title}
      returnTo={compose.trigger}
      description="This entry stays in your local preview. Nothing is sent."
      onClose={onClose}
    >
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) submit(kind, text);
        }}
      >
        {!note && (
          <FinanceSelect
            label="Activity type"
            field
            value={kind}
            options={selectOptions(["Call", "Email"] as const)}
            onChange={setKind}
          />
        )}
        <Textarea
          aria-label={note ? "Note" : "Activity summary"}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={1000}
          placeholder={note ? "Write an internal note" : "What did you discuss?"}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!text.trim()}>
            {note ? "Save note" : "Save activity"}
          </Button>
        </div>
      </form>
    </DashboardDialog>
  );
}

export default function PipelineSheet({ block }: BlockProps) {
  const [open, setOpen] = useState(true);
  const [saved, setSaved] = useState<Stage>("Negotiation");
  const [stage, setStage] = useState<Stage>(saved);
  const [entries, setEntries] = useState(history);
  const [compose, setCompose] = useState<Compose>();
  const changed = stage !== saved;
  const chance = probability[stage];
  const lastNote = entries.find((entry) => entry.type === "Note" && entry.id > history[0].id);
  function save(value: Stage) {
    setSaved(value);
    setStage(value);
    toast.success("Deal stage saved in this preview.");
  }
  return (
    <div className="reui-reference grid min-h-dvh place-items-center">
      <Sheet
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          setStage(saved);
          setCompose(undefined);
        }}
      >
        <SheetTrigger asChild>
          <Button variant="outline">
            <CircleDollarSign />
            Open Deal
          </Button>
        </SheetTrigger>
        <SheetContent
          showCloseButton={false}
          className="reui-reference min-w-0 gap-0 overflow-hidden rounded-xl bg-background data-[side=right]:w-[max(18rem,75vw)] data-[side=right]:max-w-sm"
        >
          <header className="shrink-0 space-y-2 border-b px-4 pb-3 pt-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <CircleDollarSign className="size-3.5" />
              DEAL-4821
              <SheetClose asChild>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Close deal detail"
                  className="ms-auto text-foreground"
                >
                  <X />
                </Button>
              </SheetClose>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1">
              <SheetTitle className="text-lg leading-6 tracking-tight">
                Brightwave Media
                <Dot />
                Pro Annual
              </SheetTitle>
              <StageBadge stage={stage} />
            </div>
            <SheetDescription className="text-xs">
              {block.name && <span className="sr-only">{block.name}. </span>}Closes Jun 28
              <Dot />
              41 days in pipeline
            </SheetDescription>
            <div className="flex gap-2">
              <Button
                size="sm"
                disabled={saved === "Closed Won" && !changed}
                onClick={() => save("Closed Won")}
              >
                <Check />
                Mark Won
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={saved === "Closed Lost" && !changed}
                onClick={() => save("Closed Lost")}
              >
                Mark Lost
              </Button>
            </div>
          </header>
          <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">
            <section className="space-y-3 border-b px-4 py-4 sm:px-5">
              <div className="flex flex-wrap items-baseline gap-2">
                <strong className="text-[2rem] font-semibold leading-tight tracking-tight sm:text-4xl">
                  $48,000
                </strong>
                <Badge variant="success-light" size="sm">
                  +$6K
                </Badge>
                <span className="ms-auto text-xs text-muted-foreground">vs $42K at proposal</span>
              </div>
              <Progress aria-label="Win probability" value={chance} />
              <p className="flex justify-between text-xs text-muted-foreground" aria-live="polite">
                Win probability <span>{chance}%</span>
              </p>
            </section>
            <Part title="Stage">
              <div className="flex items-center gap-2">
                <FinanceSelect
                  label="Change deal stage"
                  className="h-8 min-w-0 flex-1"
                  options={selectOptions(salesStages)}
                  value={stage}
                  onChange={setStage}
                />
                {changed && (
                  <Button size="sm" onClick={() => save(stage)}>
                    Save
                  </Button>
                )}
              </div>
              {changed && (
                <p role="status" className="mt-2 text-xs text-muted-foreground">
                  Unsaved stage change
                  <Dot />
                  win probability now {chance}%
                </p>
              )}
            </Part>
            <Part title="Key Fields">
              <SalesFields
                pairs={[
                  ["Account", "Brightwave Media"],
                  [
                    "Primary contact",
                    <>
                      Daniel Cho
                      <Dot />
                      VP Marketing
                    </>,
                  ],
                  ["Close date", "Jun 28, 2026"],
                  [
                    "Plan",
                    <>
                      Pro Annual
                      <Dot />
                      45 seats
                    </>,
                  ],
                  ["Source", "Inbound"],
                  ["Deal ID", "DEAL-4821"],
                ]}
              />
            </Part>
            <Part title="Deal Team">
              <div className="flex items-center justify-between gap-2">
                <SalesTeam names={deskTeam.slice(0, 3)} />
                <p className="text-xs font-medium">
                  Mira Stone
                  <Dot />
                  <span className="text-muted-foreground">owns</span>
                </p>
              </div>
            </Part>
            <Part
              title="Next Step"
              action={
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(event) => setCompose({ type: "Call", trigger: event.currentTarget })}
                >
                  <Plus />
                  Log activity
                </Button>
              }
            >
              <div className="flex items-start gap-3">
                <ListChecks className="mt-0.5 size-4 shrink-0 text-warning" />
                <div>
                  <p className="text-sm font-medium">Send revised order form</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Email
                    <Dot />
                    Due today
                    <Dot />
                    4:00 PM
                  </p>
                  <Author name={deskTeam[0]} />
                </div>
                <Badge variant="warning-light" className="ms-auto">
                  Due today
                </Badge>
              </div>
            </Part>
            <Part title="Financials">
              <SalesFields
                pairs={[
                  ["Amount", "$48,000 ARR"],
                  [
                    "Forecast",
                    <>
                      Commit
                      <Dot />
                      {shortCurrency(weighted(4800000, saved))} weighted
                    </>,
                  ],
                  ["Discount", "12% off list"],
                  [
                    "Term",
                    <>
                      12 months
                      <Dot />
                      auto-renew
                    </>,
                  ],
                ]}
              />
            </Part>
            <Part
              title="Note"
              action={
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(event) => setCompose({ type: "Note", trigger: event.currentTarget })}
                >
                  <Plus />
                  Add note
                </Button>
              }
            >
              <p className="text-sm leading-relaxed [overflow-wrap:anywhere]">
                {lastNote?.content ??
                  "Daniel confirmed funding for 45 seats. Legal will send their edits by June 24. Security review finished on June 16."}
              </p>
              <Author name={deskTeam[0]} />
            </Part>
            <Part title="Activity">
              <DealJournal entries={entries} />
            </Part>
          </div>
          {compose && (
            <LocalEntry
              compose={compose}
              onClose={() => setCompose(undefined)}
              submit={(type, text) => {
                setEntries(addJournal(entries, type, text));
                setCompose(undefined);
                toast.success("Entry added to the local activity history.");
              }}
            />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
