import { Calendar, KeyRound, UserRound } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Card } from "@/components/ui/card";
import type { BlockMeta } from "@/data/types";
import { cn } from "@/lib/utils";
import { AccountFooter, AccountRating } from "./board-account";
import { palette, type BoardDefinition } from "./board-definition";
import { choice, field, ownerField, quantity, team } from "./board-model";
import { BoardShell } from "./board-shell";
import { DetailLine, Person, type TileProps } from "./board-ui";

const riskLevels = {
  Low: { tone: "green", variant: "success-light", rating: 2 },
  Medium: { tone: "amber", variant: "warning-light", rating: 3 },
  High: { tone: "rose", variant: "destructive-light", rating: 4 },
  Critical: { tone: "rose", variant: "destructive", rating: 5 },
} as const;

function review(
  title: string,
  access: string,
  note: string,
  risk: keyof typeof riskLevels,
  owner: number,
  seen: string,
  due: string,
) {
  return {
    title,
    access,
    note,
    risk,
    owner: team[owner],
    seen,
    due,
    files: String(1 + (owner % 4)),
    checks: "2",
    comments: String(1 + owner),
  };
}

const definition: BoardDefinition = {
  layout: "access",
  title: "Access Review",
  description: "Review access changes, risk signals, and owner attestations.",
  create: "New review",
  noun: "review",
  prefix: "IAM",
  titleLabel: "Application",
  facet: "risk",
  addStage: "Add access review stage",
  fields: [
    choice("risk", "Risk", Object.keys(riskLevels)),
    field("access", "Permission", "Team member"),
    field("note", "Review action", "Confirm membership"),
    field("seen", "Last seen", "Today"),
    { ...ownerField, label: "Reviewer" },
    field("due", "Due", "Today"),
    quantity("files", "Evidence files"),
    quantity("checks", "Review checks"),
    quantity("comments", "Comments"),
  ],
  stages: [
    {
      name: "Intake",
      tone: "blue",
      add: "Add intake review",
      cards: [
        review(
          "Billing studio",
          "Billing admin",
          "Confirm invoice edit permission",
          "Medium",
          1,
          "18m ago",
          "Today",
        ),
        review(
          "Help desk",
          "Session replay",
          "Check support session access",
          "Low",
          0,
          "2h ago",
          "2d",
        ),
      ],
    },
    {
      name: "Owner Review",
      tone: "violet",
      add: "Add owner review",
      cards: [
        review(
          "Reporting hub",
          "Dataset owner",
          "Attest quarterly report access",
          "Medium",
          2,
          "41m ago",
          "1d",
        ),
        review("Team settings", "Directory", "Check owner assignment", "Low", 3, "Yesterday", "3d"),
      ],
    },
    {
      name: "Risk Review",
      tone: "rose",
      add: "Add risk review",
      cards: [
        review(
          "Design archive",
          "Archive admin",
          "Review inactive project owner",
          "Critical",
          3,
          "44d ago",
          "Overdue",
        ),
        review(
          "People directory",
          "Salary exports",
          "Review payroll export permission",
          "High",
          5,
          "6d ago",
          "Today",
        ),
      ],
    },
    {
      name: "Exception",
      tone: "amber",
      add: "Add exception",
      cards: [
        review(
          "Research library",
          "Guest editor",
          "Confirm temporary access window",
          "Medium",
          2,
          "4h ago",
          "5d",
        ),
      ],
    },
    {
      name: "Removal",
      tone: "ink",
      add: "Add removal",
      cards: [
        review(
          "Partner desk",
          "Partner admin",
          "Close former vendor account",
          "High",
          6,
          "20d ago",
          "Today",
        ),
      ],
    },
    {
      name: "Certified",
      tone: "green",
      add: "Add certification",
      cards: [
        review(
          "Project planner",
          "Editor",
          "Confirm project membership",
          "Low",
          7,
          "2h ago",
          "Done",
        ),
        review("Team calendar", "Viewer", "Review shared event access", "Low", 1, "7m ago", "Done"),
      ],
    },
  ],
};

function AccessCard({ item }: TileProps) {
  const risk = riskLevels[item.risk as keyof typeof riskLevels];
  return (
    <Card size="sm" className="min-h-55 gap-2.5 px-3">
      <header className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden
          className={cn("size-2.5 shrink-0 rounded-full", palette[risk.tone].dot)}
        />
        <h3 className="min-w-0 flex-1 truncate font-medium">{item.title}</h3>
        <Badge variant={risk.variant}>{item.risk}</Badge>
      </header>
      <DetailLine icon={<KeyRound />}>
        <span className="shrink-0 font-medium">{item.id}</span>
        <span className="truncate text-xs text-muted-foreground">{item.access}</span>
      </DetailLine>
      <DetailLine icon={<Calendar />}>
        <span className="truncate">{item.note}</span>
        <span className="max-w-20 shrink-0 truncate text-xs text-muted-foreground">
          {item.seen}
        </span>
      </DetailLine>
      <DetailLine icon={<UserRound />}>
        <Person name={item.owner} className="text-muted-foreground" />
      </DetailLine>
      <AccountRating value={risk.rating} label="Review confidence" />
      <AccountFooter item={item} due={item.due} />
    </Card>
  );
}

export default function AccessReview({ block }: { block: BlockMeta }) {
  return <BoardShell block={block} definition={definition} tile={AccessCard} />;
}
