import { Tag } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { ProgressCircle } from "@/components/reui/progress-circle";
import { Card } from "@/components/ui/card";
import type { BlockMeta } from "@/data/types";
import { palette, type BoardDefinition } from "./board-definition";
import { choice, ownerField, quantity, team } from "./board-model";
import { BoardShell } from "./board-shell";
import { Facts, Person, Signal, type TileProps } from "./board-ui";

const teams = ["Operations", "Review", "Planning", "Product", "Finance", "Quality"];
const tags = ["Prep", "Commercial", "Legal", "Finance"];

function task(
  title: string,
  owner: number,
  tag: number,
  progress: number,
  days: number,
  signal = "Ready",
) {
  return {
    title,
    owner: team[owner],
    department: teams[owner % teams.length],
    tag: tags[tag],
    signal,
    progress: String(progress),
    days: String(days),
    files: String(1 + (owner % 3)),
    checks: String(3 + (days % 4)),
    comments: String(1 + (progress % 5)),
  };
}

const definition: BoardDefinition = {
  layout: "progress",
  title: "Workflow Board",
  create: "New task",
  noun: "task",
  prefix: "TASK",
  titleLabel: "Task title",
  facet: "tag",
  fields: [
    ownerField,
    choice("department", "Team", teams),
    choice("tag", "Category", tags),
    choice("signal", "Signal", ["Ready", "Confirmed", "Risk", "Waiting", "Complete"]),
    quantity("progress", "Progress (%)", 0, 100),
    quantity("days", "Days left", 7, 3650),
    quantity("files", "Attachments"),
    quantity("checks", "Checklist items"),
    quantity("comments", "Comments"),
  ],
  stages: [
    {
      name: "Backlog",
      tone: "slate",
      cards: [
        task("Draft the launch plan for the new account center", 0, 0, 62, 22, "Confirmed"),
        task("Collect pilot feedback on handoff notes", 1, 0, 57, 20, "Risk"),
        task("Prepare a checklist for regional launches", 4, 0, 68, 18),
      ],
    },
    {
      name: "Planned",
      tone: "ink",
      cards: [
        task("Scope calendar migration for large teams", 2, 1, 56, 16),
        task("Define sign-off roles for partner contracts", 3, 2, 61, 13, "Confirmed"),
      ],
    },
    {
      name: "In Progress",
      tone: "blue",
      cards: [
        task("Connect account snapshots to the activity feed", 3, 1, 83, 8),
        task("Adjust invoice routing for finance review", 4, 3, 72, 5, "Risk"),
        task("Update shared report permissions for guests", 5, 2, 64, 6),
      ],
    },
    {
      name: "Paused",
      tone: "amber",
      folded: true,
      note: "Waiting or blocked",
      cards: [
        task("Map legacy report fields to new labels", 0, 0, 37, 8, "Waiting"),
        task("Finalize partner billing currency", 2, 3, 41, 4, "Risk"),
      ],
    },
    {
      name: "Completed",
      tone: "green",
      folded: true,
      note: "Finished work",
      cards: [
        task("Check renewal notices in staging", 5, 1, 100, 0, "Complete"),
        task("Publish the onboarding guide", 3, 0, 100, 0, "Complete"),
        task("Reconcile regional bank records", 4, 3, 100, 0, "Complete"),
      ],
    },
    {
      name: "Cancelled",
      tone: "ink",
      folded: true,
      note: "Stopped or removed",
      cards: [
        task("Replace the old consent page", 5, 2, 14, 0, "Waiting"),
        task("Redesign agency reports", 0, 0, 21, 0, "Waiting"),
      ],
    },
  ],
};

function ProgressTask({ item, stage }: TileProps) {
  const variant =
    item.tag === "Prep" ? "secondary" : item.tag === "Commercial" ? "info-light" : "warning-light";
  return (
    <Card size="sm" className="gap-3 rounded-lg border px-3 text-[13px] ring-0">
      <div className="space-y-1.5">
        <h3 className="line-clamp-2 min-h-9 leading-[18px] wrap-anywhere">{item.title}</h3>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={variant}>{item.tag}</Badge>
          <Signal
            plain
            label={item.signal}
            tone={["Risk", "Waiting"].includes(item.signal) ? "amber" : "green"}
          />
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <Person name={item.owner} detail={item.department} compact />
        <ProgressCircle
          role="progressbar"
          aria-label={item.title + " progress"}
          aria-valuenow={Number(item.progress)}
          size={28}
          strokeWidth={2}
          value={Number(item.progress)}
          className={palette[stage.tone].ink}
          indicatorClassName={palette[stage.tone].ink}
        >
          <span className="text-[10px] tabular-nums">{item.progress}</span>
        </ProgressCircle>
      </div>
      <div className="flex items-center justify-between gap-2 py-1 text-[11px] text-muted-foreground">
        <Facts item={item} compact />
        <span className="inline-flex items-center gap-1">
          <Tag className="size-3" />
          {item.days}d
        </span>
      </div>
    </Card>
  );
}

export default function ProgressWorkflow({ block }: { block: BlockMeta }) {
  return <BoardShell block={block} definition={definition} tile={ProgressTask} />;
}
