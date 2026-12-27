export type ApiIntegration = {
  id: number;
  name: string;
  service: string;
  detail: string;
  calls: number;
  enabled: boolean;
  owner: string;
  revision: number;
};

export const positions = ["Operations", "Engineering", "Finance", "Support"];
const catalog: [string, string, string, number, boolean][] = [
  ["AI Meeting Notes", "Gemini", "Meeting summaries and follow-up tasks", 4200, false],
  ["Async Feedback", "Loom", "Team recordings and review threads", 2800, false],
  ["Community Reports", "Discord", "Flagged posts for moderation", 6700, false],
  ["Content Drafts", "Gemini", "Short descriptions and article outlines", 8100, false],
  ["Database Mirror", "Neon", "Read replica updates", 22300, true],
  ["Docs Publisher", "Mintlify", "Documentation and release events", 4300, false],
  ["Edge Updates", "Convex", "Client data refreshes", 15200, false],
  ["Incident Room", "Discord", "Incident channels and handovers", 3300, true],
  ["Invoice Dispatch", "Stripe", "Invoice delivery and reminders", 7500, true],
  ["Meeting Events", "Zoom", "Recording availability and scheduling", 11500, true],
  ["Newsletter Queue", "Resend", "Scheduled delivery reports", 820, true],
  ["Notes Import", "Notion", "Workspace notes and comments", 4900, true],
  ["Order Alerts", "Slack", "Orders awaiting approval", 5700, false],
  ["Overdue Billing", "Stripe", "Payment extensions and reminders", 3100, false],
  ["Page Activity", "Mixpanel", "Weekly product activity", 14800, true],
  ["Payment Status", "Stripe", "Subscription renewal updates", 8600, true],
  ["Pipeline Logs", "n8n", "Workflow completion history", 5200, false],
  ["Playlist Feed", "Spotify", "Team listening sessions", 1740, true],
  ["Project Dates", "Google Calendar", "Milestones and review windows", 2100, true],
  ["Query Results", "Supabase", "Daily reporting views", 12800, false],
  ["Release Stream", "Cloudflare", "Deployment progress and cache events", 26700, true],
  ["Review Links", "Figma", "Design previews and review notes", 960, false],
  ["Routing Cache", "Redis", "Recent workspace routes", 18700, true],
  ["Schema History", "PlanetScale", "Review branches and schema changes", 2320, false],
  ["Status Channels", "Slack", "Team announcements", 2960, true],
  ["Support Queue", "Gmail", "New messages and follow-up requests", 8790, true],
  ["Task Reminders", "Google Calendar", "Upcoming work and deadlines", 1060, false],
  ["Team Calls", "Google Meet", "Meeting invitations", 590, true],
  ["Training Feed", "LearnThis", "Course completion reports", 1680, true],
  ["Usage Reports", "Mixpanel", "Account activity reports", 760, false],
  ["Workspace Imports", "Supabase", "Bulk import history", 2200, true],
];

export const apiRows: ApiIntegration[] = catalog.map(
  ([name, service, detail, calls, enabled], index) => ({
    id: index + 1,
    name,
    service,
    detail,
    calls,
    enabled,
    owner: positions[index % positions.length],
    revision: 1,
  }),
);

// Pausing is an overlay. Resuming must preserve disabled rows on every page.
export function visibleIntegrations(rows: ApiIntegration[], paused: boolean) {
  return paused ? rows.map((row) => ({ ...row, enabled: false })) : rows;
}

export function assignPosition(rows: ApiIntegration[], ids: number[], owner: string) {
  return rows.map((row) => (ids.includes(row.id) ? { ...row, owner } : row));
}

export function integrationError(rows: ApiIntegration[], id: number, name: string) {
  if (!name.trim()) return "Enter an integration name.";
  if (rows.some((row) => row.id !== id && row.name.toLowerCase() === name.trim().toLowerCase()))
    return "Choose a unique integration name.";
  return "";
}
