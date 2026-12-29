import assert from "node:assert/strict";
import { test } from "node:test";
import {
  pendingChatTurn,
  regenerateChatReply,
  revealChatChunk,
  sendChatMessage,
  stopChatReply,
} from "../src/blocks/data/ai-chat-session.ts";
import {
  initialAssistant,
  removeThread,
  restoreThread,
  threadGroups,
  toggleContext,
} from "../src/blocks/data/assistant-model.ts";
import {
  answerHealth,
  changePopup,
  copiedAnswer,
  failures,
  initialPopup,
  minimizedStatus,
  pageSources,
  popupProfile,
  regionalLatency,
  sampleQuery,
  starters,
} from "../src/blocks/data/assistant-popup-model.ts";

const compose = (question, meta, version) => ({
  kind: "text",
  body: answerHealth(question, meta, version).text,
});
const active = (state) => state.threads.find(({ id }) => id === state.activeId);
const meta = {
  model: "Bricklane",
  contextIds: ["page"],
  effort: "Instant",
  webSearch: false,
  thinking: false,
};

test("the five starters reach distinct local views and the table agrees with the reported error rate", () => {
  assert.deepEqual(
    starters.map((q) => answerHealth(q, meta).view),
    ["incident", "table", "query", "status", "release"],
  );
  assert.equal(failures[0].errors, Math.max(...failures.map((row) => row.errors)));
  const { errors, total } = failures[0];
  assert.ok(answerHealth(starters[1], meta).text.includes((100 * errors) / total + "%"));
  assert.match(sampleQuery, /^SELECT .*index_name/);
  assert.equal(answerHealth("Something else", meta).view, "summary");
});

test("page and attached records are scoped to each question, including during a retry", () => {
  assert.equal(pageSources.length, 4);
  assert.equal(answerHealth(starters[1], { contextIds: [] }).view, "missing");
  assert.equal(answerHealth(starters[0], { contextIds: ["unknown"] }).view, "missing");
  assert.equal(answerHealth(starters[0], { contextIds: ["release"] }).view, "missing");
  assert.equal(answerHealth(starters[4], { contextIds: ["release"] }).view, "release");
  assert.equal(answerHealth(starters[2], { contextIds: ["book"] }).view, "query");
  const contextIds = toggleContext(toggleContext(meta.contextIds, "incident"), "page");
  const state = sendChatMessage(
    initialAssistant(popupProfile),
    starters[0],
    { ...meta, contextIds },
    compose,
  );
  contextIds.push("release");
  const resolved = revealChatChunk(state, true);
  const [question, answer] = active(resolved).turns;
  assert.deepEqual(question.meta.contextIds, ["incident"]);
  assert.deepEqual(answer.meta.contextIds, ["incident"]);
  assert.match(answer.body, /GET \/v1\/audit-events/);
  const retry = regenerateChatReply(resolved, answer.id, compose);
  const entry = pendingChatTurn(retry).turn;
  assert.equal(entry.version, 1);
  assert.equal(entry.revealed, 0);
  assert.notEqual(entry.body, answer.body);
  assert.deepEqual(entry.meta.contextIds, ["incident"]);
  assert.deepEqual(meta.contextIds, ["page"]);
});

test("the starter screen opens over five local chats with a pinned request cap and a recent endpoint report", () => {
  const state = initialAssistant(popupProfile);
  assert.equal(state.activeId, "new");
  assert.equal(state.threads.length, 5);
  assert.deepEqual(
    threadGroups(state.threads, "All", "").map(({ group, entries }) => [group, entries.length]),
    [
      ["Pinned", 1],
      ["Today", 1],
      ["Earlier", 3],
    ],
  );
  assert.equal(threadGroups(state.threads, "Pinned", "")[0].entries[0].id, "cap");
  assert.equal(threadGroups(state.threads, "Today", "")[0].entries[0].id, "errors");
  const views = state.threads.map(({ turns: [question, reply] }) => {
    const plan = answerHealth(question.body, question.meta);
    assert.equal(reply.status, "complete");
    assert.equal(reply.body, plan.text);
    return plan.view;
  });
  assert.deepEqual(views, ["usage", "table", "webhooks", "release", "staging"]);
});

test("minimizing tracks only the in-flight answer and restores the previous size without stale reply notices", () => {
  const incoming = sendChatMessage(initialAssistant(popupProfile), starters[0], meta, compose);
  const pending = pendingChatTurn(incoming).turn.id;
  const expanded = changePopup(initialPopup, { type: "expand" });
  assert.equal(expanded.expanded, true);
  const bar = changePopup(expanded, { type: "minimize", pending });
  assert.equal(minimizedStatus(bar, active(incoming).turns), "Replying");
  assert.equal(minimizedStatus(bar, active(revealChatChunk(incoming)).turns), "Replying");
  const answers = active(revealChatChunk(incoming, true)).turns;
  assert.equal(minimizedStatus(bar, answers), "New Reply");
  assert.equal(minimizedStatus(bar, active(stopChatReply(incoming)).turns), "");
  assert.equal(minimizedStatus(bar, answers.slice(0, 1)), "");
  const restored = changePopup(bar, { type: "restore" });
  assert.deepEqual(restored, expanded);
  assert.equal(minimizedStatus(restored, answers), "");
  assert.equal(minimizedStatus(changePopup(restored, { type: "minimize" }), answers), "");
  assert.deepEqual(changePopup(restored, { type: "expand" }), initialPopup);
  const ended = changePopup(bar, { type: "end" });
  assert.deepEqual(ended, { mode: "closed", expanded: false });
  assert.deepEqual(changePopup(ended, { type: "restore" }), initialPopup);
});

test("deleting a live popup chat halts generation and undo never overwrites another conversation", () => {
  const state = sendChatMessage(initialAssistant(popupProfile), starters[2], meta, compose);
  const { state: next, removed } = removeThread(revealChatChunk(state), state.activeId);
  assert.equal(next.activeId, "new");
  assert.equal(removed.thread.turns[1].status, "stopped");
  assert.equal(pendingChatTurn(next), undefined);
  assert.equal(restoreThread(next, removed).activeId, state.activeId);
  const switched = restoreThread({ ...next, activeId: "errors" }, removed);
  assert.equal(switched.activeId, "errors");
  assert.equal(switched.threads[0].id, state.activeId);
  assert.equal(restoreThread(switched, removed), switched);
});

test("copying an answer carries the matching table or query and never includes unrelated records", () => {
  const latency = copiedAnswer(answerHealth(starters[0], meta));
  assert.match(latency, /eu-west\t190 ms\t405 ms\tMissing/);
  assert.match(latency, /us-east\t186 ms\t188 ms\tBuilt/);
  assert.ok(regionalLatency[0].after > 2 * regionalLatency[0].before);
  assert.doesNotMatch(latency, /SELECT/);
  const incident = { contextIds: ["incident"] };
  const [fix, accounts] = answerHealth(starters[0], incident).followups;
  assert.equal(answerHealth(accounts, incident).view, "accounts");
  assert.ok(copiedAnswer(answerHealth(fix, incident)).endsWith(sampleQuery));
  assert.match(copiedAnswer(answerHealth(starters[1], meta)), /\/audit\/exports\t126\t3\.0%/);
  assert.doesNotMatch(copiedAnswer(answerHealth(starters[1], { contextIds: [] })), /\/audit/);
});
