import { Calendar, CircleDollarSign, UserRound } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Card } from "@/components/ui/card";
import type { BlockMeta } from "@/data/types";
import { AccountFooter, AccountMark, AccountRating } from "./board-account";
import type { BoardDefinition } from "./board-definition";
import {
  choice,
  dayFromNow,
  dayLabel,
  daysLeft,
  dollars,
  field,
  ownerField,
  quantity,
  team,
} from "./board-model";
import { BoardShell } from "./board-shell";
import { DetailLine, Person, type TileProps } from "./board-ui";

const tags = ["Inbound", "Partner", "Expansion", "Strategic", "Discovery"];

function deal(
  title: string,
  owner: number,
  tag: number,
  value: number,
  plan: string,
  next: string,
  days: number,
  fit: number,
) {
  return {
    title,
    owner: team[owner],
    tag: tags[tag],
    value: String(value),
    plan,
    next,
    date: dayFromNow(days),
    fit: String(fit),
    files: String(1 + (owner % 4)),
    checks: String(2 + tag),
    comments: String(1 + fit),
  };
}

const definition: BoardDefinition = {
  layout: "sales",
  title: "Sales Pipeline",
  description: "Track accounts and next steps.",
  create: "New deal",
  noun: "deal",
  prefix: "DEAL",
  titleLabel: "Account",
  facet: "tag",
  addStage: "Add pipeline stage",
  fields: [
    choice("tag", "Source", tags),
    quantity("value", "Deal value (USD)", 10000),
    field("plan", "Deal name", "Annual license"),
    field("next", "Next step", "Confirm trial dates"),
    field("date", "Follow-up date", dayFromNow(3), "date"),
    ownerField,
    { ...quantity("fit", "Account fit", 3, 5, 1), kind: "rating" },
    quantity("files", "Attachments"),
    quantity("checks", "Checklist items"),
    quantity("comments", "Comments"),
  ],
  stages: [
    {
      name: "Prospecting",
      tone: "slate",
      add: "Add prospect",
      cards: [
        deal("Hearth Labs", 0, 0, 34800, "Platform seats", "Map decision makers", 2, 4),
        deal("Peakline", 1, 1, 19400, "Team pilot", "Confirm trial plan", 0, 3),
      ],
    },
    {
      name: "Qualification",
      tone: "ink",
      add: "Add qualified account",
      cards: [
        deal("Birchfield", 2, 2, 54100, "Usage reports", "Review data policy", 4, 5),
        deal("River Glass", 3, 3, 41600, "Research workspace", "Plan procurement", 1, 4),
      ],
    },
    {
      name: "Meeting",
      tone: "blue",
      add: "Add meeting",
      cards: [
        deal("Township", 4, 4, 29600, "Support seats", "Schedule review", 5, 3),
        deal("Red Thread", 0, 2, 38500, "Design library", "Prepare walkthrough", 3, 4),
      ],
    },
    {
      name: "Proposal",
      tone: "violet",
      add: "Add proposal",
      cards: [
        deal("South Grove", 5, 3, 62500, "Multi-year plan", "Send updated quote", 6, 5),
        deal("Woodcrest", 6, 1, 24500, "Partner access", "Review final scope", 2, 4),
      ],
    },
    { name: "Negotiation", tone: "amber", add: "Add negotiation", cards: [] },
    {
      name: "Closed Won",
      tone: "green",
      add: "Add won deal",
      cards: [
        deal("Icefall", 7, 0, 83000, "Annual subscription", "Book a kickoff", 7, 5),
        deal("Ferry Lane", 3, 1, 39600, "Annual renewal", "Share signed terms", 0, 4),
      ],
    },
  ],
};

function DealCard({ item }: TileProps) {
  const days = daysLeft(item.date);
  const due = days < 0 ? "Overdue" : days === 0 ? "Today" : days + "d left";
  return (
    <Card size="sm" className="min-h-55 gap-2.5 px-3">
      <header className="flex items-center justify-between gap-2">
        <AccountMark name={item.title} />
        <Badge
          variant={
            item.tag === "Partner"
              ? "secondary"
              : item.tag === "Expansion"
                ? "success-light"
                : "info-light"
          }
        >
          {item.tag}
        </Badge>
      </header>
      <DetailLine icon={<CircleDollarSign />}>
        <span className="font-medium">{dollars(item.value)}</span>
        <small className="truncate text-xs text-muted-foreground">{item.plan}</small>
      </DetailLine>
      <DetailLine icon={<Calendar />}>
        <span className="truncate">{item.next}</span>
        <small className="shrink-0 text-xs text-muted-foreground">
          {dayLabel(item.date, true)}
        </small>
      </DetailLine>
      <DetailLine icon={<UserRound />}>
        <Person name={item.owner} className="text-muted-foreground" />
      </DetailLine>
      <AccountRating value={Number(item.fit)} label="Account fit" />
      <AccountFooter item={item} due={due} />
    </Card>
  );
}

export default function SalesPipeline({ block }: { block: BlockMeta }) {
  return <BoardShell block={block} definition={definition} tile={DealCard} />;
}
