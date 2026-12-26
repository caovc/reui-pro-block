import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import type { BlockMeta } from "@/data/types";
import { cn } from "@/lib/utils";
import type { BoardDefinition } from "./board-definition";
import { choice, field, quantity } from "./board-model";
import { BoardShell } from "./board-shell";
import { featureVote } from "./board-signals";
import { Meter, type TileProps } from "./board-ui";

const tags = ["Intake", "Workflow", "Insights", "Reports", "Sharing", "Design"];
function feature(
  title: string,
  summary: string,
  tag: number,
  impact: string,
  target: string,
  progress: number,
  votes: number,
  trend: number,
) {
  return {
    title,
    summary,
    tag: tags[tag],
    impact,
    target,
    progress: String(progress),
    votes: String(votes),
    trend: String(trend),
  };
}

const definition: BoardDefinition = {
  layout: "roadmap",
  title: "Feature Roadmap",
  description: "Demand, impact, delivery.",
  create: "New feature",
  noun: "feature",
  prefix: "IDEA",
  titleLabel: "Feature",
  facet: "tag",
  fields: [
    choice("tag", "Category", tags),
    field("summary", "Customer need", "Describe the customer request.", "textarea"),
    field("impact", "Impact", "1 account"),
    field("target", "Target", "Next review"),
    quantity("progress", "Progress (%)", 0, 100),
    quantity("votes", "Votes"),
    quantity("trend", "Monthly change", 0, 99999, -99999),
  ],
  stages: [
    {
      name: "Triage",
      tone: "slate",
      add: "Add triage feature",
      note: "New customer signals",
      cards: [
        feature(
          "Route incoming ideas",
          "Sort requests by team size, product area and customer urgency.",
          0,
          "24 accounts",
          "Needs signal",
          20,
          86,
          14,
        ),
        feature(
          "Turn messages into requests",
          "Capture feedback from team threads and merge repeated ideas.",
          1,
          "18 teams",
          "Q3 review",
          24,
          68,
          10,
        ),
        feature(
          "Cluster account feedback",
          "Group related issues from interviews and workspace notes.",
          2,
          "12 accounts",
          "Review",
          18,
          53,
          7,
        ),
      ],
    },
    {
      name: "Planned",
      tone: "blue",
      add: "Add planned feature",
      note: "Queued for scope",
      cards: [
        feature(
          "Account summaries",
          "Gather notes, activity and open requests in one short account view.",
          2,
          "$74k ARR",
          "Q3",
          30,
          98,
          11,
        ),
        feature(
          "Recurring delivery digest",
          "Share the latest changes with customers on a regular schedule.",
          4,
          "13 accounts",
          "Q3",
          27,
          57,
          -2,
        ),
      ],
    },
    {
      name: "Shaping",
      tone: "violet",
      add: "Add shaping feature",
      note: "Solution design",
      cards: [
        feature(
          "Saved report layouts",
          "Let teams reuse a combination of charts, dates and segments.",
          3,
          "34 teams",
          "Q2",
          48,
          120,
          18,
        ),
        feature(
          "Shared draft links",
          "Collect a second opinion before publishing a change.",
          4,
          "26 accounts",
          "Review",
          41,
          77,
          9,
        ),
        feature(
          "Compact cards",
          "Fit more roadmap details into narrow planning views.",
          5,
          "17 teams",
          "Design",
          36,
          61,
          0,
        ),
      ],
    },
    {
      name: "Building",
      tone: "amber",
      add: "Add building feature",
      note: "Actively in progress",
      cards: [
        feature(
          "Automatic follow-ups",
          "Remind owners when a flagged account has no next action.",
          1,
          "$98k ARR",
          "Q2",
          69,
          162,
          21,
        ),
        feature(
          "Segment comparisons",
          "Compare two cohorts across renewal and support metrics.",
          3,
          "29 teams",
          "Q2",
          74,
          95,
          8,
        ),
      ],
    },
    {
      name: "Testing",
      tone: "ink",
      add: "Add testing feature",
      note: "Quality review",
      cards: [
        feature(
          "Keyboard shortcuts",
          "Move between the inbox and product views without the mouse.",
          5,
          "18 teams",
          "Pilot",
          89,
          114,
          7,
        ),
        feature(
          "Guest annotations",
          "Let guests mark a region of a published report.",
          4,
          "9 agencies",
          "Pilot",
          95,
          62,
          -4,
        ),
        feature(
          "Capacity breakdown",
          "Show weekly hours grouped by team and delivery milestone.",
          3,
          "16 teams",
          "Beta",
          86,
          74,
          3,
        ),
      ],
    },
    {
      name: "Shipped",
      tone: "green",
      add: "Add shipped feature",
      note: "Available to users",
      cards: [
        feature(
          "Filter presets",
          "Save the exact team, channel and priority filters for next time.",
          1,
          "35 teams",
          "Live",
          100,
          128,
          4,
        ),
        feature(
          "Inbox shortcuts",
          "Turn frequent actions into a single keyboard shortcut.",
          0,
          "28 teams",
          "Live",
          100,
          96,
          6,
        ),
      ],
    },
  ],
};

function FeatureCard({ item, stage, update }: TileProps) {
  const trend = Number(item.trend);
  const Icon = trend > 0 ? ArrowUp : trend < 0 ? ArrowDown : Minus;
  const voted = item.voted === "yes";
  return (
    <Frame dense className="rounded-xl">
      <FramePanel className="space-y-3 p-3">
        <header className="flex min-w-0 items-start justify-between gap-2">
          <h3 className="line-clamp-2 font-medium wrap-anywhere">{item.title}</h3>
          <Badge variant={item.tag === "Workflow" ? "info-light" : "secondary"}>{item.tag}</Badge>
        </header>
        <p className="line-clamp-2 min-h-10 text-xs leading-5 text-muted-foreground wrap-anywhere">
          {item.summary}
        </p>
        <div className="flex items-center gap-1.5 text-xs">
          <span className="truncate font-medium">{item.impact}</span>
          <span className="size-1 shrink-0 rounded-full bg-muted-foreground/40" />
          <span className="truncate text-muted-foreground">{item.target}</span>
        </div>
        <div className="space-y-1">
          <Meter label={item.title + " progress"} value={Number(item.progress)} tone={stage.tone} />
          <div className="flex min-w-0 items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="truncate">
              {stage.name} · {item.progress}%
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="relative z-20 h-6 gap-1 px-1 text-xs aria-pressed:bg-primary/10 aria-pressed:text-primary"
              aria-label={"Vote for " + item.title}
              aria-pressed={voted}
              onClick={() => update(featureVote(item))}
            >
              {item.votes} votes
              <span
                className={cn(
                  "inline-flex items-center gap-0.5",
                  trend > 0 && "text-emerald-600",
                  trend < 0 && "text-rose-600",
                )}
              >
                <Icon className="size-3.5" />
                {Math.abs(trend)}
              </span>
            </Button>
          </div>
        </div>
      </FramePanel>
    </Frame>
  );
}

export default function FeatureRoadmap({ block }: { block: BlockMeta }) {
  return <BoardShell block={block} definition={definition} tile={FeatureCard} />;
}
