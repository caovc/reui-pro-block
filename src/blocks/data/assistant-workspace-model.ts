import type { ChatMeta } from "./ai-chat-session.ts";
import type { DemoAssistant, ResponsePlan, SourceChoice } from "./assistant-model.ts";

export const responseModels = [
  ["Atlas Standard", "200K context"],
  ["Compass", "256K context"],
  ["Iris Pro", "1M context"],
  ["Grove Large", "128K context"],
];

const reports: SourceChoice[] = [
  { id: "retention", label: "retention-q3.csv", kind: "sheet" },
  { id: "refund", label: "refund-handler.ts", kind: "code" },
  { id: "release", label: "release-3.4.md", kind: "file" },
  { id: "research", label: "onboarding-notes.md", kind: "book" },
];

export const starterPrompts = [
  ["Rank ", "12,480 subscription records", " by the number of cancellations per plan."],
  ["Find the ", "refund handler", " step behind the failed deliveries."],
  ["Compare ", "18 onboarding interviews", " with the accounts that leave first."],
];

export const subscriptions = [
  { plan: "Starter", accounts: 6120, lost: 306 },
  { plan: "Team", accounts: 4050, lost: 126 },
  { plan: "Business", accounts: 1830, lost: 48 },
  { plan: "Enterprise", accounts: 480, lost: 6 },
];

export const rankedPlans = subscriptions.toSorted((a, b) => b.lost - a.lost);
export const lostTotal = subscriptions.reduce((total, plan) => total + plan.lost, 0);

export const accountNotes = [
  ["Getting started", 10, "An empty workspace made the first session difficult."],
  ["Collaborating", 5, "The invitation step was hard to find."],
  ["Billing", 3, "The renewal date came as a surprise."],
];

export const demoPatch = [
  "function labelRefund(receipt?: { total: number }) {",
  '  if (!receipt) return "Awaiting details"',
  "  return formatTotal(receipt.total)",
  "}",
].join("\n");

function scoped(
  meta: ChatMeta,
  sources: SourceChoice[],
  ids: string[],
  plan: ResponsePlan,
): ResponsePlan {
  const missing = sources.filter(
    (choice) => ids.includes(choice.id) && !meta.contextIds.includes(choice.id),
  );
  if (missing.length)
    return {
      view: "missing",
      read: [],
      text:
        "Enable " +
        missing.map((item) => item.label).join(" and ") +
        " to include that evidence, then send the question again.",
    };
  return { ...plan, read: ids };
}

export function reportAnswer(prompt: string, meta: ChatMeta, version = 0): ResponsePlan {
  const finish = (ids: string[], plan: ResponsePlan) => scoped(meta, reports, ids, plan);
  if (/(interview|onboard|notes|cohort)/i.test(prompt))
    return finish(["research", "retention"], {
      view: "notes",
      text: "Ten of the 18 interviews mention an empty first session. Starter accounts have the highest cancellation rate. Compare these patterns with a new cohort before changing the signup flow.",
      followups: ["Rank cancellations by plan", "Draft a starter offer"],
    });
  if (/(refund|handler|delivery|webhook|500|patch)/i.test(prompt))
    return finish(["refund"], {
      view: "patch",
      text: "Some demo receipts arrive without a total. The handler tried to format the amount before checking for a receipt. Here is a small change to show a pending label while details arrive.",
      followups: ["What ships in release 3.4?", "Compare onboarding interviews"],
    });
  if (/(release|ship|3\.4|blocker)/i.test(prompt))
    return finish(["release"], {
      view: "release",
      text: "Release 3.4 includes faster imports, better keyboard navigation, and a clearer billing history. The team still needs to sign off on invoice translations.",
      followups: ["Show me the refund handler", "Rank cancellations by plan"],
    });
  if (/(offer|incentive)/i.test(prompt))
    return finish(["retention", "research"], {
      view: "offer",
      text: "Try a guided setup with a prefilled sample board for Starter accounts. Track whether people finish their first project, then compare renewals after 30 days.",
      followups: ["Compare onboarding interviews", "Rank cancellations by plan"],
    });
  if (/(plan|churn|retention|tier|subscription|cancel)/i.test(prompt))
    return finish(["retention"], {
      view: "table",
      text:
        version % 2 === 0
          ? "Starter accounts made up 306 of the " +
            lostTotal +
            " cancellations in Q3. Here are the four plans ranked by cancellations."
          : "Of the 12,480 accounts in the sample, " +
            lostTotal +
            " left. The Starter tier had the highest cancellation count and rate.",
      followups: ["Compare the 18 onboarding interviews", "Draft a starter offer"],
    });
  const read = reports.filter((source) => meta.contextIds.includes(source.id));
  return {
    read: read.map((item) => item.id),
    text: read.length
      ? "I can help with the selected workspace samples. Ask about " +
        read.map((item) => item.label).join(", ") +
        " to open a specific report."
      : "Choose at least one source before asking about this workspace.",
    followups: starterPrompts.map((row) => row.join("")),
  };
}

export const structuredProfile: DemoAssistant = {
  sources: reports,
  model: responseModels[0][0],
  respond: reportAnswer,
  samples: [
    {
      id: "by-plan",
      title: "Q3 cancellations by plan",
      time: "9:12 AM",
      group: "Today",
      pinned: true,
      prompts: [starterPrompts[0].join("")],
    },
    {
      id: "delivery",
      title: "Refund delivery errors",
      time: "8:47 AM",
      group: "Today",
      pinned: true,
      prompts: [starterPrompts[1].join("")],
    },
    {
      id: "cohorts",
      title: "Starter cohorts",
      time: "8:20 AM",
      group: "Today",
      prompts: ["What did the onboarding interviews reveal?"],
    },
    {
      id: "release",
      title: "Release 3.4 review",
      time: "Tue",
      group: "Earlier",
      prompts: ["Review release blockers"],
    },
    {
      id: "save",
      title: "Starter renewal offer",
      time: "Mon",
      group: "Earlier",
      prompts: ["Suggest a renewal offer"],
    },
    {
      id: "stalls",
      title: "Onboarding friction",
      time: "Mon",
      group: "Earlier",
      prompts: [starterPrompts[2].join("")],
    },
  ],
};

const logs: SourceChoice[] = [
  { id: "billing", label: "billing-service", kind: "code" },
  { id: "events", label: "delivery_events", kind: "data" },
  { id: "docs", label: "Payments guide", kind: "book" },
];
export const trace = [
  ["read_file", "refund-handler.ts · lines 14–28"],
  ["query_log", "41 pending deliveries"],
  ["run_sample", "Waiting for a receipt total"],
];
const actions = ["Show the patch", "Replay one event", "Restart the worker"];
export function runAnswer(prompt: string, meta: ChatMeta, version = 0): ResponsePlan {
  const finish = (ids: string[], plan: ResponsePlan) => scoped(meta, logs, ids, plan);
  if (/patch|change the code|fix the handler/i.test(prompt))
    return finish(["billing"], {
      view: "patch",
      text: "Check that the receipt is present before formatting its total. This draft only changes the display label in the sample.",
      followups: actions.slice(1),
    });
  if (/replay|restart|retry one/i.test(prompt))
    return finish(["events"], {
      view: "trace",
      text: /restart/i.test(prompt)
        ? "The local simulation restarted the worker. The incomplete receipts are still waiting for amounts."
        : "The sample event completed on the second pass with its receipt attached. The remaining sample records are unchanged.",
      followups: ["Check the backlog", "Show the patch"],
    });
  if (/backlog|queue|attempt|budget|remaining/i.test(prompt))
    return finish(["events", "docs"], {
      view: "metrics",
      text: "There are 41 events in the queue, with 6 of 50 attempts left on the oldest event. The next delivery window closes in about 40 minutes. I can show the change that handles missing receipt amounts.",
      followups: actions,
    });
  if (!meta.contextIds.length)
    return { view: "missing", text: "Choose a source to start this run." };
  return finish(["billing", "events"], {
    view: "trace",
    text:
      version % 2 === 0
        ? "The retry delay looks healthy. In the sample, the refund handler reads the total before the receipt arrives. All three failed attempts use the same incomplete record, so waiting longer does not change the result."
        : "Each failed run reads a receipt without its amount. Handle that state first and allow the worker to retry later.",
    followups: ["How bad is the backlog?", "Show the patch"],
  });
}
export const receiptProfile: DemoAssistant = {
  sources: logs,
  model: responseModels[0][0],
  start: "refund",
  samples: [
    {
      id: "refund",
      title: "Refund webhook errors on delivery",
      group: "Today",
      time: "14:52",
      prompts: ["Why do the refund deliveries keep failing?", "How bad is the backlog?"],
    },
    {
      id: "budget",
      title: "Retry budget alerting",
      group: "Today",
      time: "11:06",
      prompts: ["Check the remaining attempts"],
    },
    {
      id: "release",
      title: "Release readiness",
      group: "Earlier",
      time: "Tue",
      prompts: ["Show the patch"],
    },
    {
      id: "events",
      title: "Event replay",
      group: "Earlier",
      time: "Mon",
      prompts: ["Replay one event"],
    },
  ],
  respond: runAnswer,
};
