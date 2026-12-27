// ReUI line tabs keep one shared controlled matrix across all four groups.
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { BlockProps } from "@/data/types";
import { NotificationTable } from "./preferences-digest-matrix";
import { initialRoutes, type AlertGroup, type Channel } from "./preferences-digest-model";
import { useRoutes } from "./preferences-digest-routes";

const channels = ["Email", "Slack", "In-app"] as const;
function event(name: string, ...delivery: Channel[]) {
  return { name, delivery };
}
const groups: Record<string, AlertGroup[]> = {
  Projects: [
    {
      title: "Task activity",
      alerts: [
        event("Task assigned to you", "Email", "In-app"),
        event("Due date approaching", "Email"),
        event("Status changed", "In-app"),
        event("Mentioned in a comment", ...channels),
        event("File attachment added"),
      ],
    },
    {
      title: "Project updates",
      alerts: [
        event("Milestone completed", "Email", "In-app"),
        event("Sprint ended", "Email"),
        event("New member added to project", "In-app"),
        event("Project archived", "Email"),
      ],
    },
  ],
  Messages: [
    {
      title: "Direct messages",
      alerts: [
        event("New direct message", "Slack", "In-app"),
        event("Reaction to your message", "In-app"),
        event("Thread reply", "Slack", "In-app"),
      ],
    },
    {
      title: "Channel activity",
      alerts: [
        event("Mentioned in channel", ...channels),
        event("Added to a channel", "In-app"),
        event("New announcement posted", "Email", "In-app"),
      ],
    },
  ],
  Reports: [
    {
      title: "Scheduled reports",
      alerts: [
        event("Weekly activity summary", "Email"),
        event("Monthly performance report", "Email"),
        event("Usage statistics digest", "In-app"),
      ],
    },
  ],
  System: [
    {
      title: "Account activity",
      alerts: [
        event("New device login", "Email", "In-app"),
        event("Password changed", "Email"),
        event("API key created or revoked", "Email", "In-app"),
        event("Billing and invoice updates", "Email"),
      ],
    },
    {
      title: "Service updates",
      alerts: [
        event("Scheduled maintenance", ...channels),
        event("Incident notifications", ...channels),
        event("Product changelog", "In-app"),
      ],
    },
  ],
};
const defaults = initialRoutes(Object.values(groups).flat(), channels);

export default function NotificationChannels({ block }: BlockProps) {
  const { values, change } = useRoutes("settings-11", defaults);
  return (
    <section aria-label={block.name} className="reui-reference w-full p-4 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-xl font-semibold">Notification Channels</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Pick where each type of update lands so nothing important gets missed.
        </p>
        <Tabs defaultValue="Projects" className="mt-4 min-w-0 gap-5">
          <div className="-m-1 min-w-0 overflow-x-auto p-1 [scrollbar-width:none]">
            <TabsList
              variant="line"
              aria-label="Notification groups"
              className="min-w-max px-0 max-[370px]:gap-0"
            >
              {Object.keys(groups).map((name) => (
                <TabsTrigger
                  key={name}
                  value={name}
                  className="max-[370px]:px-1 max-[370px]:text-xs"
                >
                  {name}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {Object.entries(groups).map(([name, tables]) => (
            <TabsContent value={name} key={name} className="min-w-0 space-y-5">
              {tables.map((group) => (
                <NotificationTable
                  key={group.title}
                  group={group}
                  channels={channels}
                  values={values}
                  change={change}
                />
              ))}
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  );
}
