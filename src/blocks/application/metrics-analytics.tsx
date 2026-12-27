import { Layers2, ShoppingCart, TrendingDown, TrendingUp, UsersRound } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import type { BlockProps } from "@/data/types";
import { relativeChange } from "./metrics-churn-change";

const cards = [
  {
    label: "Active Projects",
    value: 18,
    previous: 16,
    icon: Layers2,
    color: "text-emerald-500",
    tone: "success-light",
  },
  {
    label: "Orders Processed",
    value: 3544,
    previous: 3415,
    icon: ShoppingCart,
    color: "text-blue-500",
    tone: "focus-light",
  },
  {
    label: "Churned Users",
    value: 87,
    previous: 89,
    icon: UsersRound,
    color: "text-pink-500",
    tone: "success-light",
  },
] as const;

export default function AnalyticsOverview({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="p-4 min-[384px]:p-10 md:p-20">
      <div className="mx-auto grid max-w-7xl gap-4 md:grid-cols-3">
        {cards.map(({ label, value, previous, icon: Icon, color, tone }) => {
          const loss = value < previous;
          const Direction = loss ? TrendingDown : TrendingUp;
          return (
            <Frame role="article" aria-label={label} key={label} className="min-w-0">
              <FramePanel className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <IconTile variant="elevated" className="size-10.5">
                    <Icon aria-hidden="true" className={"size-4 " + color} />
                  </IconTile>
                  <Badge variant={loss ? "destructive-light" : tone}>
                    <Direction aria-hidden="true" />
                    {relativeChange(value, previous)}
                  </Badge>
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm font-medium text-muted-foreground">{label}</h2>
                  <strong className="block text-3xl tracking-tight">
                    {value.toLocaleString("en-US")}
                  </strong>
                </div>
                <p className="mt-auto text-xs text-muted-foreground">From Jan 01 - Jul 31, 2026</p>
              </FramePanel>
            </Frame>
          );
        })}
      </div>
    </section>
  );
}
