import { useState } from "react";
import { MessageSquare, Video, Monitor, Sparkles, Network, CalendarDays } from "lucide-react";
import { type BadgeProps, Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useFields } from "./account-admin-state";
import { mutedClass, ActionMenu, Section, Row, Choice, SwitchRow } from "./account-admin-fields";

const tools = [
  {
    name: "Slack",
    description: "Share approvals and review mentions.",
    detail: "Connected to #ops-reviews",
    status: "Connected",
    icon: MessageSquare,
  },
  {
    name: "Google Meet",
    description: "Use shared huddle links for reviews.",
    detail: "Assigned to client calls",
    status: "Default",
    icon: Video,
  },
  {
    name: "Zoom",
    description: "Keep a backup host for escalations.",
    detail: "Ready for leadership reviews",
    status: "Available",
    icon: Video,
  },
  {
    name: "Loom",
    description: "Record async handoff updates.",
    detail: "Used by support and product",
    status: "Connected",
    icon: Monitor,
  },
  {
    name: "OpenAI",
    description: "Draft summaries and routing notes.",
    detail: "Used in triage automation",
    status: "Connected",
    icon: Sparkles,
  },
  {
    name: "n8n",
    description: "Run webhook and approval flows.",
    detail: "Syncs review automations",
    status: "Live",
    icon: Network,
  },
  {
    name: "Google Calendar",
    description: "Reserve review time across teams.",
    detail: "Linked to shared workspace calendars",
    status: "Needs setup",
    icon: CalendarDays,
  },
];
type ConnectedTool = (typeof tools)[number];
function initialConnection(tool: ConnectedTool) {
  return ["Connected", "Default", "Live"].includes(tool.status);
}
const serviceBadge: Record<string, BadgeProps["variant"]> = {
  Connected: "success-light",
  Default: "info-light",
  Live: "info-light",
  Available: "outline",
  Disconnected: "secondary",
  "Needs setup": "warning-light",
};
export function Integrations() {
  const { page, update, setText } = useFields();
  const [directory, setDirectory] = useState(false);
  const [managing, setManaging] = useState<ConnectedTool | null>(null);
  const [note, setNote] = useState("");
  const connected = (tool: ConnectedTool) => page.checks[tool.name] ?? initialConnection(tool);
  const meetings = tools
    .filter((tool) => ["Google Meet", "Zoom"].includes(tool.name) && connected(tool))
    .map((tool) => tool.name);
  const preferred = page.text["Default Meeting Tool"] ?? "Google Meet";
  const meeting = meetings.includes(preferred) ? preferred : (meetings[0] ?? "None connected");
  function connect(tool: ConnectedTool, value: boolean) {
    update((state) => {
      const checks = { ...state.checks, [tool.name]: value };
      const fallback = meetings.find((name) => name !== tool.name) ?? "";
      const text =
        !value && meeting === tool.name
          ? { ...state.text, "Default Meeting Tool": fallback }
          : state.text;
      return { ...state, checks, text };
    });
  }
  function manage(tool: ConnectedTool) {
    setDirectory(false);
    setManaging(tool);
    setNote(page.text[tool.name] ?? tool.detail);
  }
  function toolRow(tool: ConnectedTool) {
    const active = connected(tool);
    const status = active
      ? tool.name === meeting
        ? "Default"
        : tool.status === "Live"
          ? "Live"
          : "Connected"
      : page.checks[tool.name] === undefined
        ? tool.status
        : "Disconnected";
    const Icon = tool.icon;
    return (
      <div
        role="group"
        aria-label={tool.name}
        key={tool.name}
        className="flex flex-col items-start gap-3 p-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-start gap-3">
          <IconTile>
            <Icon />
          </IconTile>
          <div className="min-w-0 space-y-1">
            <p className="font-medium">{tool.name}</p>
            <p className={mutedClass}>{tool.description}</p>
            <p className={"break-words " + mutedClass}>{page.text[tool.name] ?? tool.detail}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={serviceBadge[status]}>{status}</Badge>
          <Button
            type="button"
            size="sm"
            variant={active ? "outline" : "default"}
            onClick={() => (active ? manage(tool) : connect(tool, true))}
          >
            {active ? "Manage" : "Connect"}
          </Button>
          <ActionMenu label={tool.name}>
            {active && (
              <DropdownMenuItem onSelect={() => manage(tool)}>Manage connection</DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={() => connect(tool, !active)}>
              {active ? "Disconnect" : "Connect"}
            </DropdownMenuItem>
          </ActionMenu>
        </div>
      </div>
    );
  }
  return (
    <>
      <Section
        title="Connected Tools"
        description="Keep meetings, messaging, and async handoffs in sync."
        action={
          <Button type="button" size="sm" variant="outline" onClick={() => setDirectory(true)}>
            Browse directory
          </Button>
        }
      >
        {tools.slice(0, 4).map(toolRow)}
      </Section>
      <Section
        title="Automation Tools"
        description="Link AI and workflow services to daily operating flows."
      >
        {tools.slice(4).map(toolRow)}
      </Section>
      <Section
        title="Sync Defaults"
        description="Choose where shared meetings and routine updates land."
      >
        <Row title="Default Meeting Tool" description="Use one provider for review links.">
          <Choice
            title="Default Meeting Tool"
            options={meetings.length ? meetings : ["None connected"]}
            value={meeting}
            change={(value) => setText("Default Meeting Tool", value)}
          />
        </Row>
        <SwitchRow
          title="Calendar Sync"
          description="Keep review events in shared calendars."
          initial
        />
        <SwitchRow
          title="Daily Recap Post"
          description="Send end-of-day updates into the ops channel."
        />
      </Section>
      <Dialog open={directory} onOpenChange={setDirectory}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Integration directory</DialogTitle>
            <DialogDescription>Choose a workspace tool to connect or manage.</DialogDescription>
          </DialogHeader>
          <div className="max-h-[55vh] divide-y overflow-auto">
            {tools.map((tool) => (
              <div key={tool.name} className="flex items-center justify-between gap-3 py-2">
                <span>{tool.name}</span>
                <Button
                  type="button"
                  aria-label={(connected(tool) ? "Manage " : "Connect ") + tool.name}
                  size="sm"
                  variant="outline"
                  onClick={() => (connected(tool) ? manage(tool) : connect(tool, true))}
                >
                  {connected(tool) ? "Manage" : "Connect"}
                </Button>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button type="button" onClick={() => setDirectory(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!managing}
        onOpenChange={(open) => {
          if (!open) setManaging(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage {managing?.name}</DialogTitle>
            <DialogDescription>
              Set the connection note displayed in the workspace.
            </DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="admin-integration-note">Connection note</FieldLabel>
            <Input
              id="admin-integration-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setManaging(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (managing) setText(managing.name, note.trim());
                setManaging(null);
              }}
            >
              Apply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
