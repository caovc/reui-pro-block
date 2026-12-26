// ReUI Timeline and Badge with the free c-progress-2 track and indicator.
import { Bell, FilePenLine, Target, UserRoundPlus } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/reui/badge";
import {
  Timeline,
  TimelineContent,
  TimelineDate,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from "@/components/reui/timeline";
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/template-progress";
import { metricSummary } from "./sheet-settings-model";
import type { SettingsSheetProps } from "./sheet-settings-ui";

const activation = { count: 801, total: 1284, target: 70, prior: 59.3, threshold: 55 };
const lead = "Maya Ellis";
const monitor = "Sofia Reed";
const owners = [lead, "Leila Grant", "Noah Bennett", "Iris Chen"];
const changes = [
  {
    title: "Target raised to " + activation.target + "%",
    date: "2 days ago",
    stamp: "2026-06-12",
    author: owners[1],
    icon: Target,
    description: "Leila raised the target from 65% after the onboarding update.",
  },
  {
    title: "Alert threshold set to " + activation.threshold + "%",
    date: "Jun 9",
    stamp: "2026-06-09",
    author: monitor,
    icon: Bell,
    description:
      "The alert now waits for two days of lower activation before notifying the owners.",
  },
  {
    title: "Definition updated",
    date: "Jun 2",
    stamp: "2026-06-02",
    author: lead,
    icon: FilePenLine,
    description:
      "Applying a template (EVT-1842) now counts as activation in place of viewing a report.",
  },
  {
    title: owners[2] + " added as owner",
    date: "May 28",
    stamp: "2026-05-28",
    author: owners[2],
    icon: UserRoundPlus,
    description: "Noah joined the team reviewing retention in week four.",
  },
];

function Person({ name, compact = false }: { name: string; compact?: boolean }) {
  const avatar = (
    <Avatar
      size="sm"
      title={name}
      aria-hidden={!compact}
      role={compact ? "img" : undefined}
      aria-label={compact ? name : undefined}
      className={compact ? undefined : "data-[size=sm]:size-5"}
    >
      <AvatarFallback className="group-data-[size=sm]/avatar:text-[10px]">
        {name
          .split(" ")
          .map((part) => part[0])
          .join("")}
      </AvatarFallback>
    </Avatar>
  );
  if (compact) return avatar;
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
      {avatar}
      {name}
    </span>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <Separator />
      <section aria-label={title} className="grid gap-3 p-4 sm:px-5">
        <h4 className="text-xs font-medium text-muted-foreground uppercase">{title}</h4>
        {children}
      </section>
    </>
  );
}

function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-2.5">
      {items.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[minmax(0,38%)_minmax(0,1fr)] gap-2">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="[overflow-wrap:anywhere]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function SheetMetric(_props: SettingsSheetProps) {
  const { count, total, target, prior, threshold } = activation;
  const { percent, delta, readiness } = metricSummary(count, total, prior, target);
  const volume = count.toLocaleString("en-US") + " of " + total.toLocaleString("en-US");
  return (
    <>
      <div className="grid shrink-0 gap-2 border-b p-4 sm:px-5">
        <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
          <Target aria-hidden className="size-3.5" />
          MET-609
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold tracking-tight">Activation rate</h3>
          <Badge variant="success-light">On track</Badge>
        </div>
        <p className="text-xs text-muted-foreground">{volume} workspaces activated in 28 days.</p>
      </div>
      <ScrollArea className="min-h-0 min-w-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:block!">
        <div className="text-sm [overflow-wrap:anywhere]">
          <section aria-label="Current activation" className="grid gap-3 p-4 tabular-nums sm:px-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <strong className="text-4xl font-semibold tracking-tight">{percent}%</strong>
                <Badge variant="success-light">
                  {delta > 0 ? "+" : ""}
                  {delta} pts
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">vs {prior}% prior 28 days</p>
            </div>
            <Progress
              value={readiness}
              aria-label="Activation target progress"
              className="mt-1 **:data-[slot=progress-indicator]:bg-emerald-500 **:data-[slot=progress-track]:bg-[repeating-linear-gradient(120deg,transparent_0_2px,var(--border)_2px_4px)]"
            />
            <div className="flex justify-between gap-2 text-xs text-muted-foreground">
              <span>Target {target}%</span>
              <span>{readiness}% ready</span>
            </div>
            <p className="text-muted-foreground">{volume} new workspaces activated</p>
          </section>
          <Section title="Definition">
            <Facts
              items={[
                [
                  "Activation event",
                  <code key="event" className="text-xs">
                    template_applied
                  </code>,
                ],
                ["Source feature", "Template gallery (FEA-118)"],
                ["Segment", "Trial workspaces over 20 seats"],
                ["Window", "Last 28 days"],
                [
                  "Definition",
                  <code key="formula" className="text-xs">
                    activated / new workspaces
                  </code>,
                ],
                ["Refreshed", "Hourly · 2h ago"],
              ]}
            />
          </Section>
          <Section title="Owners">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AvatarGroup className="-space-x-1">
                {owners.map((name) => (
                  <Person compact key={name} name={name} />
                ))}
              </AvatarGroup>
              <p className="text-xs">
                <span className="font-medium">{lead}</span>{" "}
                <span className="text-muted-foreground">· leads</span>
              </p>
            </div>
          </Section>
          <Section title="Alert rule">
            <div className="flex items-start gap-3">
              <Bell aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-500" />
              <div className="grid min-w-0 flex-1 gap-1.5">
                <div className="flex flex-wrap justify-between gap-2">
                  <p className="font-medium">Activation drop</p>
                  <Badge variant="success-light">Armed</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Fires below {threshold}% · 2 day window
                </p>
                <Person name={monitor} />
              </div>
            </div>
          </Section>
          <Section title="Readout">
            <Facts
              items={[
                ["Decision", "Keep rollout at 50%"],
                ["Next review", "Jun 18, 9:00 AM"],
                ["Guardrail", "+1.6% ticket volume"],
                ["Export", "Ready for June report"],
              ]}
            />
          </Section>
          <Section title="Recent changes">
            <Timeline value={changes.length}>
              {changes.map(({ stamp, title, date, description, author, icon: Icon }, index) => (
                <TimelineItem key={stamp} step={index + 1}>
                  <TimelineHeader className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <TimelineSeparator className="bg-border!" />
                    <TimelineTitle className="text-sm font-medium">{title}</TimelineTitle>
                    <TimelineDate dateTime={stamp}>{date}</TimelineDate>
                    <TimelineIndicator className="grid size-5 place-items-center rounded-full border border-border! bg-muted">
                      <Icon className="size-3" />
                    </TimelineIndicator>
                  </TimelineHeader>
                  <TimelineContent className="grid gap-1.5">
                    <p>{description}</p>
                    <Person name={author} />
                  </TimelineContent>
                </TimelineItem>
              ))}
            </Timeline>
          </Section>
        </div>
      </ScrollArea>
    </>
  );
}
