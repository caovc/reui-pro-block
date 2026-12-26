import { CircleDollarSign, Clock3, Pin, SquareCheck, UserRound } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { BlockMeta } from "@/data/types";
import type { BoardDefinition } from "./board-definition";
import { choice, dollars, field, ownerField, quantity, team } from "./board-model";
import { BoardShell } from "./board-shell";
import { DetailLine, Facts, PersonMark, type TileProps } from "./board-ui";

function handoff(title: string, owner: number, amount: number, next: string, days: number) {
  return {
    title,
    owner: team[owner],
    partner: team[(owner + 2) % team.length],
    amount: String(amount),
    next,
    files: String(1 + (owner % 3)),
    checks: String(3 + (days % 5)),
    comments: String(1 + (days % 4)),
    days: String(days),
  };
}

const definition: BoardDefinition = {
  layout: "workflow",
  title: "Workflow Board",
  create: "New card",
  noun: "card",
  prefix: "FLOW",
  titleLabel: "Card title",
  facet: "partner",
  fields: [
    ownerField,
    choice("partner", "Collaborator", team),
    quantity("amount", "Contract value (USD)", 15000),
    field("next", "Next step", "Confirm scope"),
    quantity("days", "Days left", 14, 3650),
    quantity("files", "Attachments"),
    quantity("checks", "Checklist items"),
    quantity("comments", "Comments"),
  ],
  stages: [
    {
      name: "Backlog",
      tone: "slate",
      cards: [
        handoff(
          "Draft partner rollout guide for the field team",
          0,
          13800,
          "Identify regional contacts",
          24,
        ),
        handoff("Define retention milestones", 1, 34200, "Pick baseline metrics", 21),
      ],
    },
    {
      name: "Todo",
      tone: "blue",
      cards: [
        handoff("Prepare an enterprise seat migration plan", 2, 24500, "Set rollout targets", 18),
        handoff("Create a service quality scorecard", 3, 17600, "Review weighting", 14),
        handoff("Review partner compliance notes", 4, 9800, "Attach new terms", 12),
      ],
    },
    {
      name: "In Progress",
      tone: "amber",
      cards: [
        handoff("Route invoices to cost center owners", 1, 41300, "Review routing rules", 8),
        handoff("Build account merge history", 3, 27300, "Log merge exceptions", 5),
      ],
    },
    {
      name: "Blocked",
      tone: "rose",
      folded: true,
      note: "Needs help",
      cards: [
        handoff("Renew pilot sandbox access", 5, 12500, "Resolve quota request", 4),
        handoff("Update partner receipts", 6, 18600, "Confirm tax category", 3),
      ],
    },
    {
      name: "Reviewing",
      tone: "violet",
      folded: true,
      note: "In review",
      cards: [
        handoff("Review reseller pricing", 7, 19600, "Sign off on tiers", 7),
        handoff("Align annual support coverage", 4, 28500, "Check holiday rota", 4),
        handoff("Approve launch email sequence", 3, 8700, "Proofread updates", 2),
      ],
    },
    {
      name: "Done",
      tone: "green",
      folded: true,
      note: "Ready",
      cards: [
        handoff("Publish training recordings", 0, 14200, "Collect feedback", 1),
        handoff("Reconcile trial seats", 1, 9600, "Share report", 0),
      ],
    },
    { name: "Closed", tone: "green", folded: true, note: "Archived", cards: [] },
    {
      name: "Cancelled",
      tone: "ink",
      folded: true,
      note: "Stopped",
      cards: [
        handoff("Retire legacy onboarding walkthrough", 5, 7300, "Review exit notes", 0),
        handoff("Pause regional add-on pilot", 6, 11500, "Archive pilot", 0),
      ],
    },
  ],
};

function HandoffCard({ item }: TileProps) {
  return (
    <Card size="sm" className="gap-2 px-3">
      <DetailLine icon={<Pin />}>
        <h3 className="truncate font-medium">{item.title}</h3>
      </DetailLine>
      <div className="mt-1 grid gap-2">
        <DetailLine icon={<UserRound />}>
          <PersonMark name={item.owner} />
          {item.owner}
        </DetailLine>
        <DetailLine icon={<CircleDollarSign />}>
          <strong className="font-medium">{dollars(item.amount, 2)}</strong>
        </DetailLine>
        <DetailLine icon={<SquareCheck />}>
          <span className="truncate text-muted-foreground">{item.next}</span>
        </DetailLine>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <Facts item={item} />
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <div
            className="flex -space-x-1.5"
            aria-label={"Collaborators " + item.owner + " and " + item.partner}
          >
            <PersonMark name={item.owner} />
            <PersonMark name={item.partner} className="ring-1 ring-card" />
          </div>
          <span className="inline-flex items-center gap-1">
            <Clock3 className="size-3.5" />
            {item.days}d
          </span>
        </div>
      </div>
    </Card>
  );
}

export default function CollapsibleWorkflow({ block }: { block: BlockMeta }) {
  return <BoardShell block={block} definition={definition} tile={HandoffCard} />;
}
