import type { DemoAssistant, ResponsePlan } from "./assistant-model.ts";

export const articles = [
  {
    id: "delivery",
    title: "Delivery attempts and retry intervals",
    category: "Webhooks",
    detail:
      "A successful response stops retries. In the sample log, a timeout after ten seconds counts as a failed delivery.",
  },
  {
    id: "dead",
    title: "Recover a failed event",
    category: "Webhooks",
    detail:
      "Keep the original event identifier. Review the last response and replay just that event once the receiver can acknowledge it.",
  },
  {
    id: "verify",
    title: "Check the delivery signature",
    category: "Webhooks",
    detail:
      "The verification step runs against the unmodified request. A rejected delivery remains in the log with its response code.",
  },
  {
    id: "events",
    title: "Event names and versions",
    category: "API reference",
    detail:
      "The sample endpoint subscribes to invoice and refund events. Ignored event types also need a successful response.",
  },
  {
    id: "limits",
    title: "Daily limits and bursts",
    category: "API reference",
    detail:
      "The dashboard groups API usage by project. A delivery retry does not consume the example API quota.",
  },
  {
    id: "retention",
    title: "Activity log retention",
    category: "Data policy",
    detail:
      "The demo keeps delivery history for thirty days. A local support draft only contains the question you choose to share.",
  },
] as const;

export const retryQuestion = "Why do my webhook deliveries keep retrying?";
const replay = "How do I replay an event from the dead letter queue?";
const interval = "How long does the backoff run?";
const missed = "How can I check the delivery signature?";

export function documentationAnswer(prompt: string, version = 0): ResponsePlan {
  const plan = (
    intro: string,
    steps: string[],
    note: string,
    read: string[],
    followups: string[],
  ) => ({
    text: [intro, ...steps, note].join("\n\n"),
    view: "instructions",
    read,
    followups,
  });
  if (/replay|dead letter/i.test(prompt)) {
    return plan(
      "A replay sends another copy of the same event. Fix the issue that blocked the first delivery before trying again.",
      [
        "Open the delivery history and filter for events marked Failed.",
        "Compare the latest response with the expected event version.",
        "Select one event, choose Replay and check for a new successful attempt.",
      ],
      "A replay keeps the original event ID. Check the record before retrying a second time.",
      ["dead", "events", "delivery"],
      [interval, missed],
    );
  }
  if (/backoff|how long|interval|schedule/i.test(prompt)) {
    return plan(
      "This workspace increases the wait between attempts for up to 24 hours.",
      [
        "Open the event and compare the attempt times in Delivery history.",
        "Look for the next attempt in the schedule. A successful response clears it.",
        "After the last failed attempt, find the event in the dead letter queue.",
      ],
      "Your own delivery policy may have a shorter window.",
      ["delivery", "dead"],
      [replay, missed],
    );
  }
  if (/signature|signed|verify/i.test(prompt)) {
    return plan(
      "Check the verification result in the delivery log before replaying an event.",
      [
        "Compare the project and environment on the endpoint with the event source.",
        "Check that your server reads the original request before parsing it.",
        "Look up the request ID in your service logs and confirm the response code.",
      ],
      "Keep signing secrets out of the transcript and support drafts.",
      ["verify", "events"],
      [retryQuestion, replay],
    );
  }
  if (!/webhook|deliver|retr(?:y|ies)|event|time.?out/i.test(prompt))
    return {
      view: "missing",
      read: [],
      text: "I can look up webhook delivery, signatures and replay steps in this local documentation set. Pick a topic below to continue.",
      followups: [retryQuestion, missed, replay],
    };
  return plan(
    version % 2
      ? "A failed status or a slow acknowledgement can both schedule a second delivery. The attempt log distinguishes between them."
      : "In this example, the service retries if your endpoint takes over ten seconds to respond or returns a status outside the 2xx range.",
    [
      "Find the affected event in the delivery log and check each response code.",
      "Acknowledge the request within ten seconds. Queue any slow work to run afterwards.",
      "Check signature validation. A rejected request usually appears as a 400 response and can trigger another attempt.",
      "For events you deliberately ignore, return a successful response to end delivery.",
    ],
    "Retries share the original event ID. Handle duplicate requests without repeating the work.",
    ["delivery", "dead", "verify", "events"],
    [replay, interval],
  );
}

export const docsProfile: DemoAssistant = {
  sources: [],
  model: "Docs assistant",
  start: "webhook",
  samples: [
    {
      id: "webhook",
      title: "Webhook deliveries",
      group: "Today",
      time: "Today",
      prompts: [retryQuestion],
    },
  ],
  respond: (prompt, _meta, version) => documentationAnswer(prompt, version),
};
