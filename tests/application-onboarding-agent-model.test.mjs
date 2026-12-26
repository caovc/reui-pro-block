import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assistants,
  previewFor,
  sampleChecklist,
  updateChecklist,
} from "../src/blocks/application/onboarding-agent-model.ts";
import { advanceSetup, startSetup } from "../src/blocks/application/onboarding-model.ts";

test("Both eight-step onboarding flows reach the chosen agent before local completion", () => {
  for (const variant of [6, 8]) {
    let state = startSetup(variant);
    assert.equal(state.values.agent, "codex");
    for (let step = 1; step <= 6; step++) state = advanceSetup(variant, state);
    assert.equal(state.step, 7);
    const unselected = { ...state, values: { ...state.values, agent: "" } };
    assert.equal(advanceSetup(variant, unselected, true).step, 7);
    const selected = { ...state, values: { ...state.values, agent: "opencode" } };
    const instructions = advanceSetup(variant, selected);
    assert.equal(instructions.step, 8);
    assert.equal(previewFor(instructions.values.agent).name, "OpenCode");
    assert.equal(advanceSetup(variant, instructions).done, true);
    assert.equal(startSetup(variant).step, 1);
  }
});

test("Only a fixed local demo slug reaches each clipboard example", () => {
  assert.equal(assistants.length, 6);
  const examples = new Set();
  for (const { id, name } of assistants) {
    const preview = previewFor(id);
    assert.equal(preview.name, name);
    assert.equal(preview.key, "demo-" + id);
    assert.equal(preview.setup[0].example, "");
    for (const { example } of preview.setup.slice(1)) {
      assert.match(example, /^# [a-zA-Z0-9 =_-]+$/);
      assert.ok(example.endsWith(id));
      examples.add(example);
    }
  }
  assert.equal(examples.size, assistants.length * 2);
  assert.deepEqual(previewFor("Unlisted member input"), previewFor("codex"));
});

test("Each agent keeps a separate checklist through collapses, reviews and corrections", () => {
  const start = sampleChecklist();
  const done = updateChecklist({}, "codex", { item: 2, checked: true });
  assert.equal(done.codex.checked.every(Boolean), true);
  const viewed = updateChecklist(done, "opencode", { open: 0 });
  const closed = updateChecklist(viewed, "opencode", { open: null });
  const corrected = updateChecklist(closed, "codex", { item: 1, checked: false });
  assert.deepEqual(corrected.codex.checked, [true, false, true]);
  assert.equal(viewed.opencode.open, 0);
  assert.equal(corrected.opencode.open, null);
  assert.equal(corrected.codex.open, 2);
  assert.deepEqual(corrected.opencode.checked, [true, true, false]);
  assert.deepEqual(done.codex.checked, [true, true, true]);
  assert.deepEqual(start, sampleChecklist());
});
