import { useState } from "react";
import {
  AudioLines,
  BarChart3,
  Bot,
  Check,
  ChevronUp,
  CodeXml,
  Database,
  ExternalLink,
  KeyRound,
  MessagesSquare,
  MessageCircle,
  Plus,
  ScanSearch,
  ShoppingCart,
  Sparkles,
  Video,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { Frame, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { BlockProps } from "@/data/types";
import { ListSurface } from "./list-shared";

type Tool = { name: string; description: string; icon: LucideIcon; color?: string };
const integrations: Tool[] = [
  {
    name: "Zoom",
    description: "Schedule and host video meetings",
    icon: Video,
    color: "bg-blue-600",
  },
  {
    name: "Slack",
    description: "Alerts and slash commands",
    icon: MessagesSquare,
    color: "bg-violet-700",
  },
  {
    name: "Reddit",
    description: "Publish posts and track engagement",
    icon: MessageCircle,
    color: "bg-orange-600",
  },
  {
    name: "Supabase",
    description: "Manage database and authentication",
    icon: Database,
    color: "bg-emerald-600",
  },
  {
    name: "Clerk",
    description: "Enable user sign-in and SSO",
    icon: KeyRound,
    color: "bg-indigo-500",
  },
  {
    name: "Linear",
    description: "Turn feedback into tracked issues",
    icon: Workflow,
    color: "bg-slate-700",
  },
  {
    name: "Mixpanel",
    description: "Review product usage reports",
    icon: BarChart3,
    color: "bg-fuchsia-700",
  },
];
const tools: Tool[] = [
  { name: "Data Cleaning", description: "Clean and format incoming records", icon: CodeXml },
  { name: "Anomaly Detection", description: "Flag unusual activity in reports", icon: ScanSearch },
  {
    name: "Recommendation Engine",
    description: "Suggest related content and products",
    icon: Sparkles,
  },
  { name: "Chatbot Support", description: "Answer routine support questions", icon: Bot },
  { name: "Fraud Monitoring", description: "Review unusual transactions", icon: ShoppingCart },
  { name: "Voice Transcription", description: "Convert voice notes to text", icon: AudioLines },
  { name: "Report Builder", description: "Create weekly performance reports", icon: BarChart3 },
];

export default function DirectoryList({ block }: BlockProps) {
  const manual = block.id === "list-9";
  const [expanded, setExpanded] = useState(false);
  const [connected, setConnected] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const entries = manual ? tools : integrations;
  const title = manual ? "Manual Integrations" : "Integrations";

  return (
    <ListSurface title={block.name}>
      <Frame stacked>
        <FramePanel fit className={manual ? "px-3.5 py-3" : "px-3.5 py-4"}>
          <h2 className="text-base font-medium">{title}</h2>
        </FramePanel>
        <FramePanel className={manual ? "p-3.5" : "p-5 max-[360px]:px-3"}>
          <ItemGroup className="gap-0 divide-y divide-dashed">
            {(expanded ? entries : entries.slice(0, 5)).map(
              ({ name, description, icon: Icon, color }) => {
                const active = connected.includes(name);
                const label = manual
                  ? active
                    ? "Remove " + name + " integration"
                    : "Add " + name + " integration"
                  : active
                    ? "Disconnect " + name
                    : "Connect " + name;
                const action = (
                  <Button
                    aria-pressed={active}
                    variant={active ? "secondary" : "outline"}
                    size={manual ? "icon-sm" : "default"}
                    aria-label={label}
                    type="button"
                    onClick={() => {
                      setConnected((previous) =>
                        active ? previous.filter((item) => item !== name) : [...previous, name],
                      );
                      setMessage(
                        name +
                          (active
                            ? manual
                              ? " removed."
                              : " disconnected."
                            : manual
                              ? " added."
                              : " connected.") +
                          " Local preview only.",
                      );
                    }}
                  >
                    {manual ? active ? <Check /> : <Plus /> : active ? "Connected" : "Connect"}
                  </Button>
                );
                return (
                  <Item
                    role="listitem"
                    key={name}
                    className={
                      "flex-nowrap gap-2 rounded-none border-0 px-0 first:pt-0 last:pb-0 " +
                      (manual ? "py-2.5" : "py-3.5")
                    }
                  >
                    <ItemMedia>
                      <IconTile
                        variant={manual ? "elevated" : "solid"}
                        radius={manual ? "default" : "full"}
                        size={manual ? "default" : "sm"}
                        className={color}
                      >
                        <Icon />
                      </IconTile>
                    </ItemMedia>
                    <ItemContent className="min-w-0 gap-0.5">
                      <ItemTitle className="max-w-full wrap-anywhere">{name}</ItemTitle>
                      <ItemDescription className="line-clamp-none text-xs">
                        {description}
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions className="shrink-0">
                      {manual ? (
                        <Tooltip>
                          <TooltipTrigger asChild>{action}</TooltipTrigger>
                          <TooltipContent>{label}</TooltipContent>
                        </Tooltip>
                      ) : (
                        action
                      )}
                    </ItemActions>
                  </Item>
                );
              },
            )}
          </ItemGroup>
          <p role="status" className="mt-3 text-xs text-muted-foreground empty:hidden">
            {message}
          </p>
        </FramePanel>
        <FramePanel fit className={manual ? "p-2.5" : "p-3.5"}>
          <Button
            type="button"
            aria-expanded={expanded}
            variant="outline"
            className="w-full"
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? <ChevronUp /> : !manual && <ExternalLink />}
            {expanded ? "Show Less" : manual ? "Browse More" : "See All Integrations"}
          </Button>
        </FramePanel>
      </Frame>
    </ListSurface>
  );
}
