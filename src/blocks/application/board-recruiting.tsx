import { CalendarClock, CircleDollarSign, Flag, MapPin } from "lucide-react";
import { Frame, FramePanel } from "@/components/reui/frame";
import type { BlockMeta } from "@/data/types";
import { cn } from "@/lib/utils";
import { palette, type BoardDefinition } from "./board-definition";
import {
  choice,
  dayFromNow,
  dayLabel,
  field,
  ownerField,
  quantity,
  team,
  type Tone,
} from "./board-model";
import { BoardShell } from "./board-shell";
import { DetailLine, Meter, Person, Signal, type TileProps } from "./board-ui";

const scorecards: Record<string, Tone> = {
  "Not started": "slate",
  Draft: "blue",
  Ready: "violet",
  Submitted: "green",
};
const offices = [
  { city: "Toronto, CA", zone: "ET" },
  { city: "Austin, US", zone: "CT" },
  { city: "Portland, US", zone: "PT" },
  { city: "Boston, US", zone: "ET" },
  { city: "Vancouver, CA", zone: "PT" },
];

function candidate(
  title: string,
  role: string,
  office: number,
  score: number,
  scorecard: string,
  days: number,
  salary: number,
  flag = "None",
) {
  return {
    title,
    role,
    owner: team[office],
    ...offices[office],
    score: String(score),
    scorecard,
    date: dayFromNow(days),
    band: "$" + salary + "k–$" + (salary + 24) + "k",
    flag,
  };
}

const definition: BoardDefinition = {
  layout: "recruiting",
  title: "Recruiting Pipeline",
  description: "Track candidate fit, interviews, scorecards, and offer readiness.",
  create: "Add candidate",
  noun: "candidate",
  prefix: "APP",
  titleLabel: "Candidate name",
  facet: "scorecard",
  fields: [
    field("role", "Open role", "Product designer"),
    { ...ownerField, label: "Recruiter" },
    field("city", "Location", "Toronto, CA"),
    choice("zone", "Time zone", ["ET", "CT", "PT", "MT", "UTC"]),
    field("date", "Interview date", dayFromNow(7), "date"),
    field("band", "Salary range", "$125k–$150k"),
    quantity("score", "Match score (%)", 50, 100),
    choice("scorecard", "Scorecard", Object.keys(scorecards)),
    choice("flag", "Follow-up", ["None", "Reschedule", "Notes due", "Offer deadline"]),
  ],
  stages: [
    {
      name: "Sourced",
      tone: "slate",
      add: "Add sourced candidate",
      cards: [
        candidate("Ari Silva", "Staff Product Designer", 0, 47, "Not started", 7, 178),
        candidate("Rowan Terry", "Senior Data Engineer", 1, 39, "Draft", 8, 164),
        candidate("Lina Patel", "Senior UX Researcher", 2, 32, "Not started", 10, 132),
      ],
    },
    {
      name: "Screen",
      tone: "blue",
      add: "Add screen",
      cards: [
        candidate("Uma Foster", "Principal Frontend Engineer", 4, 58, "Ready", 6, 196),
        candidate("Theo Yan", "Lifecycle Marketing Lead", 3, 61, "Draft", 5, 145, "Reschedule"),
      ],
    },
    {
      name: "Hiring Manager",
      tone: "violet",
      add: "Add manager review",
      cards: [
        candidate("Taylor Briggs", "Engineering Manager", 2, 74, "Ready", 4, 185),
        candidate("Elian Pierce", "Staff Product Analyst", 0, 69, "Draft", 5, 152, "Notes due"),
        candidate("Riley Park", "Senior Product Manager", 1, 72, "Ready", 6, 169),
      ],
    },
    {
      name: "Panel",
      tone: "amber",
      add: "Add panel interview",
      cards: [
        candidate("Iris Lee", "Design Systems Lead", 3, 82, "Submitted", 3, 182),
        candidate("Anton Reyes", "Senior Platform Engineer", 2, 78, "Ready", 4, 176),
      ],
    },
    {
      name: "Scorecard",
      tone: "ink",
      add: "Add scorecard review",
      cards: [
        candidate("Nola Cruz", "Head of Customer Success", 4, 88, "Submitted", 2, 205),
        candidate("Bea Garner", "Content Designer", 3, 81, "Draft", 1, 121, "Notes due"),
        candidate("Eden Hall", "Sales Engineer", 2, 86, "Submitted", 2, 159),
      ],
    },
    {
      name: "Offer",
      tone: "green",
      add: "Add offer",
      cards: [
        candidate(
          "Kiran Blair",
          "Staff Product Manager",
          0,
          92,
          "Submitted",
          1,
          191,
          "Offer deadline",
        ),
        candidate("Jade Quinn", "Principal Engineer", 1, 96, "Submitted", 0, 215),
      ],
    },
  ],
};

function CandidateCard({ item }: TileProps) {
  const score = Number(item.score);
  const tone = score >= 75 ? "green" : score >= 55 ? "violet" : score >= 35 ? "blue" : "slate";
  return (
    <Frame dense className="rounded-xl">
      <FramePanel className="grid min-w-0 grid-cols-1 gap-2.5 p-3">
        <div title={"Recruiter " + item.owner}>
          <Person
            name={item.title}
            detail={item.role}
            className="[&_[data-slot=item-title]]:text-base [&_[data-slot=item-title]]:font-semibold [&_[data-slot=item-description]]:text-sm"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 font-medium">
            <span className="text-muted-foreground">Match score</span>
            <span className={palette[tone].ink}>{score}%</span>
          </div>
          <Meter label={item.title + " match score"} value={score} tone={tone} />
        </div>
        <DetailLine icon={<MapPin />}>
          <span className="truncate">{item.city}</span>
          <span className="text-muted-foreground">{item.zone}</span>
        </DetailLine>
        <DetailLine icon={<CalendarClock />}>{dayLabel(item.date, true)}</DetailLine>
        <DetailLine icon={<CircleDollarSign />}>
          <span className="truncate">{item.band}</span>
        </DetailLine>
        <div className="flex flex-wrap items-center justify-between gap-1">
          <Signal label={item.scorecard} tone={scorecards[item.scorecard]} />
          <span
            className={cn(
              "inline-flex items-center gap-1 text-xs text-muted-foreground",
              item.flag !== "None" && "text-destructive",
            )}
          >
            {item.flag === "None" ? (
              "Scorecard tracked"
            ) : (
              <>
                <Flag className="size-3" />
                {item.flag}
              </>
            )}
          </span>
        </div>
      </FramePanel>
    </Frame>
  );
}

export default function RecruitingPipeline({ block }: { block: BlockMeta }) {
  return <BoardShell block={block} definition={definition} tile={CandidateCard} />;
}
