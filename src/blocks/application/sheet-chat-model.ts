import {
  CHAT_CONTEXTS,
  CHAT_MODELS,
  pendingChatTurn,
  regenerateChatReply,
  sendChatMessage,
  updateChatTurn,
  type ChatMeta,
  type ChatState,
  type ChatTurn,
} from "../data/ai-chat-session.ts";

export type SheetChatKind = "assistant" | "copilot";

export const suggestions = {
  assistant: ["Overdue items", "Today's changes", "My active work"],
  copilot: [
    "Find issues related to sheets",
    "What should I work on?",
    "Show overdue review tasks",
    "What areas are active?",
  ],
};

export function contextNames(meta: ChatMeta) {
  return meta.contextIds.flatMap((id) => {
    const source = CHAT_CONTEXTS.find((entry) => entry.id === id);
    if (source) return [source.name];
    if (id.startsWith("image:")) return [id.slice("image:".length)];
    return [];
  });
}

export function snapshot(meta: ChatMeta) {
  return Number(
    meta.contextIds.find((id) => id.startsWith("snapshot:"))?.slice("snapshot:".length) ?? 1,
  );
}

export function visibleText(turn: ChatTurn) {
  return turn.status === "complete" ? turn.body : turn.body.slice(0, turn.revealed);
}

export function welcomeChat(kind: SheetChatKind): ChatState {
  const messages =
    kind === "assistant"
      ? [
          "Show me the open work on our side panels.",
          "Three reviews are open. Maya is checking the mobile layout, Owen needs a keyboard pass on the ticket editor and Iris is waiting for the new empty state.",
          "Keep this thread handy for the next review.",
        ]
      : [
          "Can you check the support panel before handoff?",
          "Yes. Try a narrow window first. The reply history should scroll on its own, with the prompt and send button still in reach.",
          "What should I test next?",
          "Start a reply, then stop it halfway through. Check that you can read the partial answer and retry without losing the question.",
        ];
  const turns: ChatTurn[] = messages.map((body, i) => ({
    id: "intro-" + i,
    role: i % 2 ? "assistant" : "user",
    body,
    revealed: body.length,
    status: "complete",
    vote: null,
    version: 0,
    kind: "text",
    meta: {
      model: CHAT_MODELS[0],
      contextIds: [],
      effort: "Instant",
      thinking: false,
      webSearch: false,
    },
  }));
  return {
    activeId: "intro",
    nextId: 1,
    threads: [
      {
        id: "intro",
        title: kind === "assistant" ? "Side panel reviews" : "Support handoff",
        group: "Earlier",
        pinned: false,
        turns,
      },
    ],
  };
}

function answerText(prompt: string, earlier: ChatTurn[], answer: ChatTurn, kind: SheetChatKind) {
  const { meta } = answer;
  const refreshed = snapshot(meta) > 1;
  const alternate = answer.version % 2 === 1;
  const lastQuestions = earlier
    .filter((turn) => turn.role === "user" && turn.body !== "Summarize thread")
    .slice(-2);
  let body: string;
  if (/summari[sz]e (this |the )?(thread|chat|conversation)/i.test(prompt)) {
    body = lastQuestions.length
      ? "The latest questions covered " +
        lastQuestions.map((turn) => "“" + turn.body.slice(0, 90) + "”").join(" and ") +
        ". Keep the open review with its owner until the checks pass."
      : "There are no earlier questions in this thread. Send a question and I can include it in the next summary.";
  } else if (/checklist|QA|handoff/i.test(prompt)) {
    body =
      "QA checklist\n1. Open the panel and check the initial focus.\n2. Send a message, stop the reply and retry.\n3. At phone width, confirm that the composer stays in view.\n4. Close the panel and check focus returns to its trigger.";
  } else if (/overdue|late|past due/i.test(prompt)) {
    body = refreshed
      ? "One review is overdue. Owen still needs to check the ticket editor with a keyboard. Maya has finished the mobile layout review."
      : "Two reviews are overdue. Maya owns the mobile layout, and Owen owns keyboard navigation in the ticket editor.";
  } else if (/today|change|new|update/i.test(prompt)) {
    body = refreshed
      ? "Maya approved the mobile layout. The ticket editor is still waiting for a keyboard pass."
      : "The support panel gained a pinned composer and the ticket editor now restores the previous selection after a cancelled edit.";
  } else if (/sheet|issue|area|active|work|next/i.test(prompt)) {
    body = refreshed
      ? "Two tasks remain in the review queue. Check the ticket editor first, then confirm the empty state with Iris."
      : "Start with the ticket editor. Check the tab order and Escape key, then compare the narrow layout with Maya's review notes.";
  } else {
    body = `For “${prompt.slice(0, 96)}”, start with one concrete example and the expected result. Try the same steps on a small screen and record where the outcome changes.`;
  }
  const notes: string[] = [];
  if (alternate) notes.push("For a second pass, repeat the check using only the keyboard.");
  if (kind === "assistant" && meta.model !== CHAT_MODELS[0]) {
    notes.push(
      `Local ${meta.model} preview · ${meta.model === CHAT_MODELS[1] ? "Keep the handoff to one action." : "Add a reviewer and a completion check before handoff."}`,
    );
  }
  if (meta.webSearch) {
    notes.push(
      kind === "assistant"
        ? "Sample web context · Keep the main action visible at narrow widths."
        : "Local docs · Enter sends a prompt. Shift + Enter adds a line.",
    );
  }
  const names = contextNames(meta);
  if (names.length) notes.push("Context labels · " + names.join(", "));
  return [body, ...notes].join("\n\n");
}

// The shared session owns IDs, immutable prompt metadata, single-flight checks,
// stop and replay. Only the local workspace answers differ in these panels.
function prepareReply(original: ChatState, next: ChatState, kind: SheetChatKind) {
  if (next === original) return original;
  const pending = pendingChatTurn(next);
  if (!pending) return next;
  const { thread, turn } = pending;
  const index = thread.turns.findIndex((item) => item.id === turn.id);
  const question = thread.turns[index - 1];
  if (!question || question.role !== "user") return original;
  const body = answerText(question.body, thread.turns.slice(0, index - 1), turn, kind);
  return updateChatTurn(next, turn.id, (current) => ({ ...current, body, kind: "text" }));
}

export function askSheet(
  state: ChatState,
  kind: SheetChatKind,
  prompt: string,
  meta: ChatMeta,
  revision: number,
) {
  const next = sendChatMessage(state, prompt, {
    ...meta,
    contextIds: [...meta.contextIds, "snapshot:" + revision],
  });
  return prepareReply(state, next, kind);
}

export function retrySheet(state: ChatState, kind: SheetChatKind, id: string) {
  return prepareReply(state, regenerateChatReply(state, id), kind);
}
