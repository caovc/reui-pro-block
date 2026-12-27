export type WorkspaceApp = {
  name: string;
  description: string;
  installed: boolean;
  preview: boolean;
  destination: string;
  activity: boolean;
};

export const destinations = ["Workspace feed", "Team inbox", "Project log"];

const profiles: [string, string, boolean, boolean][] = [
  ["Supabase", "Follow record changes, team assignments and database activity.", true, false],
  ["Slack", "Share approvals, release notes and incident updates with the team.", true, false],
  ["Stripe", "Bring subscription and invoice events into account reviews.", true, false],
  [
    "Google Calendar",
    "Create meeting reminders for releases and customer milestones.",
    false,
    false,
  ],
  ["Resend", "Track delivery updates when assignments or milestones change.", false, false],
  ["Cursor", "Keep implementation notes alongside your current tasks.", true, true],
  ["Claude", "Prepare project summaries and first drafts from selected notes.", false, true],
];

export const workspaceApps: WorkspaceApp[] = profiles.map(
  ([name, description, installed, preview]) => ({
    name,
    description,
    installed,
    preview,
    destination: destinations[0],
    activity: true,
  }),
);

export function connectorNameError(name: string, apps: WorkspaceApp[]) {
  const clean = name.trim();
  if (!clean) return "Enter a connector name.";
  if (clean.length > 40) return "Keep the name within 40 characters.";
  if (apps.some((app) => app.name.toLowerCase() === clean.toLowerCase()))
    return "This connector name is already in use.";
  return "";
}

export function appState({ installed, preview }: WorkspaceApp) {
  return {
    status: preview ? "Preview" : installed ? "Connected" : "Available",
    action: installed ? "Configure" : "Install",
  } as const;
}
