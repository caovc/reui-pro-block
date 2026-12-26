import assert from "node:assert/strict";
import { test } from "node:test";
import {
  askSheet,
  contextNames,
  retrySheet,
  snapshot,
  visibleText,
  welcomeChat,
} from "../src/blocks/application/sheet-chat-model.ts";
import {
  pendingChatTurn,
  revealChatChunk,
  stopChatReply,
} from "../src/blocks/data/ai-chat-session.ts";

function latest(state) {
  return state.threads.find((thread) => thread.id === state.activeId).turns.at(-1);
}
const meta = {
  model: "Auto",
  effort: "Instant",
  contextIds: [],
  thinking: false,
  webSearch: false,
};

test("Assistant and copilot start with separate conversations and local fixtures", () => {
  const assistant = welcomeChat("assistant");
  const copilot = welcomeChat("copilot");
  assert.equal(assistant.threads.length, 1);
  assert.equal(assistant.threads[0].turns.length, 3);
  assert.equal(copilot.threads[0].turns.length, 4);
  assert.match(latest(assistant).body, /thread handy/);
  assert.match(latest(copilot).body, /retry/);
  assert.equal(askSheet(assistant, "assistant", "  ", meta, 1), assistant);
  const fresh = askSheet(
    { ...assistant, activeId: "new" },
    "assistant",
    "  Start a new chat  ",
    meta,
    1,
  );
  assert.equal(fresh.threads.length, 2);
  assert.equal(fresh.threads[0].turns[0].body, "Start a new chat");
  assert.deepEqual(fresh.threads[1], assistant.threads[0]);
});

test("Only one answer streams at a time. Stop keeps its partial text and retry updates the same turn", () => {
  const state = welcomeChat("assistant");
  const pending = askSheet(state, "assistant", "Overdue items", meta, 1);
  const answer = latest(pending);
  assert.equal(visibleText(answer), "");
  assert.equal(askSheet(pending, "assistant", "another question", meta, 1), pending);
  assert.equal(retrySheet(pending, "assistant", answer.id), pending);
  const streaming = revealChatChunk(pending);
  assert.equal(latest(streaming).status, "streaming");
  const stopped = stopChatReply(streaming);
  assert.equal(pendingChatTurn(stopped), undefined);
  assert.equal(visibleText(latest(stopped)), "Two ");
  assert.equal(revealChatChunk(stopped), stopped);
  const retry = retrySheet(stopped, "assistant", answer.id);
  assert.equal(latest(retry).id, answer.id);
  assert.equal(latest(retry).version, 1);
  assert.equal(visibleText(latest(retry)), "");
  const finished = revealChatChunk(retry, true);
  assert.equal(latest(finished).status, "complete");
  assert.match(visibleText(latest(finished)), /second pass/);
  assert.equal(finished.threads[0].turns.length, pending.threads[0].turns.length);
});

test("Refreshing context changes future answers without replacing a saved model or attached names", () => {
  const request = {
    ...meta,
    model: "Claude Sonnet",
    webSearch: true,
    contextIds: ["roadmap", "image:review.png"],
  };
  const first = askSheet(welcomeChat("assistant"), "assistant", "Overdue items", request, 1);
  request.contextIds.length = 0;
  const original = latest(first);
  assert.match(original.body, /Two reviews are overdue/);
  assert.match(original.body, /Local Claude Sonnet preview/);
  assert.match(original.body, /Sample web context/);
  assert.deepEqual(contextNames(original.meta), ["workspace-roadmap.md", "review.png"]);
  const next = askSheet(revealChatChunk(first, true), "assistant", "Overdue items", meta, 2);
  assert.match(latest(next).body, /One review is overdue/);
  assert.equal(snapshot(latest(next).meta), 2);
  const replay = retrySheet(revealChatChunk(next, true), "assistant", original.id);
  const revised = pendingChatTurn(replay).turn;
  assert.equal(snapshot(revised.meta), 1);
  assert.deepEqual(revised.meta, original.meta);
  assert.match(revised.body, /Two reviews are overdue/);
  assert.doesNotMatch(revised.body, /One review is overdue/);
});

test("Copilot summary considers only earlier prompts in the same thread", () => {
  const initial = welcomeChat("copilot");
  const summary = askSheet(initial, "copilot", "Summarize thread", meta, 1);
  assert.match(latest(summary).body, /support panel before handoff/);
  assert.match(latest(summary).body, /What should I test next/);
  const next = askSheet({ ...initial, activeId: "new" }, "copilot", "Summarize thread", meta, 1);
  assert.match(latest(next).body, /no earlier questions/);
  const checklist = askSheet(
    initial,
    "copilot",
    "Draft QA checklist",
    { ...meta, webSearch: true },
    1,
  );
  assert.match(latest(checklist).body, /QA checklist/);
  assert.match(latest(checklist).body, /Local docs/);
  assert.doesNotMatch(latest(checklist).body, /Sample web/);
});
