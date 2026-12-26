import {
  CalendarDays,
  Check,
  CheckCircle,
  ClipboardList,
  Code,
  Copy,
  Database,
  FileText,
  Flame,
  Globe,
  KeyRound,
  ListChecks,
  MessageSquare,
  Plus,
  ScanSearch,
  Sparkles,
  User,
  Video,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FramePanel,
  FrameHeader,
  FrameFooter,
  FrameTitle,
  FrameDescription,
} from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogFooter } from "@/components/ui/dialog";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { cn } from "@/lib/utils";
import supabase from "@/blocks/application/assets/card-brands/supabase.svg";
import { BrandIcon } from "./flow-gantt-brand";
import { HistoryAvatar, Participants } from "./history-shared";
import { DashboardDialog } from "./dash-shared";
import { coworkers } from "./dash-worklog-model";

function Summary({
  title,
  icon,
  name,
  note,
  children,
}: {
  title: string;
  icon: ReactNode;
  name: ReactNode;
  note: string;
  children: ReactNode;
}) {
  return (
    <FramePanel className="flex min-h-[132px] min-w-0 flex-col justify-between gap-4">
      <div className="flex items-center justify-between gap-2 text-muted-foreground">
        {title}
        {icon}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-1">
        <div className="min-w-0">
          <div className="font-medium wrap-anywhere">{name}</div>
          <p className="text-muted-foreground">{note}</p>
        </div>
        {children}
      </div>
    </FramePanel>
  );
}

export function AccountSummary({ onOwner }: { onOwner: () => void }) {
  const [workspace, setWorkspace] = useState<HTMLElement | null>(null);
  const owner = coworkers[0].name;
  return (
    <Frame className="grid min-w-0 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
      <Summary
        title="Account"
        icon={<Copy className="size-4" />}
        name="Northstar Commerce"
        note="Enterprise rollout"
      >
        <Flame className="size-5 fill-orange-500 text-orange-600" />
      </Summary>
      <Summary
        title="Workspace"
        icon={<Globe className="size-4" />}
        name={
          <button
            type="button"
            className="max-w-full text-start hover:underline"
            onClick={(event) => setWorkspace(event.currentTarget)}
          >
            portal.northstar.example
          </button>
        }
        note="Requests · 124k/day"
      >
        <Badge variant="focus-light" size="sm">
          Running
        </Badge>
      </Summary>
      <Summary
        title="Next Review"
        icon={<CalendarDays className="size-4" />}
        name="Apr 3, 2026"
        note="Client steering"
      >
        <Participants names={coworkers.slice(0, 4).map((item) => item.name)} visible={3} />
      </Summary>
      <Summary
        title="Owner"
        icon={<User className="size-4" />}
        name={
          <button type="button" className="hover:underline" onClick={onOwner}>
            {owner}
          </button>
        }
        note="Delivery lead"
      >
        <HistoryAvatar name={owner} className="size-6" />
      </Summary>
      {workspace && (
        <DashboardDialog
          title="Northstar Commerce"
          description="Enterprise rollout · portal.northstar.example"
          onClose={() => setWorkspace(null)}
          returnTo={workspace}
        >
          <dl className="space-y-2">
            {[
              ["Status", "Running"],
              ["Traffic", "124k requests/day"],
              ["Delivery lead", owner],
              ["Next review", "Apr 3, 2026"],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-2 text-sm">
                <dt className="text-muted-foreground">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <DialogFooter>
            <Button onClick={() => setWorkspace(null)}>Done</Button>
          </DialogFooter>
        </DashboardDialog>
      )}
    </Frame>
  );
}

const connectors = [
  { name: "Zoom", note: "Client calls", icon: Video, color: "text-blue-600" },
  { name: "Slack", note: "Launch room", icon: MessageSquare, color: "text-teal-600" },
  { name: "Supabase", note: "Usage store", icon: Database, color: "text-green-600" },
  { name: "Clerk", note: "SSO gate", icon: KeyRound, color: "text-violet-500" },
  { name: "Drive", note: "Rollout files", icon: FileText, color: "text-blue-600" },
];

const workflows = [
  { name: "Data Audit", note: "Clean rollout exports", icon: Code },
  { name: "Risk Sweep", note: "Flag delivery drift", icon: ScanSearch },
  { name: "Launch Recap", note: "Draft client summary", icon: Sparkles },
  { name: "Support Bot", note: "Route handoff notes", icon: MessageSquare },
  { name: "Review Notes", note: "Prepare steering agenda", icon: ListChecks },
];

const tasks = [
  {
    name: "Scope Check",
    note: "Confirm launch criteria",
    icon: ClipboardList,
    state: "Ready",
    variant: "success-light",
  },
  {
    name: "QA Handoff",
    note: "Send tester notes",
    icon: CheckCircle,
    state: "Due",
    variant: "warning-light",
  },
  {
    name: "Stakeholder Sync",
    note: "Align decision owners",
    icon: User,
    state: "Review",
    variant: "focus-light",
  },
  {
    name: "Client Recap",
    note: "Queue weekly update",
    icon: MessageSquare,
    state: "Queued",
    variant: "secondary",
  },
] as const;

function ResourcePanel({
  title,
  note,
  action,
  items,
}: {
  title: string;
  note: string;
  action: string;
  items: (expanded: boolean) => ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <Frame spacing="sm" className="min-w-0">
      <FrameHeader>
        <FrameTitle>{title}</FrameTitle>
        <FrameDescription>{note}</FrameDescription>
      </FrameHeader>
      <FramePanel className="px-3 py-1">{items(expanded)}</FramePanel>
      <FrameFooter>
        <Button
          className="w-full"
          variant="outline"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show less" : action}
        </Button>
      </FrameFooter>
    </Frame>
  );
}

function Resource({
  icon,
  title,
  note,
  children,
}: {
  icon: ReactNode;
  title: string;
  note: string;
  children: ReactNode;
}) {
  return (
    <Item className="flex-nowrap gap-3 rounded-none px-0 py-2.5 not-last:border-b-dashed not-last:border-b-border">
      <ItemMedia className="group-has-data-[slot=item-description]/item:self-center">
        {icon}
      </ItemMedia>
      <ItemContent className="min-w-0 gap-0.5">
        <ItemTitle>{title}</ItemTitle>
        <ItemDescription className="text-xs">{note}</ItemDescription>
      </ItemContent>
      <ItemActions>{children}</ItemActions>
    </Item>
  );
}

export function DeliveryTools({
  active,
  toggle,
}: {
  active: string[];
  toggle: (name: string) => void;
}) {
  return (
    <section
      aria-label="Delivery tools"
      className="grid grid-cols-1 items-start gap-3 lg:grid-cols-3"
    >
      <ResourcePanel
        title="Delivery Apps"
        note="Live project connectors"
        action="See All"
        items={(expanded) =>
          connectors
            .slice(0, expanded ? connectors.length : 4)
            .map(({ name, note, icon: Icon, color }) => {
              const enabled = active.includes(name);
              const action = enabled ? "Disconnect" : "Connect";
              const logo =
                name === "Slack" ? (
                  <BrandIcon app="Slack" className="size-6" />
                ) : name === "Supabase" ? (
                  <img alt="" src={supabase} className="size-6" />
                ) : (
                  <Icon className={cn("size-6", color)} />
                );
              return (
                <Resource key={name} title={name} note={note} icon={logo}>
                  <Button
                    variant="outline"
                    size="xs"
                    aria-label={action + " " + name}
                    aria-pressed={enabled}
                    onClick={() => {
                      toggle(name);
                      toast.success(
                        name +
                          (enabled ? " disconnected" : " connected") +
                          " in this preview only.",
                      );
                    }}
                  >
                    {action}
                  </Button>
                </Resource>
              );
            })
        }
      />
      <ResourcePanel
        title="Manual Workflows"
        note="Optional workflow add-ons"
        action="Browse More"
        items={(expanded) =>
          workflows.slice(0, expanded ? workflows.length : 4).map(({ name, note, icon: Icon }) => {
            const enabled = active.includes(name);
            return (
              <Resource
                key={name}
                title={name}
                note={note}
                icon={
                  <IconTile variant="elevated">
                    <Icon />
                  </IconTile>
                }
              >
                <Button
                  variant="outline"
                  size="icon-xs"
                  aria-label={(enabled ? "Remove " : "Add ") + name + " workflow"}
                  aria-pressed={enabled}
                  onClick={() => toggle(name)}
                >
                  {enabled ? <Check className="text-success" /> : <Plus />}
                </Button>
              </Resource>
            );
          })
        }
      />
      <ResourcePanel
        title="Delivery Checks"
        note="Launch readiness tasks"
        action="View Tasks"
        items={(expanded) =>
          tasks.map(({ name, note, icon: Icon, state, variant }) => {
            const done = active.includes(name);
            return (
              <Resource
                key={name}
                title={name}
                note={note}
                icon={
                  <IconTile variant="elevated">
                    <Icon />
                  </IconTile>
                }
              >
                {expanded ? (
                  <Checkbox
                    aria-label={"Complete " + name}
                    checked={done}
                    onCheckedChange={() => toggle(name)}
                  />
                ) : (
                  <Badge variant={done ? "success-light" : variant} size="sm">
                    {done ? "Done" : state}
                  </Badge>
                )}
              </Resource>
            );
          })
        }
      />
    </section>
  );
}
