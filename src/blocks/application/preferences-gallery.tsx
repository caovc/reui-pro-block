import { ExternalLink, Plug } from "lucide-react";
import { useState } from "react";
import { Frame, FrameFooter, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import type { BlockProps } from "@/data/types";
import { DashboardDialog } from "./dash-shared";
import { AppMark } from "./preferences-apps-mark";

const gallery = [
  [
    "Slack",
    "Post approvals and release notices to Slack channels.",
    "Channel names and project updates",
    true,
  ],
  [
    "Stripe",
    "Follow payouts and invoice retries in Stripe.",
    "Invoice status and payout totals",
    false,
  ],
  [
    "Supabase",
    "See database and sign-in events from Supabase.",
    "Database events and sign-in counts",
    true,
  ],
  [
    "n8n",
    "Track completed and failed n8n jobs in one place.",
    "Workflow names and run status",
    true,
  ],
  [
    "Zoom",
    "Turn Zoom recordings into meeting follow-ups.",
    "Meeting titles and recording links",
    false,
  ],
  [
    "Loom",
    "Keep Loom clips and feedback in one review queue.",
    "Video links and review comments",
    true,
  ],
  [
    "Discord",
    "Forward Discord moderation reports to the team.",
    "Channel names and moderation reports",
    false,
  ],
  [
    "Gemini",
    "Create first drafts and document outlines with Gemini.",
    "Selected document titles and excerpts",
    false,
  ],
  [
    "Spotify",
    "Share Spotify playlists with your workspace.",
    "Playlist titles and track lists",
    false,
  ],
] as const;

function GalleryCard({ app }: { app: (typeof gallery)[number] }) {
  const [name, description, access, initial] = app;
  const [connected, setConnected] = useState<boolean>(initial);
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const close = () => setAnchor(null);
  const action = connected ? "Disconnect" : "Connect";
  return (
    <Frame role="article" aria-label={name}>
      <FramePanel>
        <Item className="items-start justify-between p-0">
          <ItemMedia>
            <AppMark name={name} size="large" />
          </ItemMedia>
          <ItemActions>
            <Button
              aria-label={"View " + name + " details"}
              aria-haspopup="dialog"
              type="button"
              size="icon-sm"
              variant="ghost"
              className="text-muted-foreground"
              onClick={(event) => setAnchor(event.currentTarget)}
            >
              <ExternalLink />
            </Button>
          </ItemActions>
          <ItemContent className="mt-1 flex-none basis-full">
            <ItemTitle className="sr-only">{name}</ItemTitle>
            <ItemDescription className="line-clamp-none">{description}</ItemDescription>
          </ItemContent>
        </Item>
      </FramePanel>
      <FrameFooter className="flex-row items-center justify-between p-2">
        <Button
          type="button"
          size="sm"
          className="min-w-[5.625rem]"
          aria-label={action + " " + name}
          variant={connected ? "outline" : "default"}
          onClick={() => setConnected(!connected)}
        >
          {!connected && <Plug />}
          {action}
        </Button>
        <Switch
          aria-label={name + " connection"}
          checked={connected}
          onCheckedChange={setConnected}
        />
      </FrameFooter>
      {anchor && (
        <DashboardDialog
          title={name + " integration"}
          description={description}
          returnTo={anchor}
          onClose={close}
        >
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="font-medium">Example data</dt>
              <dd className="text-muted-foreground">{access}</dd>
            </div>
            <div>
              <dt className="font-medium">Demo status</dt>
              <dd>{connected ? "Connected" : "Disconnected"}</dd>
            </div>
          </dl>
          <p className="text-sm text-muted-foreground">
            Changes stay in this preview. Your account and workspace are unaffected.
          </p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              Close details
            </Button>
            <Button
              type="button"
              onClick={() => {
                setConnected(!connected);
                close();
              }}
            >
              {action}
            </Button>
          </DialogFooter>
        </DashboardDialog>
      )}
    </Frame>
  );
}

export default function IntegrationsGallery({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="reui-reference p-4 md:p-12">
      <div className="mx-auto max-w-4xl space-y-4">
        <header className="space-y-0.5">
          <h2 className="text-xl font-semibold">Integrations</h2>
          <p className="text-sm text-muted-foreground">
            Explore sample connections for team messaging, payments and automation.
          </p>
        </header>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {gallery.map((app) => (
            <GalleryCard key={app[0]} app={app} />
          ))}
        </div>
      </div>
    </section>
  );
}
