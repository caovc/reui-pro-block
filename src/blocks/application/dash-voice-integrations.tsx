import { useState } from "react";
import { ExternalLink, MessagesSquare, Network, Sparkles, Video, PhoneCall } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item";
import { DashboardDialog } from "./dash-shared";

// ReUI c-frame-1, c-icon-tile-1 and c-item-1 with local Lucide symbols.
// The state of this demo is independent of any installed connectors.
const apps = [
  {
    name: "OpenAI",
    detail: "Transcripts and response traces",
    icon: Sparkles,
    tone: "text-foreground",
  },
  {
    name: "Slack",
    detail: "Escalation alerts and handoffs",
    icon: MessagesSquare,
    tone: "text-violet-600 dark:text-violet-300",
  },
  {
    name: "Voice Gateway",
    detail: "SIP routing and failover",
    icon: Network,
    tone: "text-foreground",
  },
  {
    name: "Google Meet",
    detail: "Meetings and call context",
    icon: Video,
    tone: "text-emerald-600 dark:text-emerald-300",
  },
  {
    name: "Zoom",
    detail: "Voice sessions and recordings",
    icon: PhoneCall,
    tone: "text-blue-600 dark:text-blue-300",
  },
];
type Status = "Live" | "Syncing" | "Expired" | "Disconnected";
const initial: Status[] = ["Live", "Live", "Live", "Syncing", "Expired"];

function ConnectionControl({
  name,
  status,
  change,
}: {
  name: string;
  status: Status;
  change: (next: Status) => void;
}) {
  const connect = status === "Disconnected" || status === "Expired";
  return (
    <ItemActions className="shrink-0 gap-2 max-[350px]:gap-1">
      <Badge
        variant={
          status === "Live"
            ? "success-light"
            : status === "Syncing"
              ? "focus-light"
              : status === "Expired"
                ? "warning-light"
                : "secondary"
        }
      >
        {status}
      </Badge>
      {connect ? (
        <Button
          aria-label={"Reconnect " + name}
          variant="outline"
          size="sm"
          onClick={() => change("Live")}
        >
          Reconnect
        </Button>
      ) : (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button aria-label={"Disconnect " + name} variant="outline" size="sm">
              Disconnect
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="reui-reference">
            <AlertDialogHeader>
              <AlertDialogTitle>Disconnect {name}?</AlertDialogTitle>
              <AlertDialogDescription>
                This only changes the connection status in this local demo. You can reconnect at any
                time.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={() => change("Disconnected")}>
                Disconnect
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </ItemActions>
  );
}

export function VoiceIntegrations() {
  const [connections, setConnections] = useState(initial);
  const [manager, setManager] = useState<HTMLElement | null>(null);
  function change(index: number, next: Status) {
    setConnections((list) => list.map((status, i) => (i === index ? next : status)));
    toast.success(
      apps[index].name + (next === "Live" ? " reconnected locally" : " disconnected locally"),
    );
  }
  function list(manage: boolean) {
    return (
      <ItemGroup className="min-w-0 gap-0 px-3">
        {apps.map(({ name, detail, icon: Icon, tone }, index) => (
          <Item
            key={name}
            role="group"
            aria-label={name}
            className={
              "min-h-16 min-w-0 gap-2 rounded-none border-x-0 border-t-0 border-b border-dashed border-border px-0 py-2 last:border-b-0 " +
              (manage ? "flex-wrap" : "flex-nowrap max-[350px]:flex-wrap")
            }
          >
            <IconTile
              aria-hidden
              size="sm"
              variant={name === "Voice Gateway" ? "outline" : "soft"}
              className={tone}
            >
              <Icon />
            </IconTile>
            <ItemContent
              className={manage ? "min-w-[7rem] gap-0" : "min-w-0 gap-0 max-[350px]:min-w-[7rem]"}
            >
              <ItemTitle className="block w-full truncate">{name}</ItemTitle>
              <ItemDescription className={manage ? "text-xs" : "block truncate text-xs"}>
                {detail}
              </ItemDescription>
            </ItemContent>
            <ConnectionControl
              name={name}
              status={connections[index]}
              change={(next) => change(index, next)}
            />
          </Item>
        ))}
      </ItemGroup>
    );
  }
  return (
    <Frame className="min-w-0">
      <FrameHeader className="flex-row items-center justify-between gap-2 px-4 py-2">
        <div className="min-w-0">
          <FrameTitle>Integrations</FrameTitle>
          <FrameDescription className="truncate">Connections for voice ops</FrameDescription>
        </div>
        <Button size="sm" variant="outline" onClick={(event) => setManager(event.currentTarget)}>
          Manage
          <ExternalLink className="text-muted-foreground" />
        </Button>
      </FrameHeader>
      <FramePanel className="min-w-0 p-0">{list(false)}</FramePanel>
      {manager && (
        <DashboardDialog
          title="Manage integrations"
          description="Preview connection changes in this tab. No external service is contacted."
          onClose={() => setManager(null)}
          returnTo={manager}
        >
          {list(true)}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => setConnections(initial)}>
              Reset demo
            </Button>
            <Button onClick={() => setManager(null)}>Done</Button>
          </div>
        </DashboardDialog>
      )}
    </Frame>
  );
}
