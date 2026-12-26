import { createContext, useContext, useEffect, useState } from "react";
import { Clock3 } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Card } from "@/components/ui/card";
import type { BlockMeta } from "@/data/types";
import { cn } from "@/lib/utils";
import { palette, type BoardDefinition } from "./board-definition";
import { choice, field, ownerField, team, type Tone } from "./board-model";
import { BoardShell } from "./board-shell";
import { responseTime, utcMinute } from "./board-signals";
import { Person, Signal, type TileProps } from "./board-ui";

const QueueClock = createContext(0);
const importance: Record<string, Tone> = {
  Normal: "blue",
  High: "amber",
  Urgent: "rose",
  Low: "slate",
};

function ticket(
  title: string,
  requester: string,
  company: string,
  priority: string,
  owner: number,
  minutes: number,
) {
  return { title, requester, company, priority, owner: team[owner], deadline: utcMinute(minutes) };
}

const definition: BoardDefinition = {
  layout: "support",
  title: "Support Escalations",
  create: "Ticket",
  noun: "ticket",
  prefix: "SUP",
  titleLabel: "Subject",
  facet: "priority",
  fields: [
    choice("priority", "Priority", Object.keys(importance)),
    ownerField,
    field("requester", "Requester", "Pilot user"),
    field("company", "Company", "Cedarline"),
    field("deadline", "SLA deadline (UTC)", utcMinute(180), "datetime-local"),
  ],
  stages: [
    {
      name: "New",
      tone: "blue",
      add: "Add new ticket",
      cards: [
        ticket(
          "Regional export stalls after location change",
          "Mia Cline",
          "Meadowline",
          "High",
          0,
          105,
        ),
        ticket(
          "New team members cannot access shared views",
          "Toni Bell",
          "Ferry Lane",
          "Normal",
          1,
          200,
        ),
      ],
    },
    {
      name: "Needs Reply",
      tone: "violet",
      add: "Add reply ticket",
      cards: [
        ticket(
          "Project feed omits recent review decisions",
          "Ravi Rao",
          "Clover Grid",
          "High",
          2,
          52,
        ),
        ticket("Invoice archive download ends early", "Thi Tran", "Township", "Normal", 3, 245),
        ticket("Pinned filters differ between teams", "Alix Cole", "Garden Shed", "Low", 4, 430),
      ],
    },
    {
      name: "Engineering",
      tone: "amber",
      add: "Add engineering ticket",
      cards: [
        ticket(
          "Seat updates appear twice in weekly reports",
          "Jess Ward",
          "River Glass",
          "Urgent",
          2,
          36,
        ),
        ticket("Search misses recently moved documents", "Jan Wu", "Hearth Labs", "High", 1, 135),
      ],
    },
    {
      name: "Waiting Customer",
      tone: "slate",
      add: "Add waiting ticket",
      cards: [
        ticket(
          "Confirm the preferred onboarding window",
          "Remy Pike",
          "Hillside",
          "Normal",
          0,
          265,
        ),
        ticket(
          "Request a sample report for a display issue",
          "Lee Reed",
          "Red Thread",
          "Low",
          4,
          310,
        ),
      ],
    },
    {
      name: "SLA Risk",
      tone: "rose",
      add: "Add SLA risk ticket",
      cards: [
        ticket("Admin dashboard goes blank at sign-in", "Anya Lane", "Grainline", "Urgent", 3, 18),
        ticket(
          "Quarterly usage report shows stale totals",
          "Ola Green",
          "East Ridge",
          "High",
          5,
          23,
        ),
      ],
    },
    {
      name: "Resolved",
      tone: "green",
      add: "Add resolved ticket",
      cards: [
        ticket("Restored archived workspace attachments", "Mir Wu", "Canopy", "Normal", 1, 20),
        ticket("Updated the team billing contact", "Sofia Berg", "Woodcrest", "Low", 2, 180),
      ],
    },
  ],
};

function EscalationCard({ item, stage }: TileProps) {
  const now = useContext(QueueClock);
  const timer = responseTime(item.deadline, stage.name, now);
  return (
    <Card
      size="sm"
      className={cn(
        "gap-1 rounded-lg border px-3 ring-0",
        timer.tone === "rose" && "border-rose-400/80",
        timer.tone === "amber" && "border-amber-400/80",
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-wide text-muted-foreground">
          {item.id}
        </span>
        <Signal label={item.priority} tone={importance[item.priority]} />
      </div>
      <h3 className="line-clamp-2 min-h-10 font-semibold wrap-anywhere">{item.title}</h3>
      <p className="truncate text-xs text-muted-foreground">
        {item.requester} at {item.company}
      </p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <Person name={item.owner} compact />
        <Badge
          size="lg"
          className={cn(
            "font-semibold tabular-nums",
            palette[timer.tone].wash,
            palette[timer.tone].ink,
          )}
        >
          <Clock3 />
          {timer.label}
        </Badge>
      </div>
    </Card>
  );
}

export default function SupportEscalations({ block }: { block: BlockMeta }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const ticker = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(ticker);
  }, []);
  return (
    <QueueClock.Provider value={now}>
      <BoardShell block={block} definition={definition} tile={EscalationCard} />
    </QueueClock.Provider>
  );
}
