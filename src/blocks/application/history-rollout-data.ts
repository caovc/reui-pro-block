import type { HistoryFile } from "./history-files";
import type { Notification } from "./navbar-variants/toolbars/data";

export const tones = {
  green: ["bg-success", "success-light", "success"],
  blue: ["bg-info", "info-light", "info"],
  violet: ["bg-focus", "focus-light", "focus"],
  amber: ["bg-warning", "warning-light", "warning"],
  neutral: ["bg-invert", "invert-light", "invert"],
} as const;

type Rollout = Notification & {
  summary: string;
  color: keyof typeof tones;
  tag: string;
  metric: [string, string];
  file?: HistoryFile;
  rating?: number;
};

export const rolloutItems: Rollout[] = [
  {
    id: "handoff",
    time: "2026-05-06",
    action: "Completed",
    target: "Renewal Workspace Handoff",
    summary: "The account team now has the success plan, renewal terms and expansion notes.",
    color: "green",
    tag: "Done",
    metric: ["Health", "Healthy"],
    user: "Mara Reed",
    unread: true,
    rating: 4.8,
    file: {
      name: "Handoff.pdf",
      content:
        "Bricklane | Renewal workspace\nMay 6, 2026\n\nOwner: Mara Reed\nStatus: Healthy\nNext review: June 8\nAction: Check seat usage with the account lead.",
    },
  },
  {
    id: "identity",
    time: "2026-05-02",
    action: "Verified",
    target: "SSO And SCIM Sync",
    summary: "The directory test confirmed that every administrator has the right permissions.",
    color: "blue",
    tag: "Auth",
    metric: ["Risk", "Low"],
    user: "Nia Patel",
    unread: true,
    file: {
      name: "SSO-map.csv",
      content:
        "Directory group,Workspace role,Sync\nOperations,Admin,Passed\nDesign,Contributor,Passed\nAudit,Viewer,Passed",
    },
  },
  {
    id: "billing",
    time: "2026-04-28",
    action: "Approved",
    target: "Usage-Based Billing Limits",
    summary: "Finance signed off on the new seat allowance and the monthly usage cap.",
    color: "violet",
    tag: "Limit",
    metric: ["Cap", "125%"],
    user: "Leo Park",
    unread: true,
  },
  {
    id: "import",
    time: "2026-04-22",
    action: "Imported",
    target: "Production Customer Records",
    summary: "Contact details, renewal dates and monthly reports passed the import checks.",
    color: "amber",
    tag: "Data",
    metric: ["Rows", "18.4k"],
    user: "Tess Avery",
    unread: true,
    file: {
      name: "Import-log.txt",
      content:
        "Bricklane import summary\nSource: Account team sample\nRows: 18,400\nAccepted: 18,400\nSkipped: 0",
    },
  },
  {
    id: "brief",
    time: "2026-04-18",
    action: "Drafted",
    target: "Executive Success Brief",
    summary: "The renewal brief covers adoption, account growth and customer priorities.",
    color: "green",
    tag: "Brief",
    metric: ["Stage", "Ready"],
    user: "Mina Turner",
    unread: true,
    rating: 4.6,
    file: {
      name: "Exec-brief.docx",
      content:
        "Executive renewal brief\nThree teams completed onboarding.\nPriority: Train additional workspace owners.",
    },
  },
  {
    id: "support",
    time: "2026-04-14",
    action: "Escalated",
    target: "Support Exception Review",
    summary: "Implementation took ownership of two support cases ahead of the renewal.",
    color: "amber",
    tag: "Support",
    metric: ["SLA", "2 Open"],
    user: "Rory Silva",
    unread: true,
    file: {
      name: "Ticket-audit.csv",
      content: "Reference,Status,Priority\nBL-463,Open,Normal\nBL-480,Open,High",
    },
  },
  {
    id: "risk",
    time: "2026-04-09",
    action: "Reviewed",
    target: "Security Questionnaire",
    summary: "Security confirmed the retention period and regional storage settings.",
    color: "blue",
    tag: "Risk",
    metric: ["Control", "Passed"],
    user: "Mina Turner",
    unread: true,
    rating: 4.7,
  },
  {
    id: "legal",
    time: "2026-04-03",
    action: "Sent",
    target: "Procurement Packet",
    summary: "Procurement received the order details and updated billing instructions.",
    color: "violet",
    tag: "Packet",
    metric: ["Owner", "Legal"],
    user: "Emil Soto",
    unread: true,
    file: {
      name: "Procurement.zip",
      content: "Renewal notes\nBilling: Quarterly\nOwner: Legal\nOrder review: Complete",
    },
  },
  {
    id: "growth",
    time: "2026-03-29",
    action: "Confirmed",
    target: "Expansion Seat Forecast",
    summary: "Department leads confirmed their new seat requirements for next quarter.",
    color: "green",
    tag: "Seats",
    metric: ["Delta", "+38"],
    user: "Rory Silva",
    unread: true,
  },
  {
    id: "archive",
    time: "2026-03-21",
    action: "Archived",
    target: "Legacy Contract Notes",
    summary: "The previous agreement moved to the archive after the finance review.",
    color: "neutral",
    tag: "Archive",
    metric: ["Cycle", "Closed"],
    user: "Tess Avery",
    unread: true,
    file: {
      name: "Legacy-notes.pdf",
      content:
        "Bricklane | Contract archive\nReview cycle: 2025\nStatus: Closed\nReconciled on March 21, 2026",
    },
  },
];
