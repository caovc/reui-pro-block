import type { HistoryFile } from "./history-files";

export const phases = [
  {
    time: "09:00",
    title: "Trigger Captured",
    phase: "Intake",
    name: "intake.json",
    action: "Open",
    rating: 4.8,
    owner: "Emil Soto",
    summary: "The request includes an account, priority and team.",
  },
  {
    time: "09:14",
    title: "Records Matched",
    phase: "Enrichment",
    name: "crm-match.csv",
    action: "Review",
    rating: 4.9,
    owner: "Nia Patel",
    summary: "The customer record matches the billing account.",
  },
  {
    time: "09:31",
    title: "Policy Cleared",
    phase: "Review",
    name: "policy.pdf",
    action: "View",
    rating: 4.7,
    owner: "Leo Park",
    summary: "No policy restrictions apply to this account.",
  },
  {
    time: "09:48",
    title: "Lead Signoff Running",
    phase: "Approval",
    name: "signoff.docx",
    action: "Approve",
    rating: 4.4,
    owner: "Mara Reed",
    summary: "The account lead is reviewing the renewal terms.",
    result: "Lead Signoff Approved",
    confirm: "Confirm approval",
  },
  {
    time: "10:00",
    title: "Response Draft",
    phase: "Package",
    name: "reply.md",
    action: "Edit",
    rating: 4.2,
    owner: "Tess Avery",
    summary: "Prepare a short reply to the customer.",
    result: "Response Saved",
    confirm: "Save response",
  },
  {
    time: "10:08",
    title: "Customer Notice",
    phase: "Notify",
    name: "notice.json",
    action: "Queue",
    rating: 4.1,
    owner: "Rory Silva",
    summary: "Add the approved reply to the local queue.",
    result: "Notice Queued",
    confirm: "Queue locally",
  },
  {
    time: "10:12",
    title: "Run Snapshot",
    phase: "Archive",
    name: "snapshot.zip",
    action: "Store",
    rating: 4.0,
    owner: "Mina Turner",
    summary: "Archive the decision and the final reply.",
    result: "Snapshot Stored",
    confirm: "Store snapshot",
  },
  {
    time: "10:20",
    title: "Ops Review",
    phase: "Audit",
    name: "audit.pdf",
    action: "Inspect",
    rating: 3.9,
    owner: "Evan Diaz",
    summary: "Check the operation log and close this review.",
    result: "Review Completed",
    confirm: "Complete review",
  },
] as const;

export type Approval = { completed: number; reply: string };
export const initialApproval: Approval = {
  completed: 3,
  reply: "Your workspace renewal has been approved. The new seat limit will apply next month.",
};

export function finishPhase(state: Approval, index: number, draft = state.reply): Approval {
  const phase = phases[index];
  if (!phase || index !== state.completed || !("confirm" in phase)) return state;
  const reply = phase.action === "Edit" ? draft.trim() : state.reply;
  if (!reply || reply.length > 500) return state;
  return { completed: index + 1, reply };
}

export function phaseTitle(state: Approval, index: number) {
  const step = phases[index];
  return index < state.completed && "result" in step ? step.result : step.title;
}

export function phaseFile(state: Approval, index: number): HistoryFile {
  const { name, phase } = phases[index];
  const status =
    index < state.completed ? "Complete" : index === state.completed ? "Active" : "Pending";
  const signed = state.completed > initialApproval.completed;
  const account = "BL-018";
  const report = ["Bricklane | " + phase, "Account: " + account, "Status: " + status];
  switch (phase) {
    case "Intake":
      return {
        name,
        content: JSON.stringify({ account, priority: "normal", team: "Renewals" }, null, 2),
      };
    case "Enrichment":
      return { name, content: "account,billing,matched\n" + account + ",BR-042,true" };
    case "Review":
      return {
        name,
        content: [...report, "Terms: Annual", "Regional restrictions: None"].join("\n"),
      };
    case "Approval":
      return {
        name,
        content: [
          ...report,
          "Proposal: Renew workspace and raise the seat limit to 125%.",
          "Lead: Mara Reed",
          signed ? "Approved for renewal." : "Awaiting signoff.",
        ].join("\n"),
      };
    case "Package":
      return { name, content: state.reply };
    case "Notify":
      return {
        name,
        content: JSON.stringify(
          { account, queued: index < state.completed, sent: false, message: state.reply },
          null,
          2,
        ),
      };
    case "Archive":
      return {
        name,
        content: [
          ...report,
          "Approval: " + (signed ? "Granted" : "Pending"),
          "Reply:",
          state.reply,
        ].join("\n"),
      };
    case "Audit":
      return {
        name,
        content: [
          ...report,
          ...phases
            .slice(0, state.completed)
            .map((step, i) => step.time + " - " + phaseTitle(state, i)),
          "Local simulation. No customer message sent.",
        ].join("\n"),
      };
  }
}
