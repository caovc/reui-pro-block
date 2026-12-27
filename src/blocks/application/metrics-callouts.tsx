// Adapted from free ReUI c-card-1, MIT (c) Keenthemes.
// https://reui.io/r/radix-nova/c-card-1.json
import { Activity, ArrowRight, TrendingUp, Users } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardTitle } from "@/components/ui/card";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { DashboardDialog } from "./dash-shared";

const stories = [
  {
    title: "NPS Improvement",
    value: "27.3%",
    icon: Activity,
    color: "bg-blue-600",
    summary: "Our new onboarding flow increased Net Promoter Score by 27.3% in Q2.",
    action: "Read full story",
    detail:
      "The team shortened setup and added guided examples. The follow-up survey showed a nine-point gain.",
    figures: [
      ["Q1 score", "33"],
      ["Q2 score", "42"],
      ["Survey responses", "614"],
    ],
  },
  {
    title: "Active Users",
    value: "8,200",
    icon: Users,
    color: "bg-emerald-700",
    summary: "Highest monthly active users since launch. Engagement up 12% MoM.",
    action: "See user insights",
    detail: "Monthly active users grouped by the first session they started this month.",
    figures: [
      ["Returning", "5,380"],
      ["New", "2,120"],
      ["Reactivated", "700"],
    ],
  },
  {
    title: "ARR Growth",
    value: "$1.4M",
    icon: TrendingUp,
    color: "bg-fuchsia-700",
    summary: "Annual recurring revenue grew by $1.4M in the last quarter.",
    action: "View ARR breakdown",
    detail: "Quarterly changes in annual recurring revenue, in US dollars.",
    figures: [
      ["New accounts", "+$900K"],
      ["Expansion", "+$650K"],
      ["Churn", "−$150K"],
    ],
  },
] as const;

function Callout({ story }: { story: (typeof stories)[number] }) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  return (
    <Card
      role="article"
      aria-label={story.title}
      className={cn("min-w-0 gap-0 rounded-[1.125rem] py-0 text-white shadow-lg", story.color)}
    >
      <CardContent className="flex-1 px-6 pt-6 pb-8">
        <story.icon aria-hidden className="mb-3 size-6 text-white/60" />
        <p className="text-3xl font-bold">{story.value}</p>
        <CardTitle className="mt-6 leading-6 font-semibold">
          <h2>{story.title}</h2>
        </CardTitle>
        <CardDescription className="mt-1 text-white">{story.summary}</CardDescription>
      </CardContent>
      <CardFooter className="rounded-none border-0 bg-black/90 p-0">
        <Button
          variant="ghost"
          type="button"
          onClick={(event) => setAnchor(event.currentTarget)}
          className="h-auto w-full justify-between rounded-none px-6 py-4 text-white hover:bg-white/10 hover:text-white focus-visible:ring-inset focus-visible:ring-white"
        >
          {story.action}
          <ArrowRight className="size-5" />
        </Button>
      </CardFooter>
      {anchor && (
        <DashboardDialog
          title={story.title}
          description={story.detail}
          returnTo={anchor}
          onClose={() => setAnchor(null)}
        >
          <dl className="divide-y text-sm">
            {story.figures.map(([name, value]) => (
              <div key={name} className="flex flex-wrap justify-between gap-1 py-2">
                <dt className="text-muted-foreground">{name}</dt>
                <dd className="font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </DashboardDialog>
      )}
    </Card>
  );
}

export default function KpiCallouts({ block }: BlockProps) {
  return (
    <section
      aria-label={block.name}
      className="reui-reference grid w-full min-w-0 grid-cols-1 gap-8 p-10 max-[360px]:px-4 md:grid-cols-3 lg:p-20"
    >
      {stories.map((story) => (
        <Callout key={story.title} story={story} />
      ))}
    </section>
  );
}
