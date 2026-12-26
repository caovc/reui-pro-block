import type { HistoryFile } from "./history-files";
import type { ThreadState } from "./sheet-activity-model";

export type TeamEvent = {
  id: string;
  user: string;
  person?: boolean;
  action: string;
  title: string;
  summary: string;
  time: string;
  tag: [string, string];
  tone:
    | "focus-light"
    | "invert-light"
    | "destructive-light"
    | "outline"
    | "success-light"
    | "warning-light";
  files?: HistoryFile[];
  meeting?: { date: string; time: string; names: string[]; visible: number };
  message?: [string, string];
  progress?: { value: number; label: string; milestone: string; success?: boolean };
  rating?: number;
};

export const teamEvents: TeamEvent[] = [
  {
    id: "launch",
    user: "Dana Kim",
    person: true,
    action: "shared",
    title: "Launch Timeline",
    summary: "The launch plan includes key dates and a checklist for each team.",
    time: "2 min ago",
    tag: ["Files", "2"],
    tone: "focus-light",
    rating: 4,
    files: [
      {
        name: "timeline.pdf",
        content:
          "Bricklane | Launch timeline\nJune 10 - Partner review\nJune 12 - Check rollout plan\nJune 18 - General availability",
      },
      {
        name: "scope-notes.csv",
        content: "Team,Deliverable,Status\nProduct,Launch plan,Ready\nDesign,Launch assets,Review",
      },
    ],
  },
  {
    id: "roadmap",
    user: "Product Operations",
    action: "scheduled",
    title: "Roadmap Review",
    summary: "Product, design and engineering leads will review the next release together.",
    time: "23 min ago",
    tag: ["Room", "Huddle"],
    tone: "focus-light",
    meeting: {
      date: "Today",
      time: "10:00 - 11:00 AM",
      names: ["Nia Patel", "Caleb Jones", "Mina Turner", "Ava Ford", "Jon Neal"],
      visible: 3,
    },
  },
  {
    id: "campaign",
    user: "Nia Patel",
    person: true,
    action: "mentioned you in",
    title: "Partner Campaign",
    summary: "@Alex, could you update the partner guidelines?",
    time: "1 hour ago",
    tag: ["Thread", "Open"],
    tone: "invert-light",
    message: ["Partner guideline update", "Open"],
  },
  {
    id: "specs",
    user: "Task Management",
    action: "assigned you",
    title: "Update Project Specs",
    summary: "Refresh the acceptance criteria and delivery notes for the product launch.",
    time: "1 day ago",
    tag: ["Due", "Tomorrow"],
    tone: "destructive-light",
  },
  {
    id: "backend",
    user: "Engineering Team",
    action: "started sprint",
    title: "Backend Optimization",
    summary: "Reduce API response times by tuning queues and removing unused indexes.",
    time: "2 days ago",
    tag: ["Focus", "API"],
    tone: "outline",
    progress: { value: 68, label: "3 Tasks In Progress", milestone: "Sprint 18" },
  },
  {
    id: "freeze",
    user: "Release Management",
    action: "approved",
    title: "Feature Freeze",
    summary: "Support and delivery leads signed off on the final list of changes.",
    time: "2 days ago",
    tag: ["Gate", "Passed"],
    tone: "success-light",
    progress: { value: 94, label: "QA Signed", milestone: "Release 24.8" },
  },
  {
    id: "billing",
    user: "Jules Lin",
    person: true,
    action: "opened",
    title: "Billing Export Review",
    summary: "Three invoices need a second review from the finance team.",
    time: "3 days ago",
    tag: ["Owner", "Finance"],
    tone: "focus-light",
    files: [
      {
        name: "export-audit.csv",
        content: "Invoice,Status\nINV-1902,Review\nINV-1906,Review\nINV-1931,Review",
      },
    ],
  },
  {
    id: "beta",
    user: "Customer Ops",
    action: "scheduled",
    title: "Beta Feedback Review",
    summary:
      "Group feedback by permissions, reports and notifications before planning the next beta.",
    time: "3 days ago",
    tag: ["Notes", "18"],
    tone: "invert-light",
    meeting: {
      date: "Friday",
      time: "2:30 - 3:00 PM",
      visible: 2,
      names: ["Ava Ford", "Jon Neal", "Jules Lin", "Nia Patel", "Mina Turner", "Caleb Jones"],
    },
  },
  {
    id: "adoption",
    user: "Mina Turner",
    person: true,
    action: "mentioned you in",
    title: "Churn Risk Review",
    summary: "Could you share this week's adoption notes before the renewal meeting?",
    time: "4 days ago",
    tag: ["Risk", "Medium"],
    tone: "warning-light",
    message: ["Adoption note", "Reply"],
  },
  {
    id: "cache",
    user: "Platform Team",
    action: "shipped",
    title: "Edge Cache Rollout",
    summary: "The dashboard now refreshes at all locations when a user saves a change.",
    time: "5 days ago",
    tag: ["Region", "Global"],
    tone: "success-light",
    progress: { value: 100, label: "Deploy Complete", milestone: "2 Follow-Ups", success: true },
  },
  {
    id: "polish",
    user: "Design QA",
    action: "completed",
    title: "Dashboard Polish Pass",
    summary: "Reviewed empty states, table spacing and small-screen wrapping.",
    time: "6 days ago",
    tag: ["Issues", "0"],
    tone: "success-light",
    rating: 5,
  },
  {
    id: "retro",
    user: "Sofia Mayo",
    person: true,
    action: "requested",
    title: "Launch Retro Notes",
    summary: "Which launch blockers should we discuss at the retrospective?",
    time: "1 week ago",
    tag: ["Due", "Monday"],
    tone: "destructive-light",
    message: ["Capture retro blockers", "Note"],
  },
];

export type TeamState = {
  archived: string[];
  threads: Record<string, ThreadState>;
};
export const initialTeam: TeamState = { archived: [], threads: {} };

export function teamItems(state: TeamState, expanded: boolean) {
  const events = expanded ? teamEvents : teamEvents.slice(0, 5);
  return events.filter((item) => !state.archived.includes(item.id));
}

export function activityLink(url: string, id: string) {
  const link = new URL(url);
  link.searchParams.set("activity", id);
  return link.href;
}
