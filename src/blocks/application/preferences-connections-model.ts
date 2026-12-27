export const sections = [
  { title: "Communication", detail: "Channels and meetings for team notifications." },
  { title: "Collaboration", detail: "Video notes, code reviews and team guides." },
  { title: "Scheduling", detail: "Calendars, calls and billing reminders." },
] as const;

type ServiceGroup = (typeof sections)[number]["title"];
type Status = "Connected" | "Needs review" | "Disconnected" | "Available";
export type Connection = {
  name: string;
  group: ServiceGroup;
  description: string;
  status: Status;
  updates: boolean;
  syncs: number;
};

const catalog: [string, ServiceGroup, string, Status][] = [
  ["Slack", "Communication", "Route approvals and alerts to the team.", "Needs review"],
  ["Zoom", "Communication", "Sync recordings and action items.", "Connected"],
  ["Discord", "Communication", "Share community and support updates.", "Connected"],
  ["Loom", "Collaboration", "Add walkthroughs to project notes.", "Connected"],
  ["Cursor", "Collaboration", "Attach code context to open tasks.", "Needs review"],
  ["LearnThis", "Collaboration", "Share guides and learning plans.", "Connected"],
  ["Google Calendar", "Scheduling", "Add reminders for project milestones.", "Connected"],
  ["Google Meet", "Scheduling", "Add video links to team events.", "Connected"],
  ["Stripe", "Scheduling", "Track invoice and subscription dates.", "Needs review"],
  ["Gmail", "Communication", "Turn team email into updates.", "Available"],
  ["Notion", "Collaboration", "Keep project notes together.", "Available"],
  ["Resend", "Scheduling", "Schedule delivery summaries.", "Available"],
];

export const connections: Connection[] = catalog.map(([name, group, description, status]) => ({
  name,
  group,
  description,
  status,
  updates: true,
  syncs: 0,
}));

type Action = "connect" | "disconnect" | "sync" | "remove" | "save";

export function updateConnection(
  row: Connection,
  action: Action,
  updates = row.updates,
): Connection {
  switch (action) {
    case "connect":
      return { ...row, status: "Connected", updates };
    case "disconnect":
      return { ...row, status: "Disconnected" };
    case "sync":
      return row.status === "Connected" ? { ...row, syncs: row.syncs + 1 } : row;
    case "save":
      return { ...row, updates };
    case "remove":
      return { ...row, status: "Available", updates: true, syncs: 0 };
  }
}
