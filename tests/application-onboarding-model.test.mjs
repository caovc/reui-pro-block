import assert from "node:assert/strict";
import { test } from "node:test";
import {
  advanceSetup,
  canVisit,
  checkSetup,
  hasSkip,
  setupSteps,
  startSetup,
} from "../src/blocks/application/onboarding-model.ts";

test("All nine onboarding entries reach their own completion state with independent sample answers", () => {
  for (let variant = 1; variant <= 9; variant++) {
    const steps = setupSteps(variant);
    assert.equal(steps.length, variant === 6 || variant === 8 ? 8 : 6);
    assert.deepEqual(
      steps.filter((step) => step.optional).map((step) => step.id),
      ["source", "invites"],
    );
    let state = startSetup(variant);
    for (const [index, step] of steps.entries()) {
      assert.equal(state.step, index + 1, step.label);
      assert.equal(state.done, false);
      state = advanceSetup(variant, state);
    }
    assert.equal(state.done, true);
    assert.equal(advanceSetup(variant, state), state);
    state.values.invites.push("sample@example.org");
    assert.equal(startSetup(variant).values.invites.length, 2);
  }
});

test("Skipping optional answers clears them and cannot evade a required field", () => {
  const state = startSetup(8);
  const source = { ...state, step: 3, values: { ...state.values, source: "Podcast" } };
  assert.equal(advanceSetup(8, source, true).values.source, "");
  const invites = advanceSetup(8, { ...state, step: 6 }, true);
  assert.deepEqual(invites.values.invites, [""]);
  assert.deepEqual(invites.values.inviteRoles, ["Member"]);
  for (const [step, patch] of [
    [2, { role: "" }],
    [4, { workspaceUrl: "two--words" }],
    [5, { goals: [] }],
    [7, { agent: "" }],
  ]) {
    const edit = { ...state, step, values: { ...state.values, ...patch } };
    assert.equal(hasSkip(8, step), true);
    assert.equal(advanceSetup(8, edit, true).step, step);
    assert.equal(advanceSetup(8, edit, true).attempted, true);
  }
});

test("Only the onboarding dialog permits forward jumps before finishing, with final revalidation", () => {
  for (let variant = 1; variant <= 9; variant++) {
    assert.equal(canVisit(variant, 1, 6), variant === 5);
    assert.equal(canVisit(variant, 1, 0), false);
    assert.equal(canVisit(variant, 1, 9, true), false);
    assert.equal(canVisit(variant, 5, 3), true);
    assert.equal(canVisit(variant, 1, 6, true), true);
  }
  const state = startSetup(5);
  const final = { ...state, step: 6, values: { ...state.values, name: " ", goals: [] } };
  assert.equal(advanceSetup(5, final).step, 1);
  assert.equal(advanceSetup(5, { ...final, values: { ...final.values, name: "Jordan" } }).step, 5);
  assert.equal(advanceSetup(5, final, true), final);
});

test("Blank invitation rows are optional, duplicates are case insensitive and workspace URLs stay local", () => {
  const { values } = startSetup();
  assert.equal(checkSetup("invites", { ...values, invites: ["", " "] }), undefined);
  assert.equal(
    checkSetup("invites", { ...values, invites: ["", "Ada@example.org", " ADA@example.org "] })
      .index,
    2,
  );
  assert.equal(checkSetup("invites", { ...values, invites: ["bad"] }).index, 0);
  for (const workspaceUrl of [
    "",
    "bad slug",
    "-leading",
    "trailing-",
    "a/b",
    "https://example.org",
  ]) {
    assert.equal(checkSetup("workspace", { ...values, workspaceUrl }).field, "workspaceUrl");
  }
  assert.equal(checkSetup("workspace", { ...values, workspaceUrl: "a-2-b" }), undefined);
});
