import { TrendingDown, TrendingUp, UserRoundPlus } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import type { BlockProps } from "@/data/types";
import { relativeChange } from "./metrics-churn-change";

const metrics = [
  {
    name: "Total Sales & Cost",
    period: "Last 60 days",
    value: 932_040,
    previous: 890_000,
    unit: "usd",
    compare: "prev. 60 days",
  },
  {
    name: "New Customers",
    period: "This quarter",
    value: 1_304,
    previous: 1_250,
    unit: "count",
    compare: "last quarter",
  },
  {
    name: "Churn Rate",
    period: "Last 30 days",
    value: 2.6,
    previous: 2.9,
    unit: "rate",
    compare: "prev. 30 days",
  },
] as const;

function display(value: number, unit: (typeof metrics)[number]["unit"], change = false) {
  const sign = change && value > 0 ? "+" : "";
  if (unit === "usd") return (change ? sign : "$") + (value / 1000).toFixed(2) + "k";
  if (unit === "rate") return sign + value.toFixed(1) + (change ? " pp" : "%");
  return sign + value.toLocaleString("en-US");
}

// ReUI c-frame-1 keeps the three comparisons on a single inset surface.
export default function CustomerChanges({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="p-4 min-[384px]:p-10 md:p-20">
      <Frame className="mx-auto max-w-7xl">
        <FramePanel className="grid divide-y p-0 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          {metrics.map(({ name, period, value, previous, unit, compare }) => {
            const loss = value < previous;
            const Icon = loss ? TrendingDown : unit === "count" ? UserRoundPlus : TrendingUp;
            return (
              <article key={name} aria-label={name} className="min-w-0 space-y-6 p-6">
                <div className="space-y-0.5">
                  <h2 className="text-lg font-semibold">{name}</h2>
                  <p className="text-sm text-muted-foreground">{period}</p>
                </div>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-3xl tracking-tight">{display(value, unit)}</strong>
                    <Badge
                      variant={
                        loss
                          ? "destructive-light"
                          : unit === "count"
                            ? "focus-light"
                            : "success-light"
                      }
                    >
                      <Icon aria-hidden="true" />
                      {relativeChange(value, previous)}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {display(value - previous, unit, true)}
                    </span>{" "}
                    vs {compare}
                  </p>
                </div>
              </article>
            );
          })}
        </FramePanel>
      </Frame>
    </section>
  );
}
