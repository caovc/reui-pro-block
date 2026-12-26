import { Calendar, ListChecks, Rocket, Undo2 } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Rating } from "@/components/reui/rating";
import { Timeline } from "@/components/reui/timeline";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/template-progress";
import type { BlockMeta } from "@/data/types";
import { cn } from "@/lib/utils";
import { Attachment } from "./history-attachment";
import { Participants } from "./history-shared";
import { TeamRow } from "./history-team-actions";
import {
  initialTeam,
  teamEvents,
  teamItems,
  type TeamEvent,
  type TeamState,
} from "./history-team-model";

function TeamDetails({ item }: { item: TeamEvent }) {
  const { meeting, files, progress, rating, tag, tone, time } = item;
  return (
    <>
      {files && (
        <div className="flex flex-wrap gap-1.5">
          {files.map((file) => (
            <Attachment file={file} key={file.name} />
          ))}
        </div>
      )}
      {meeting && (
        <>
          <Participants names={meeting.names} visible={meeting.visible} />
          <div className="flex w-fit flex-wrap items-center gap-1.5 rounded-md border bg-muted/50 px-2 py-1 text-[11px]">
            <Calendar className="size-3" />
            <span className="font-medium text-foreground">{meeting.date}</span>
            {meeting.time}
          </div>
        </>
      )}
      {progress && (
        <>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant={progress.success ? "success-light" : "warning-light"}>
              <ListChecks />
              {progress.label}
            </Badge>
            <Badge variant="outline">
              <Rocket />
              {progress.milestone}
            </Badge>
          </div>
          <Progress
            aria-label={item.title + " progress"}
            value={progress.value}
            className={cn(
              "max-w-48 [&_[data-slot=progress-track]]:bg-[repeating-linear-gradient(-45deg,var(--border)_0_1px,transparent_1px_4px)]",
              progress.value >= 80 && !progress.success
                ? "[&_[data-slot=progress-indicator]]:bg-warning"
                : "[&_[data-slot=progress-indicator]]:bg-success",
            )}
          />
        </>
      )}
      <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
        {time}
        <Badge variant={tone}>
          <span className="font-normal opacity-80">{tag[0]}</span>
          {tag[1]}
        </Badge>
      </div>
      {rating && <Rating size="sm" rating={rating} role="img" aria-label={rating + " out of 5"} />}
    </>
  );
}

export function TeamFeed({
  state,
  onChange,
  expanded = false,
}: {
  state: TeamState;
  onChange: (state: TeamState) => void;
  expanded?: boolean;
}) {
  const undo = useRef<HTMLButtonElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const pendingRestore = useRef<string | null>(null);
  useLayoutEffect(() => {
    const id = pendingRestore.current;
    if (!id) return;
    pendingRestore.current = null;
    area.current?.querySelector<HTMLButtonElement>('[data-team-action="' + id + '"]')?.focus();
  }, [state.archived]);

  const latest = teamEvents.find((item) => item.id === state.archived.at(-1));
  const visible = teamItems(state, expanded);
  return (
    <div ref={area} tabIndex={-1}>
      {latest && (
        <div className="mb-4 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs">
          <span role="status">{latest.title} archived.</span>
          <Button
            ref={undo}
            size="xs"
            variant="outline"
            onClick={() => {
              // Keep focus inside the sheet while React replaces the last Undo button.
              pendingRestore.current = latest.id;
              area.current?.focus({ preventScroll: true });
              onChange({ ...state, archived: state.archived.slice(0, -1) });
            }}
          >
            <Undo2 />
            Undo
          </Button>
        </div>
      )}
      {visible.length ? (
        <Timeline defaultValue={0}>
          {visible.map((item, index) => (
            <TeamRow
              key={item.id}
              item={item}
              index={index}
              expanded={expanded}
              archive={() => {
                onChange({ ...state, archived: [...state.archived, item.id] });
                requestAnimationFrame(() => undo.current?.focus());
              }}
              thread={state.threads[item.id]}
              onThread={(thread) =>
                onChange({ ...state, threads: { ...state.threads, [item.id]: thread } })
              }
            >
              <TeamDetails item={item} />
            </TeamRow>
          ))}
        </Timeline>
      ) : (
        <p className="text-sm text-muted-foreground">All updates have been archived.</p>
      )}
    </div>
  );
}

export default function TeamHistory({ block }: { block: BlockMeta }) {
  const [state, setState] = useState(initialTeam);
  return (
    <section
      aria-label={block.name}
      className="reui-reference mx-auto w-full max-w-[35.5rem] px-5 py-6 sm:px-6 sm:py-12"
    >
      <h1 className="sr-only">Team Activity Timeline</h1>
      <TeamFeed state={state} onChange={setState} />
    </section>
  );
}
