import { useId, useState } from "react";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import type { BlockProps } from "@/data/types";
import { AppMark } from "./preferences-apps-mark";

const channels = [
  {
    name: "n8n",
    description: "Track sample automation jobs across your workspace.",
    connected: false,
    events: [
      { label: "Workflow runs", detail: "Log successful jobs and completed tasks", enabled: true },
      { label: "Failure alerts", detail: "Flag failed jobs for the team to retry", enabled: true },
    ],
  },
  {
    name: "Slack",
    description: "Share call notes and recent activity with your team.",
    connected: true,
    events: [
      { label: "Messages", detail: "Show incoming messages in my channel", enabled: true },
      { label: "Alerts", detail: "Show system alerts in my channel", enabled: true },
    ],
  },
  {
    name: "Discord",
    description: "Route project updates to your community channels.",
    connected: true,
    events: [
      { label: "Deploys", detail: "Announce successful deployments", enabled: true },
      { label: "Errors", detail: "Post error reports to a channel", enabled: false },
    ],
  },
  {
    name: "Stripe",
    description: "Follow subscription updates and payment events.",
    connected: false,
    events: [
      { label: "Renewal events", detail: "Add renewals to the workspace timeline", enabled: true },
      {
        label: "Failed payments",
        detail: "Alert the team when a payment needs attention",
        enabled: false,
      },
    ],
  },
];

// Keep the ReUI c-switch-6 controls in a c-item-5 list. Disconnecting hides
// their rows while the card retains the last local choice for each channel.
function EventCard({ app }: { app: (typeof channels)[number] }) {
  const id = useId();
  const [connected, setConnected] = useState(app.connected);
  const [events, setEvents] = useState(app.events);
  const action = connected ? "Disconnect" : "Connect";
  return (
    <Frame role="article" aria-label={app.name}>
      <FramePanel>
        <Item className="flex-nowrap gap-2 p-0">
          <ItemMedia>
            <AppMark name={app.name} />
          </ItemMedia>
          <ItemContent className="min-w-0">
            <ItemTitle>{app.name}</ItemTitle>
            <ItemDescription>{app.description}</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Button
              type="button"
              size="sm"
              variant={connected ? "outline" : "default"}
              aria-label={action + " " + app.name}
              aria-expanded={connected}
              onClick={() => setConnected(!connected)}
            >
              {action}
            </Button>
          </ItemActions>
        </Item>
        {connected && (
          <ItemGroup className="mt-3 gap-2" aria-label={app.name + " event channels"}>
            {events.map(({ label, detail, enabled }, index) => (
              <Item key={label} role="listitem" variant="muted" className="flex-nowrap">
                <ItemContent className="min-w-0">
                  <FieldLabel htmlFor={id + index} className="cursor-pointer">
                    {label}
                  </FieldLabel>
                  <ItemDescription className="line-clamp-none">{detail}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Switch
                    id={id + index}
                    aria-label={label}
                    checked={enabled}
                    onCheckedChange={(checked) =>
                      setEvents(
                        events.map((event, i) =>
                          i === index ? { ...event, enabled: checked } : event,
                        ),
                      )
                    }
                  />
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        )}
      </FramePanel>
    </Frame>
  );
}

export default function IntegrationEvents({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="reui-reference p-4 min-[384px]:p-8 md:p-16">
      <div className="mx-auto max-w-2xl space-y-4">
        <header className="space-y-0.5">
          <h2 className="text-xl font-semibold">Integrations</h2>
          <p className="text-sm text-muted-foreground">
            Choose which events from connected apps appear in this demo workspace.
          </p>
        </header>
        {channels.map((app) => (
          <EventCard key={app.name} app={app} />
        ))}
      </div>
    </section>
  );
}
