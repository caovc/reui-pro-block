import test from "node:test";
import assert from "node:assert/strict";
import {
  initialPrompts,
  promptInTab,
  reviewPrompt,
  promptExport,
  stagePercent,
} from "../src/blocks/data/ops-prompts-model.ts";
import {
  createSpend,
  initialTokenDraft,
  initialSpend,
  tokenExport,
} from "../src/blocks/data/ops-spend-model.ts";

test("Review transitions update the right queue, card progress and export without rewriting history", () => {
  const initial = initialPrompts();
  const first = initial[0];
  assert.equal(new Set(initial.map((item) => item.id)).size, 14);
  assert.ok(promptInTab(first, "Review"));
  assert.ok(promptInTab(first, "My queue"));
  const ready = reviewPrompt(initial, first.id, "Ready");
  assert.ok(!promptInTab(ready[0], "Review"));
  assert.equal(stagePercent(ready[0].status), 82);
  assert.equal(promptExport(ready[0]).Status, "Ready");
  assert.deepEqual(initial[0].history, []);
  assert.equal(ready[1], initial[1]);
  const stale = reviewPrompt(ready, first.id, "Stale")[0];
  assert.ok(promptInTab(stale, "Stale"));
  assert.ok(promptInTab(stale, "Activity"));
  assert.deepEqual(stale.history, ["Review required → Ready", "Ready → Stale"]);
  assert.deepEqual(reviewPrompt([stale], first.id, "Stale")[0], stale);
});

test("Token entries use integer cents and distinct input and output rates", () => {
  const rows = initialSpend();
  const first = createSpend(rows, { ...initialTokenDraft, input: "1000", output: "1000" });
  assert.equal(first.cents, 740);
  const entry = createSpend([first, ...rows], initialTokenDraft);
  assert.notEqual(first.id, entry.id);
  assert.ok(!rows.some((row) => row.id === first.id));
  assert.equal(tokenExport(first).USD, "7.40");
  assert.equal(tokenExport(rows[0]).Provider, "Beacon Reasoning");
  assert.equal(tokenExport(rows[0]).Prompt, "Retention Health Brief");
  assert.equal(tokenExport(rows[0]).Input, 11420000);
  assert.equal(rows.length, 8);
});

test("Token validation rejects empty totals, fractions, huge or malformed counts and unknown lookups", () => {
  const rows = initialSpend();
  for (const override of [
    { input: "0", output: "0" },
    { input: "" },
    { input: "2.5" },
    { input: "-1" },
    { output: "9999999999" },
    { output: "1e3" },
    { provider: "unknown" },
    { prompt: "" },
    { budget: "?" },
  ]) {
    assert.equal(typeof createSpend(rows, { ...initialTokenDraft, ...override }), "string");
  }
  assert.equal(rows.length, 8);
});
