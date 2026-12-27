import { CircleCheck, Headphones, Smile } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import type { BlockProps } from "@/data/types";
import { relativeChange } from "./metrics-churn-change";

const tickets = { closed: 343, open: 7, previousRate: 96 };
const total = tickets.closed + tickets.open;
const resolution = (100 * tickets.closed) / total;
const ratings = { points: 1353, responses: 282 };

const cards = [
  {
    name: "Support Tickets",
    icon: Headphones,
    color: "text-blue-500",
    value: total.toLocaleString("en-US"),
    tone: "focus-light",
    detail: tickets.open + " Open, " + tickets.closed + " Closed",
  },
  {
    name: "Resolved",
    icon: CircleCheck,
    color: "text-emerald-500",
    value: Math.round(resolution) + "%",
    tone: "success-light",
    detail: relativeChange(resolution, tickets.previousRate) + " this month",
  },
  {
    name: "Satisfaction Rate",
    icon: Smile,
    color: "text-orange-500",
    value: (ratings.points / ratings.responses).toFixed(1),
    tone: "warning-light",
    detail: "Avg. (out of 5)",
  },
] as const;

export default function SupportSummary({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="p-4 min-[384px]:p-10 md:p-20">
      <div className="mx-auto grid max-w-5xl gap-5 md:grid-cols-3">
        {cards.map(({ name, value, color, icon: Icon, tone, detail }) => (
          <Frame role="article" aria-label={name} key={name} className="min-w-0">
            <FramePanel className="flex flex-col items-start gap-6">
              <IconTile variant="elevated" className="size-10.5">
                <Icon aria-hidden="true" className={"size-4 " + color} />
              </IconTile>
              <div>
                <strong className="block text-2xl leading-7">{value}</strong>
                <h2 className="text-sm font-medium text-muted-foreground">{name}</h2>
              </div>
              <Badge variant={tone} className="mt-auto">
                {detail}
              </Badge>
            </FramePanel>
          </Frame>
        ))}
      </div>
    </section>
  );
}
