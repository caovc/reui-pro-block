import type { HistoryFile } from "./history-files";

export type FinanceAction = "Review" | "Clear" | "Upload" | "Assign" | "View Hold";
export type FinanceEvent = {
  id: string;
  actor: string;
  action: string;
  summary: string;
  details: string;
  time: string;
  topic: string;
  color: string;
  status?: string;
  participants?: string[];
  file?: HistoryFile;
  commands?: FinanceAction[];
};

export const financeEvents: FinanceEvent[] = [
  {
    id: "ACH-4182",
    actor: "Nia Flores",
    action: "approved payout batch",
    summary: "$142,800 distributed across 38 merchants",
    time: "5 minutes ago",
    details: "All 38 accounts passed reconciliation. The batch is ready for same-day settlement.",
    topic: "Payout",
    color: "bg-success",
    status: "Same Day",
  },
  {
    id: "TX-9041",
    actor: "Theo Rivera",
    action: "flagged review on transfer",
    summary: "A new recipient exceeded the daily transfer limit",
    time: "18 minutes ago",
    details:
      "Four transfers reached $6,400 in one day. Confirm the recipient and review the daily limit before releasing the flag.",
    topic: "Risk",
    color: "bg-warning",
    status: "High",
    commands: ["Review", "Clear"],
  },
  {
    id: "LDG-7749",
    actor: "Ivy Cruz",
    action: "reconciled ledger entry",
    summary: "The subscription invoice matches the bank deposit",
    time: "42 minutes ago",
    details: "The deposit and the invoice both total $3,200. No adjustment is outstanding.",
    topic: "Ledger",
    color: "bg-info",
    file: {
      name: "settlement-match.csv",
      content: "ledger,invoice,deposit,variance\nLDG-7749,3200,3200,0",
    },
  },
  {
    id: "Northstar Workspace",
    actor: "Martin Blake",
    action: "raised limit for",
    summary: "Monthly card limit increased to $850K",
    time: "1 hour ago",
    details: "The workspace now has a monthly card limit of $850,000.",
    topic: "Limit Raised",
    color: "bg-focus",
    participants: ["Nia Flores", "Tess Avery", "Ivy Cruz", "Rory Silva"],
  },
  {
    id: "INV-2098",
    actor: "Ada Okafor",
    action: "sent invoice reminder",
    summary: "The renewal balance is due tomorrow",
    time: "2 hours ago",
    details: "A balance of $2,750 remains on the seven-day renewal invoice.",
    topic: "Invoice",
    color: "bg-orange-500",
    status: "Due Tomorrow",
    file: {
      name: "invoice-2098.pdf",
      content:
        "Bricklane | INV-2098\nRenewal balance: $2,750\nPayment terms: Net 7\nStatus: Due tomorrow",
    },
  },
  {
    id: "KYC-1872",
    actor: "Priya Singh",
    action: "verified documents for",
    summary: "Manual review confirmed business ownership",
    time: "3 hours ago",
    details: "Two reviewers checked the business record and closed the onboarding request.",
    topic: "KYC",
    color: "bg-success",
    status: "Cleared",
    participants: ["Theo Rivera", "Nia Flores"],
  },
  {
    id: "CASE-427",
    actor: "Emil Soto",
    action: "opened dispute packet",
    summary: "Add evidence before the processor deadline",
    time: "4 hours ago",
    details:
      "Assign an owner and attach a sample receipt or signed delivery note to the local case.",
    topic: "Dispute",
    color: "bg-warning",
    status: "Needs Evidence",
    commands: ["Upload", "Assign"],
  },
  {
    id: "RSV-3301",
    actor: "Leila Ford",
    action: "matched reserve release",
    summary: "The review period ended and $28,400 was released",
    time: "6 hours ago",
    details: "The reserve matched the statement after the review period expired.",
    topic: "Reserve",
    color: "bg-success",
    status: "Released",
    file: {
      name: "reserve-release.pdf",
      content: "Bricklane | RSV-3301\nAmount: $28,400\nReview: Completed\nStatus: Released",
    },
  },
  {
    id: "TIN-6150",
    actor: "Caleb Jones",
    action: "updated tax profile for",
    summary: "Annual reporting now includes the updated profile",
    time: "Yesterday",
    details: "Three team members verified the reporting profile change.",
    topic: "Tax",
    color: "bg-info",
    participants: ["Ivy Cruz", "Theo Rivera", "Leila Ford"],
  },
  {
    id: "MCH-8824",
    actor: "Mina Turner",
    action: "scheduled a settlement hold for",
    summary: "The processor will review the hold on Monday",
    time: "Yesterday",
    details: "The settlement stays on hold pending a processor check on Monday at 09:00 UTC.",
    topic: "Settlement",
    color: "bg-warning",
    status: "Timed",
    commands: ["View Hold"],
  },
  {
    id: "AUD-5108",
    actor: "Jon Neal",
    action: "exported compliance packet",
    summary: "Quarterly transaction samples are ready for audit",
    time: "2 days ago",
    details: "The sample contains the matching references for the latest payout and ledger entry.",
    topic: "Audit",
    color: "bg-info",
    status: "Ready",
    file: {
      name: "audit-sample.zip",
      content: "Quarterly audit sample\nPayout: ACH-4182\nLedger: LDG-7749\nVariance: 0",
    },
  },
  {
    id: "RISK-2906",
    actor: "Sofia Mayo",
    action: "closed risk exception",
    summary: "Routine merchant checks have resumed",
    time: "3 days ago",
    details: "No further exceptions were found in the follow-up review.",
    topic: "Risk",
    color: "bg-success",
    status: "Closed",
  },
];

export type FinanceState = {
  reviewed?: boolean;
  cleared?: boolean;
  assignee?: string;
  evidence?: File;
};

export function financeStatus(item: FinanceEvent, state: FinanceState) {
  if (item.id === "TX-9041")
    return state.cleared ? "Cleared" : state.reviewed ? "Reviewed" : item.status;
  if (item.id === "CASE-427" && state.evidence) return "Attached";
  return item.status;
}

export const reviewers = ["Nia Flores", "Ivy Cruz", "Theo Rivera"];
