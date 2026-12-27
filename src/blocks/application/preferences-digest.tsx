// ReUI c-card-1, c-item-1, c-progress-8 and c-switch-1. The matrix scrolls
// within its card so keyboard navigation can reach both delivery columns.
import { Bell, CalendarCheck, Clock, Mail } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Card, CardFooter, CardHeader } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Progress } from "@/components/ui/progress";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { Hint } from "./wizard-billing-fields";
import { PreferenceHeading, ProfileHeader } from "./preferences-digest-header";
import { NotificationTable } from "./preferences-digest-matrix";
import { initialRoutes, type AlertGroup } from "./preferences-digest-model";
import { useRoutes } from "./preferences-digest-routes";
import { ProfileReturn } from "./preferences-return";

const briefing = [
  {
    name: "Time",
    icon: Clock,
    value: "8:30",
    suffix: "AM local",
    readiness: 92,
    hint: "The weekday digest arrives before your first working block.",
  },
  {
    name: "Channel",
    icon: Mail,
    value: "Email",
    suffix: "Digest",
    readiness: 97,
    hint: "The daily summary goes to your profile email address.",
  },
  {
    name: "Scope",
    icon: CalendarCheck,
    value: "Today",
    suffix: "+ overdue",
    readiness: 78,
    hint: "The summary includes work due today and unfinished follow-ups.",
  },
];

const channels = ["Email", "In App"] as const;
const alerts: AlertGroup = {
  title: "Alert Type",
  alerts: [
    {
      name: "Direct mentions",
      detail: "When someone tags you in a note, comment, or shared handoff.",
      delivery: channels,
    },
    {
      name: "Thread replies",
      detail: "When a teammate replies to work you started or followed.",
      delivery: channels,
    },
    {
      name: "Approval requests",
      detail: "Role reviews, access decisions, and requests waiting on you.",
      delivery: channels,
    },
    {
      name: "Ownership changes",
      detail: "When work is assigned to you or handed back to your queue.",
      delivery: ["In App"],
    },
    {
      name: "Shared files",
      detail: "When a teammate drops a brief, recap, or attachment into a thread.",
      delivery: ["Email"],
    },
    {
      name: "Workflow reviews",
      detail: "When an automation request is approved, denied, or sent back.",
      delivery: channels,
    },
  ],
};
const defaults = { ...initialRoutes([alerts], channels), digest: true };

function Briefing() {
  return (
    <Card
      role="group"
      aria-label="Daily Briefing"
      className="grid gap-0 divide-y py-0 md:grid-cols-3 md:divide-x md:divide-y-0"
    >
      {briefing.map(({ name, icon: Icon, value, suffix, readiness, hint }) => (
        <div key={name} className="flex min-w-0 gap-3 px-5 py-4">
          <IconTile variant="elevated" size="sm" className="[--icon-tile-size:2.25rem]">
            <Icon />
          </IconTile>
          <div className="grid min-w-0 flex-1 gap-1">
            <div className="flex items-center gap-1 font-medium">
              {name}
              <Hint name={name + " info"} detail={hint} />
            </div>
            <div className="flex flex-wrap items-baseline gap-x-1.5">
              <strong className="text-base font-semibold tracking-tight">{value}</strong>
              <span className="text-xs font-medium text-muted-foreground">{suffix}</span>
            </div>
            <div className="flex items-center gap-2">
              <Progress
                aria-label={name + " readiness"}
                value={readiness}
                className={cn(
                  "min-w-0 flex-1",
                  readiness >= 90
                    ? "**:data-[slot=progress-indicator]:bg-success"
                    : "**:data-[slot=progress-indicator]:bg-amber-500",
                )}
              />
              <span className="text-[10px] leading-3 text-muted-foreground tabular-nums">
                {readiness}%
              </span>
            </div>
          </div>
        </div>
      ))}
    </Card>
  );
}

export default function NotificationDigest({ block }: BlockProps) {
  const { values, change } = useRoutes("profile-5", defaults);
  return (
    <ProfileReturn label="Return to notifications">
      {(openProfile) => (
        <TooltipProvider>
          <section aria-label={block.name} className="reui-reference w-full p-4 sm:py-12">
            <div className="mx-auto flex max-w-3xl flex-col gap-8">
              <ProfileHeader
                title="Notification Settings"
                description="Set digest cadence and route collaboration alerts across email and in-app delivery."
                onBack={openProfile}
              >
                <Badge variant={values.digest ? "success-light" : "secondary"}>
                  {values.digest ? "Synced" : "Paused"}
                </Badge>
              </ProfileHeader>
              <section className="grid min-w-0 gap-3">
                <PreferenceHeading
                  title="Daily Briefing"
                  description="Batch open work into one calm morning summary."
                />
                <Briefing />
                <Card className="px-5">
                  <Item className="items-start justify-between gap-4 rounded-none border-0 p-0">
                    <div className="flex min-w-0 gap-3">
                      <ItemMedia>
                        <IconTile variant="elevated" className="size-[42px]">
                          <Bell />
                        </IconTile>
                      </ItemMedia>
                      <ItemContent className="min-w-0 gap-0.5">
                        <ItemTitle className="flex-wrap overflow-visible">
                          Morning Digest <Badge variant="info-light">Weekdays</Badge>
                        </ItemTitle>
                        <ItemDescription className="max-w-[19rem] line-clamp-none leading-5">
                          Bundle due-today work and overdue follow-ups into one calm summary.
                        </ItemDescription>
                      </ItemContent>
                    </div>
                    <Field orientation="horizontal" className="w-full justify-between sm:w-auto">
                      <span className="text-sm text-muted-foreground sm:hidden">
                        {values.digest ? "Enabled" : "Disabled"}
                      </span>
                      <Switch
                        aria-label="Morning Digest"
                        checked={values.digest}
                        onCheckedChange={(checked) => change("digest", checked)}
                      />
                    </Field>
                  </Item>
                </Card>
              </section>
              <section className="grid min-w-0 gap-3">
                <PreferenceHeading
                  title="Collaboration Alerts"
                  description="Route shared-work events to email or in-app delivery."
                />
                <Card className="min-w-0 gap-0 py-0">
                  <CardHeader className="flex items-center justify-between gap-3 border-b px-5 py-3">
                    <div className="grid gap-0.5">
                      <h3 className="font-medium">Delivery Rules</h3>
                      <p className="text-xs text-muted-foreground">
                        Choose a channel for each collaboration event.
                      </p>
                    </div>
                    <Badge variant="secondary">{alerts.alerts.length} types</Badge>
                  </CardHeader>
                  <ScrollArea className="min-w-0">
                    <div className="min-w-[43rem]">
                      <NotificationTable
                        group={alerts}
                        channels={channels}
                        values={values}
                        change={change}
                        detailed
                      />
                    </div>
                    <ScrollBar orientation="horizontal" />
                  </ScrollArea>
                  <CardFooter className="gap-1 px-5 text-muted-foreground">
                    Keep direct mentions and approval requests reachable.
                    <Hint
                      name="Notification routing guidance"
                      detail="To avoid missing a request, keep at least one channel on for these alerts."
                    />
                  </CardFooter>
                </Card>
              </section>
            </div>
          </section>
        </TooltipProvider>
      )}
    </ProfileReturn>
  );
}
