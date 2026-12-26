import { CalendarClock, CircleDollarSign } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { BlockMeta } from "@/data/types";
import { AccountMark } from "./board-account";
import type { BoardDefinition } from "./board-definition";
import {
  choice,
  dayFromNow,
  dayLabel,
  daysLeft,
  field,
  ownerField,
  quantity,
  team,
} from "./board-model";
import { BoardShell } from "./board-shell";
import { Meter, Person, Signal, type TileProps } from "./board-ui";

const roles = [
  "Strategic CSM",
  "Enterprise AM",
  "Commercial CSM",
  "Renewals lead",
  "Customer success",
];

function account(title: string, owner: number, arr: number, days: number, health: number) {
  return {
    title,
    owner: team[owner],
    role: roles[owner % roles.length],
    arr: String(arr * 1000),
    date: dayFromNow(days),
    health: String(health),
  };
}

const definition: BoardDefinition = {
  layout: "renewals",
  title: "Renewals Risk Board",
  description: "Review renewals by risk and close window.",
  create: "New renewal",
  noun: "renewal",
  prefix: "ARR",
  titleLabel: "Account",
  facet: "role",
  addStage: "Add renewal stage",
  fields: [
    ownerField,
    choice("role", "Account team", roles),
    quantity("arr", "Annual revenue (USD)", 100000),
    field("date", "Renewal date", dayFromNow(15), "date"),
    quantity("health", "Health (%)", 75, 100),
  ],
  stages: [
    {
      name: "Upcoming",
      tone: "blue",
      add: "Add upcoming renewal",
      cards: [
        account("Clover Grid", 0, 184, 15, 66),
        account("Ferry Lane", 1, 127, 21, 74),
        account("Windmill", 2, 156, 34, 71),
      ],
    },
    {
      name: "Save Plan",
      tone: "rose",
      add: "Add save plan",
      cards: [account("Prairie Stack", 3, 344, 6, 32), account("Market Bridge", 0, 278, 10, 42)],
    },
    {
      name: "Executive Review",
      tone: "violet",
      add: "Add executive review",
      cards: [account("Willow Works", 4, 412, 17, 61), account("East Ridge", 5, 242, 9, 45)],
    },
    {
      name: "Security/Legal",
      tone: "amber",
      add: "Add review blocker",
      cards: [
        account("Westward Labs", 6, 196, 20, 58),
        account("Hearth Labs", 1, 96, 12, 76),
        account("Peakline", 7, 180, 11, 46),
      ],
    },
    {
      name: "Procurement",
      tone: "ink",
      add: "Add procurement item",
      cards: [account("Paper Vale", 5, 231, 8, 86), account("Red Thread", 2, 149, 28, 91)],
    },
    { name: "Renewed", tone: "green", add: "Add renewed account", cards: [] },
  ],
};

const compact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

function RenewalCard({ item, stage }: TileProps) {
  const score = Number(item.health);
  const risk = score < 50 ? "Critical" : score < 70 ? "Warning" : "Clear";
  const tone = score < 50 ? "rose" : score < 70 ? "amber" : "green";
  const days = daysLeft(item.date);
  const tiles = [
    { label: "ARR", value: compact.format(Number(item.arr)), Icon: CircleDollarSign },
    { label: "Renews", value: dayLabel(item.date), Icon: CalendarClock },
  ];
  return (
    <Card size="sm" className="gap-3 px-3">
      <header className="flex items-center gap-2">
        <AccountMark name={item.title} />
        <Signal label={risk} tone={tone} />
      </header>
      <dl className="grid grid-cols-2 gap-2">
        {tiles.map(({ label, value, Icon }) => (
          <div
            key={label}
            className="flex items-center gap-2 rounded-lg border bg-muted/30 px-2.5 py-2"
          >
            <Icon className="size-3.5 text-muted-foreground" />
            <div>
              <dt className="text-[11px] leading-none text-muted-foreground">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          </div>
        ))}
      </dl>
      <div className="space-y-2">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Health</span>
          <span className="font-medium">{score}%</span>
        </div>
        <Meter label={item.title + " renewal health"} value={score} tone={tone} />
      </div>
      <div className="flex items-center justify-between gap-2">
        <Person name={item.owner} detail={item.role} />
        <span className="text-muted-foreground">
          {stage.name === "Renewed"
            ? "Renewed"
            : days < 0
              ? Math.abs(days) + "d overdue"
              : days === 0
                ? "Today"
                : days + "d left"}
        </span>
      </div>
    </Card>
  );
}

export default function RenewalsRisk({ block }: { block: BlockMeta }) {
  return <BoardShell block={block} definition={definition} tile={RenewalCard} />;
}
