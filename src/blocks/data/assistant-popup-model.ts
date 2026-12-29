import type { ChatMeta, ChatTurn } from "./ai-chat-session.ts";
import type { DemoAssistant, ResponsePlan, SourceChoice } from "./assistant-model.ts";

// The popup only reads these local sample records. It never inspects the host page.
export const pageSources: SourceChoice[] = [
  { id: "page", label: "API Health", detail: "The page you have open", kind: "page" },
  { id: "incident", label: "INC-2291", detail: "Slow audit exports on eu-west", kind: "file" },
  { id: "book", label: "Replica Runbook", detail: "Index and failover steps", kind: "book" },
  { id: "release", label: "Release 3.4", detail: "Shipped Thursday, Sep 17", kind: "code" },
];

export const starters = [
  "Why did p95 double on eu-west?",
  "Which endpoints fail the most?",
  "How do we fix the slowdown?",
  "Draft a status update for customers",
  "What changed in release 3.4?",
];

export const failures = [
  { path: "/audit/exports", errors: 126, total: 4200 },
  { path: "/events", errors: 39, total: 7800 },
  { path: "/projects", errors: 18, total: 9000 },
];

export const sampleQuery = [
  "SELECT region, index_name",
  "FROM replica_indexes",
  "WHERE index_name = 'audit_workspace_time'",
  "ORDER BY region;",
].join("\n");
export const regionalLatency = [
  { region: "eu-west", before: 190, after: 405, index: "Missing" },
  { region: "us-east", before: 186, after: 188, index: "Built" },
];
export const releaseChanges = [
  "Export larger reports in the background.",
  "Use delivery IDs to spot webhook retries.",
];
export const incidentNotes = [
  "The audit_workspace_time index is available in us-east only.",
  "An export on eu-west scans roughly 2.4 million rows.",
  "Release 3.4 left this table alone. Reverting that release would leave the index missing.",
];
export function copiedAnswer(plan: ResponsePlan) {
  const lines = [plan.text];
  if (plan.view === "incident")
    lines.push(
      "Region\t13:50\t14:10\tIndex",
      ...regionalLatency.map(({ region, before, after, index }) =>
        [region, before + " ms", after + " ms", index].join("\t"),
      ),
      ...incidentNotes,
    );
  if (plan.view === "table")
    lines.push(
      "Endpoint\tFailed\tRate",
      ...failures.map(({ path, errors, total }) =>
        [path, errors, ((100 * errors) / total).toFixed(1) + "%"].join("\t"),
      ),
    );
  if (plan.view === "query") lines.push(sampleQuery);
  if (plan.view === "release") lines.push(...releaseChanges);
  return lines.join("\n");
}

const sampleHistory = [
  ["cap", "How close are we to the monthly request cap?", "Mon"],
  ["errors", "Which endpoints fail most this week?", "09:42"],
  ["webhooks", "Why are staging webhooks retrying?", "Yesterday"],
  ["range", "Can audit exports take a date range now?", "Sep 18"],
  ["staging", "How do I rotate the staging API key?", "Sep 12"],
] as const;

export function answerHealth(
  question: string,
  meta: Pick<ChatMeta, "contextIds">,
  version = 0,
): ResponsePlan {
  const read = pageSources.filter(({ id }) => meta.contextIds.includes(id)).map(({ id }) => id);
  if (!read.length)
    return {
      view: "missing",
      text: "Attach API Health or a related document so I can check this question against the sample data.",
      read,
    };
  function reply(view: string, text: string, followups: string[] = []) {
    const covered =
      read.includes("page") ||
      (read.includes("incident") &&
        ["incident", "status", "table", "query", "accounts"].includes(view)) ||
      (read.includes("book") && ["query", "staging", "webhooks"].includes(view)) ||
      (read.includes("release") && view === "release");
    if (!covered && view !== "summary")
      return {
        view: "missing",
        text: "This question needs a different source. Attach API Health to check the page data.",
        read,
      };
    return {
      view,
      text: (version % 2 ? "A second look at the sample data\n\n" : "") + text,
      read,
      followups,
    };
  }
  if (/affected|accounts/i.test(question))
    return reply(
      "accounts",
      "Only customers exporting audit events from eu-west are affected. Names are excluded from this sample.",
      [starters[3]],
    );
  if (/monthly|request cap|quota/i.test(question))
    return reply(
      "usage",
      "You’ve used 8.2 million of this month’s 10 million requests. That leaves 1.8 million requests, or 18% of the allowance.",
    );
  if (/webhook|retrying/i.test(question))
    return reply(
      "webhooks",
      "The staging receiver took longer than five seconds to acknowledge a delivery. Queue the event, acknowledge it promptly and ignore repeat deliveries with the same event ID.",
    );
  if (/staging (api )?key|rotate/i.test(question))
    return reply(
      "staging",
      "In your staging workspace, create a replacement key and update the demo app’s secret reference. Verify a test request before retiring the previous key. No keys are changed here.",
    );
  if (/release|3\.4|date range|shipped/i.test(question))
    return reply(
      "release",
      "Release 3.4 added a date range to audit exports on September 17. Existing requests still use the last seven days.",
      [starters[0]],
    );
  if (/endpoint|fail most|error rate|errors/i.test(question)) {
    const worst = failures[0];
    return reply(
      "table",
      "Audit exports account for the most failed requests this week. The error rate is " +
        (worst.errors * 100) / worst.total +
        "% across " +
        worst.total.toLocaleString("en-US") +
        " requests.",
      [starters[2]],
    );
  }
  if (/status|customers|announcement/i.test(question))
    return reply(
      "status",
      "Some customers in Europe are seeing slower audit exports. Existing exports are still processing. We’re moving large requests to a separate queue and will share another update in 30 minutes.",
    );
  if (/fix|mitigate|runbook|query|replica lag/i.test(question))
    return reply(
      "query",
      "Compare the replica indexes, then ask the database team to schedule the missing index on eu-west. Verify p95 once the backlog clears.",
      [starters[3]],
    );
  if (/p95|latency|eu-west|slow|INC-2291/i.test(question) || read.includes("incident"))
    return reply(
      "incident",
      "The increase is isolated to GET /v1/audit-events in eu-west. The same request stayed steady in us-east.",
      [starters[2], "Which accounts are affected?"],
    );
  return reply(
    "summary",
    "I can check API error rates, export latency and recent releases in this local example. Which would you like to investigate?",
    [starters[0], starters[1]],
  );
}

export const popupProfile: DemoAssistant = {
  sources: pageSources,
  defaults: ["page"],
  model: "Bricklane",
  samples: sampleHistory.map(([id, title, time]) => ({
    id,
    title,
    time,
    group: id === "errors" ? "Today" : "Earlier",
    prompts: [title],
    pinned: id === "cap",
  })),
  respond: answerHealth,
};

export type PopupState = {
  mode: "window" | "bar" | "closed";
  expanded: boolean;
  awaiting?: string;
};
type PopupAction = { type: "minimize"; pending?: string } | { type: "restore" | "expand" | "end" };
export const initialPopup: PopupState = { mode: "window", expanded: false };

export function changePopup(state: PopupState, action: PopupAction): PopupState {
  switch (action.type) {
    case "minimize":
      return state.mode === "window"
        ? { mode: "bar", expanded: state.expanded, awaiting: action.pending }
        : state;
    case "restore":
      return { mode: "window", expanded: state.expanded };
    case "expand":
      return { mode: "window", expanded: state.mode === "bar" || !state.expanded };
    case "end":
      return { mode: "closed", expanded: false };
  }
}

export function minimizedStatus(state: PopupState, turns: ChatTurn[] = []) {
  if (state.mode !== "bar" || !state.awaiting) return "";
  const turn = turns.find(({ id }) => id === state.awaiting);
  if (!turn || turn.role !== "assistant" || turn.status === "stopped") return "";
  return turn.status === "complete" ? "New Reply" : "Replying";
}
