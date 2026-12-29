import assert from "node:assert/strict";
import test from "node:test";
import {
  initialAssistant,
  removeThread,
  restoreThread,
  threadGroups,
  toggleContext,
  transcript,
} from "../src/blocks/data/assistant-model.ts";
import {
  accountNotes,
  lostTotal,
  rankedPlans,
  receiptProfile,
  reportAnswer,
  runAnswer,
  structuredProfile,
  subscriptions,
} from "../src/blocks/data/assistant-workspace-model.ts";
import {
  articles,
  documentationAnswer,
  docsProfile,
  retryQuestion,
} from "../src/blocks/data/assistant-docs-model.ts";

test("Report totals, interview counts and ranking agree with the attached sample", () => {
  assert.equal(
    subscriptions.reduce((n, row) => n + row.accounts, 0),
    12480,
  );
  assert.equal(lostTotal, 486);
  assert.deepEqual(
    rankedPlans.map((row) => row.lost),
    [306, 126, 48, 6],
  );
  assert.equal(
    accountNotes.reduce((n, [, count]) => n + count, 0),
    18,
  );
  const meta = { contextIds: ["retention", "research"] };
  const answer = reportAnswer("rank cancellations", meta);
  assert.equal(answer.view, "table");
  assert.match(answer.text, /306 of the 486/);
  assert.notEqual(answer.text, reportAnswer("rank cancellations", meta, 1).text);
  assert.deepEqual(reportAnswer("compare interviews", meta).read, ["research", "retention"]);
  const missing = reportAnswer("compare interviews", {
    contextIds: toggleContext(meta.contextIds, "research"),
  });
  assert.deepEqual(missing.read, []);
  assert.equal(missing.view, "missing");
  assert.match(missing.text, /onboarding-notes\.md/);
  assert.deepEqual(meta.contextIds, ["retention", "research"]);
});

test("Each local run reads only the enabled service, events and guide needed for that answer", () => {
  for (const [prompt, view, read] of [
    ["Show the patch", "patch", ["billing"]],
    ["Check the backlog", "metrics", ["events", "docs"]],
    ["Replay one event", "trace", ["events"]],
    ["Inspect delivery", "trace", ["billing", "events"]],
  ]) {
    const answer = runAnswer(prompt, { contextIds: read });
    assert.equal(answer.view, view);
    assert.deepEqual(answer.read, read);
    const other = runAnswer(prompt, { contextIds: ["other", ...read.slice(1)] });
    assert.equal(other.view, "missing");
    assert.deepEqual(other.read, []);
  }
  assert.equal(runAnswer("Inspect delivery", { contextIds: [] }).view, "missing");
});

test("Search groups pinned items once and matches the revealed part of a reply", () => {
  const state = initialAssistant(structuredProfile);
  const groups = threadGroups(state.threads, "All", " ");
  const ordered = groups.flatMap((group) => group.entries.map((item) => item.id));
  assert.equal(new Set(ordered).size, state.threads.length);
  assert.equal(ordered.length, state.threads.length);
  assert.deepEqual(
    groups[0].entries.map((item) => item.id),
    ["by-plan", "delivery"],
  );
  assert.equal(threadGroups(state.threads, "Today", "486")[0].entries[0].id, "by-plan");
  assert.deepEqual(threadGroups(state.threads, "Earlier", "486"), []);
  const partial = structuredClone(state.threads[0]);
  partial.turns[1].revealed = 2;
  assert.deepEqual(threadGroups([partial], "All", "486"), []);
});

test("A restored run keeps its partial answer stopped without replacing a newer selection", () => {
  const state = initialAssistant(receiptProfile);
  const current = state.threads.find((t) => t.id === state.activeId);
  const turn = current.turns.at(-1);
  turn.status = "streaming";
  turn.revealed = 8;
  const { state: removed, removed: undo } = removeThread(state, current.id);
  assert.equal(removed.activeId, "new");
  assert.equal(undo.thread.turns.at(-1).status, "stopped");
  assert.match(transcript(undo.thread), /\[Stopped\]$/);
  assert.ok(transcript(undo.thread).includes(turn.body.slice(0, 8)));
  assert.ok(!transcript(undo.thread).includes(turn.body));
  assert.equal(turn.status, "streaming");
  const restored = restoreThread(removed, undo);
  assert.equal(restored.activeId, current.id);
  assert.deepEqual(
    restored.threads.map((t) => t.id),
    state.threads.map((t) => t.id),
  );
  assert.equal(restoreThread(restored, undo), restored);
  assert.equal(removeThread(state, "missing").state, state);
  const changed = { ...removed, activeId: removed.threads[0].id };
  assert.equal(restoreThread(changed, undo).activeId, changed.activeId);
});

test("Documentation answers cite existing topics and every offered follow-up has a real answer", () => {
  const initial = initialAssistant(docsProfile);
  const answer = documentationAnswer(retryQuestion);
  assert.equal(initial.threads[0].turns.at(-1).body, answer.text);
  assert.match(answer.text, /ten seconds/);
  assert.notEqual(documentationAnswer(retryQuestion, 1).text, answer.text);
  for (const question of [retryQuestion, "replay", "signature", "backoff"]) {
    const plan = documentationAnswer(question);
    assert.ok(plan.read.length);
    for (const id of plan.read)
      assert.ok(
        articles.some((entry) => entry.id === id),
        id,
      );
    for (const next of plan.followups)
      assert.equal(documentationAnswer(next).view, "instructions", next);
  }
  assert.equal(documentationAnswer("Invoice total").view, "missing");
});
