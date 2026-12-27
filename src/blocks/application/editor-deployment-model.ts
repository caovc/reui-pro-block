import { routeIssue } from "./editor-customer-route.ts";

export const launchMenus = {
  starter: {
    title: "Starter",
    description: "Layout and workflows to start with.",
    options: [
      ["Incident Desk", "Triage incidents, track handoffs and share status reports."],
      ["Partner Portal", "Review access requests and organize shared resources."],
      ["Signal Board", "Watch service health and discuss changes with operators."],
    ],
  },
  source: {
    title: "Source",
    description: "Repository for this app.",
    options: [
      ["birch-pulse", "Private repository for incident response."],
      ["ridge-access", "Workspace and partner integrations."],
      ["field-log", "Monitoring dashboards and live events."],
    ],
  },
  runtime: {
    title: "Runtime",
    description: "How the app runs.",
    options: [
      ["Next.js App", "Server-rendered pages, actions and sign-in."],
      ["Edge Worker", "Run lightweight handlers close to visitors."],
      ["Hybrid Runtime", "Pair a web app with background jobs."],
    ],
  },
  region: {
    title: "Region",
    description: "Where to host the app.",
    options: [
      ["US East", "Serve users in eastern North America."],
      ["Frankfurt", "Keep processing in the European Union."],
      ["Singapore", "Serve teams in Asia and the Pacific."],
    ],
  },
} as const;

export type LaunchMenu = keyof typeof launchMenus;
export const initialDeployment = {
  brief: "Build an incident desk with priority queues, response targets and shift handoffs.",
  starter: "Incident Desk",
  source: "birch-pulse",
  name: "Birch Pulse",
  slug: "birch-pulse",
  runtime: "Next.js App",
  region: "US East",
};

export type Launch = typeof initialDeployment;

export function deploymentErrors(draft: Launch) {
  const errors: Partial<Record<keyof Launch, string>> = {};
  if (!draft.brief.trim()) errors.brief = "Describe the app you want to create.";
  if (!draft.name.trim()) errors.name = "Enter an app name.";
  const issue = routeIssue(draft.slug);
  if (issue) errors.slug = issue;
  return errors;
}

export function launchPreview(draft: Launch) {
  const starter = launchMenus.starter.options.find(([title]) => title === draft.starter);
  return {
    title: draft.starter,
    description: starter?.[1],
    details: (["source", "runtime", "region"] as const).map((key) => ({
      label: launchMenus[key].title,
      value: draft[key],
    })),
  };
}

export function launchReceipt(draft: Launch) {
  return (
    "Local app created for " +
    draft.name.trim() +
    " · /" +
    draft.slug +
    " · " +
    draft.runtime +
    " · " +
    draft.region +
    ". No deployment was sent."
  );
}
