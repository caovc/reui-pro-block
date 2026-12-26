import { useState } from "react";
import {
  CalendarClock,
  CircleDollarSign,
  CreditCard,
  Radar,
  Shield,
  Webhook,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogTrigger } from "@/components/ui/dialog";
import type { BlockMeta } from "@/data/types";
import { DialogSurface } from "./dialog-variants/first-run/free/dialog-surface";
import type { BoardDefinition } from "./board-definition";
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
import { BoardShell, type BoardTools } from "./board-shell";
import { checklistIssue, completedPercent } from "./board-signals";
import { DetailLine, Meter, Person, type TileProps } from "./board-ui";

const services = {
  Checkout: CreditCard,
  Accounts: Shield,
  Billing: CircleDollarSign,
  Integrations: Webhook,
  Search: Radar,
  Tools: Wrench,
};
const environments = ["Production", "Staging", "Preview"];
const risks = {
  Medium: "info-light",
  Low: "secondary",
  High: "warning-light",
  Critical: "destructive-light",
} as const;

function change(
  title: string,
  service: keyof typeof services,
  risk: keyof typeof risks,
  owner: number,
  offset: number,
  time: string,
  done: number,
  total: number,
  environment = 0,
) {
  return {
    title,
    service,
    risk,
    owner: team[owner],
    window: dayFromNow(offset) + "T" + time,
    done: String(done),
    total: String(total),
    environment: environments[environment],
  };
}

const definition: BoardDefinition = {
  layout: "release",
  title: "Release Readiness Board",
  description: "Readiness, risk, and launch checks.",
  create: "New change",
  noun: "change",
  prefix: "REL",
  titleLabel: "Change title",
  facet: "risk",
  fields: [
    choice("service", "Service", Object.keys(services)),
    choice("risk", "Risk", Object.keys(risks)),
    choice("environment", "Environment", environments),
    ownerField,
    field("window", "Launch window (UTC)", dayFromNow(1) + "T16:00", "datetime-local"),
    quantity("done", "Completed checks", 0, 100),
    quantity("total", "Total checks", 5, 100, 1),
  ],
  validate: checklistIssue,
  stages: [
    {
      name: "Intake",
      tone: "slate",
      add: "Add intake change",
      cards: [
        change("Show delivery estimates before payment", "Checkout", "Medium", 0, 1, "20:00", 1, 4),
        change(
          "Add a resend option for workspace invites",
          "Accounts",
          "Low",
          1,
          2,
          "16:30",
          2,
          4,
          1,
        ),
        change("Track receipt delivery in the admin log", "Billing", "Low", 2, 2, "19:00", 1, 3, 1),
      ],
    },
    {
      name: "Review Needed",
      tone: "violet",
      add: "Add review change",
      cards: [
        change(
          "Roll out regional payment preferences",
          "Checkout",
          "Critical",
          3,
          1,
          "22:00",
          2,
          5,
        ),
        change("Queue partner activity summaries", "Integrations", "High", 4, 2, "18:30", 3, 5),
        change("Confirm backup processor settings", "Checkout", "High", 5, 2, "21:00", 2, 5),
      ],
    },
    {
      name: "Blocked",
      tone: "rose",
      add: "Add blocked change",
      cards: [
        change("Reconcile credits across currencies", "Billing", "High", 6, 3, "16:00", 3, 6),
        change("Rebuild archived document index", "Search", "Medium", 7, 3, "18:00", 2, 4, 2),
      ],
    },
    {
      name: "Scheduled",
      tone: "blue",
      add: "Add scheduled change",
      cards: [
        change("Publish the new report builder", "Tools", "Medium", 2, 4, "19:30", 4, 5),
        change("Refresh login device history", "Accounts", "Low", 0, 4, "21:00", 4, 5),
        change(
          "Sync inventory labels with partners",
          "Integrations",
          "Medium",
          4,
          4,
          "21:30",
          3,
          4,
          1,
        ),
      ],
    },
    {
      name: "Ready",
      tone: "amber",
      add: "Add ready change",
      cards: [
        change("Tune suggested searches", "Search", "Low", 5, 1, "15:00", 4, 4),
        change("Update tax breakdown on receipts", "Billing", "Medium", 3, 1, "17:00", 5, 5),
      ],
    },
    {
      name: "Shipped",
      tone: "green",
      add: "Add shipped change",
      cards: [
        change("Add workspace activity filters", "Tools", "Low", 7, -1, "20:00", 4, 4),
        change("Restore checkout notes after refresh", "Checkout", "Low", 1, -2, "15:30", 3, 3),
      ],
    },
  ],
};

function launchLabel(window: string) {
  return dayLabel(window) + ", " + window.slice(11, 16) + " UTC";
}

function Windows({ board, edit }: BoardTools) {
  const [open, setOpen] = useState(false);
  const schedule = Object.entries(board.columns)
    .flatMap(([lane, items]) => items.map((item) => ({ lane, item })))
    .sort((a, b) => a.item.window.localeCompare(b.item.window));
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          <CalendarClock />
          Windows
        </Button>
      </DialogTrigger>
      <DialogSurface
        id={108}
        title="Release windows"
        description="Select any scheduled change to review its UTC launch window."
        className="[&_.refined-dialog-header]:p-4 [&_.refined-dialog-body]:px-4 [&_.refined-dialog-footer]:p-4"
        footer={
          <DialogClose asChild>
            <Button type="button">Done</Button>
          </DialogClose>
        }
      >
        <div className="grid min-w-0 divide-y">
          {!schedule.length && <p>No launches scheduled.</p>}
          {schedule.map(({ lane, item }) => (
            <Button
              key={item.id}
              type="button"
              variant="ghost"
              className="h-auto min-w-0 flex-col items-start gap-1 rounded-none py-3 text-left whitespace-normal"
              onClick={() => {
                setOpen(false);
                requestAnimationFrame(() => edit(lane, item));
              }}
            >
              <span className="text-xs text-muted-foreground">
                {launchLabel(item.window)} · {board.stages[lane].name}
              </span>
              <span className="max-w-full wrap-anywhere">{item.title}</span>
            </Button>
          ))}
        </div>
      </DialogSurface>
    </Dialog>
  );
}

function ChangeCard({ item }: TileProps) {
  const Icon = services[item.service as keyof typeof services];
  const percentage = completedPercent(item.done, item.total);
  const tone: Tone =
    percentage === 100
      ? "green"
      : item.risk === "Critical"
        ? "rose"
        : percentage >= 50
          ? "blue"
          : "slate";
  return (
    <Frame dense className="rounded-xl">
      <FramePanel className="grid min-w-0 grid-cols-1 gap-2.5 p-3">
        <header className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="mb-1 text-xs font-medium text-muted-foreground">{item.id}</p>
            <h3 className="line-clamp-2 font-medium wrap-anywhere">{item.title}</h3>
          </div>
          <Badge variant={risks[item.risk as keyof typeof risks]}>{item.risk}</Badge>
        </header>
        <DetailLine icon={<Icon />}>
          {item.service}
          <Badge variant="outline" size="sm">
            {item.environment}
          </Badge>
        </DetailLine>
        <DetailLine icon={<CalendarClock />}>{launchLabel(item.window)}</DetailLine>
        <Person name={item.owner} />
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Checklist</span>
          <span className="text-xs font-medium">
            {item.done}/{item.total} - {percentage}%
          </span>
        </div>
        <Meter label={item.id + " checklist progress"} value={percentage} tone={tone} />
      </FramePanel>
    </Frame>
  );
}

export default function ReleaseReadiness({ block }: { block: BlockMeta }) {
  return <BoardShell block={block} definition={definition} tile={ChangeCard} tools={Windows} />;
}
