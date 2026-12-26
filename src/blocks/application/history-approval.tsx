// Free ReUI c-timeline-8 (MIT), with a snap rail and local transitions between approval phases.
import { ArrowUpRight, Check, Circle, Play } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { Badge } from "@/components/reui/badge";
import {
  Timeline,
  TimelineContent,
  TimelineDate,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from "@/components/reui/timeline";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { BlockMeta } from "@/data/types";
import { cn } from "@/lib/utils";
import {
  finishPhase,
  initialApproval,
  phaseFile,
  phases,
  phaseTitle,
  type Approval,
} from "./history-approval-model";
import { Attachment } from "./history-attachment";
import { HistoryAvatar, HistoryHeading, Score } from "./history-shared";

function PhaseAction({
  index,
  state,
  onChange,
}: {
  index: number;
  state: Approval;
  onChange: (state: Approval) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const id = useId();
  const step = phases[index];
  const ready = index === state.completed && "confirm" in step;
  const waiting = index > state.completed;
  const editing = ready && step.action === "Edit";
  const finished = index < state.completed && "result" in step;
  return (
    <Dialog
      open={open}
      onOpenChange={(show) => {
        if (show) setDraft(state.reply);
        setOpen(show);
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" data-phase-action={index}>
          <ArrowUpRight />
          {finished ? "View" : step.action}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader className="pe-5">
          <DialogTitle>{phaseTitle(state, index)}</DialogTitle>
          <DialogDescription>
            {step.phase} · {step.owner} · {step.time}
          </DialogDescription>
        </DialogHeader>
        {waiting && (
          <p className="text-sm font-medium">
            Finish {phases[state.completed].phase} before continuing.
          </p>
        )}
        {editing ? (
          <div className="grid gap-2">
            <Label htmlFor={id}>Customer response</Label>
            <Textarea
              id={id}
              className="max-h-44 min-h-24"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={500}
              aria-invalid={!draft.trim()}
              aria-describedby={id + "-hint"}
            />
            <span id={id + "-hint"} className="text-xs text-muted-foreground">
              {draft.trim() ? draft.length + " / 500" : "Enter a response to continue."}
            </span>
          </div>
        ) : (
          <pre className="max-h-[42dvh] min-w-0 overflow-y-auto rounded-lg bg-muted p-3 font-mono text-xs leading-5 wrap-anywhere whitespace-pre-wrap">
            {phaseFile(state, index).content}
          </pre>
        )}
        <p className="text-xs leading-5 text-muted-foreground">
          Local preview. No message will be sent to the customer.
        </p>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              {ready ? "Cancel" : "Done"}
            </Button>
          </DialogClose>
          {ready && (
            <Button
              disabled={editing && !draft.trim()}
              onClick={() => {
                onChange(finishPhase(state, index, draft));
                setOpen(false);
              }}
            >
              {step.confirm}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function movePhase(event: KeyboardEvent<HTMLDivElement>) {
  // Dialog events bubble through portals. Keep editing keys inside those dialogs.
  const target = event.target;
  if (
    !(target instanceof HTMLElement) ||
    !event.currentTarget.contains(target) ||
    event.altKey ||
    event.metaKey ||
    event.ctrlKey
  )
    return;
  const actions = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>("[data-phase-action]"),
  );
  const current = actions.findIndex((action) =>
    action.closest("[data-slot=timeline-item]")?.contains(target),
  );
  let next = current;
  if (event.key === "Home") next = 0;
  else if (event.key === "End") next = actions.length - 1;
  else if (event.key === "ArrowRight") next = Math.min(actions.length - 1, current + 1);
  else if (event.key === "ArrowLeft") next = Math.max(0, current - 1);
  else return;
  event.preventDefault();
  const action = actions[next];
  action.focus({ preventScroll: true });
  action
    .closest("[data-slot=timeline-item]")
    ?.scrollIntoView({ block: "nearest", inline: "start" });
}

export default function ApprovalHistory({ block }: { block: BlockMeta }) {
  const [state, setState] = useState(initialApproval);
  const help = useId();
  return (
    <section
      aria-label={block.name}
      className="reui-reference mx-auto w-full max-w-[67rem] min-w-0 space-y-6 px-4 py-10 min-[360px]:px-6 sm:py-12"
    >
      <HistoryHeading
        title="Approval Workflow Timeline"
        description="Process state from intake to customer notice."
      />
      <p id={help} className="sr-only">
        Use left and right arrows, Home or End to move between phases.
      </p>
      <Timeline
        orientation="horizontal"
        role="region"
        aria-label="Approval phases"
        aria-describedby={help}
        tabIndex={0}
        onKeyDown={movePhase}
        value={state.completed}
        className="snap-x snap-mandatory overflow-x-auto overscroll-x-contain pt-7 pb-3 [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-ring"
      >
        {phases.map((step, index) => {
          const done = index < state.completed;
          const current = index === state.completed;
          const Icon = done ? Check : current ? Play : Circle;
          return (
            <TimelineItem
              step={index + 1}
              key={step.phase}
              aria-current={current ? "step" : undefined}
              className="max-w-full min-w-0 flex-none basis-[17rem] snap-start gap-2.5 pe-8 min-[760px]:basis-1/3 lg:basis-1/4"
            >
              <TimelineHeader className="space-y-1">
                <TimelineSeparator className="bg-border! group-data-[orientation=horizontal]/timeline:w-[calc(100%-2.75rem)] group-data-[orientation=horizontal]/timeline:translate-x-10" />
                <TimelineIndicator
                  className={cn(
                    "flex size-6 items-center justify-center border-none group-data-[orientation=horizontal]/timeline:left-1.5",
                    done
                      ? "bg-success text-white"
                      : current
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  <Icon className="size-3.5" />
                </TimelineIndicator>
                <TimelineDate dateTime={step.time}>
                  {index > state.completed && "ETA "}
                  {step.time}
                </TimelineDate>
                <Badge variant="outline">
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      done ? "bg-success" : current ? "bg-primary" : "bg-muted-foreground/50",
                    )}
                  />
                  {step.phase}
                </Badge>
                <span className="sr-only">
                  {done ? "Complete" : current ? "Active" : "Pending"}
                </span>
                <TimelineTitle>{phaseTitle(state, index)}</TimelineTitle>
              </TimelineHeader>
              <TimelineContent className="flex min-w-0 flex-1 flex-col gap-2.5">
                <Attachment file={phaseFile(state, index)} compact />
                <div className="flex flex-wrap items-center gap-2.5">
                  <Score value={step.rating} />
                  <PhaseAction index={index} state={state} onChange={setState} />
                </div>
                <p className="leading-5">
                  {done && "result" in step ? step.result + " in this preview." : step.summary}
                </p>
                <div className="mt-auto flex items-center gap-2 text-xs font-medium text-foreground">
                  <HistoryAvatar name={step.owner} />
                  {step.owner}
                </div>
              </TimelineContent>
            </TimelineItem>
          );
        })}
      </Timeline>
      <p
        role="status"
        className={cn("text-sm font-medium", state.completed < phases.length && "sr-only")}
      >
        {state.completed === phases.length
          ? "All eight phases are complete. No customer message was sent."
          : "Current phase: " + phases[state.completed].phase}
      </p>
    </section>
  );
}
