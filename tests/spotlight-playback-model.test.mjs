import { strict as assert } from "node:assert";
import test from "node:test";
import { initialTour, updateTour } from "../src/blocks/commerce/explainer-playback-model.ts";

function hold(state, reason, active, now) {
  return updateTour(state, { type: "pause", reason, active, now });
}

function registry() {
  const first = initialTour({ count: 6, dwell: 5000, lastDwell: 2000 });
  return hold(hold(first, "motion", false, 0), "hidden", false, 0);
}

test("The registry walkthrough holds the first five screens for 5 seconds, then docs for 2", () => {
  let state = registry();
  for (let page = 1; page <= 5; page++) {
    const now = page * 5000;
    assert.equal(updateTour(state, { type: "tick", now: now - 1 }), state);
    state = updateTour(state, { type: "tick", now });
    assert.equal(state.index, page);
  }
  assert.equal(state.remaining, 2000);
  assert.equal(updateTour(state, { type: "tick", now: 26999 }), state);
  const restart = updateTour(state, { type: "tick", now: 27000 });
  assert.equal(restart.index, 0);
  assert.equal(restart.deadline, 32000);
});

test("An explicit pause survives selection, dialog dismissal and leaving a focused tab", () => {
  let state = hold(registry(), "manual", true, 1200);
  state = hold(state, "focus", true, 1250);
  state = updateTour(state, { type: "select", index: 5, now: 1400 });
  assert.equal(state.remaining, 2000);
  state = hold(state, "dialog", true, 1600);
  state = hold(state, "focus", false, 1700);
  state = hold(state, "dialog", false, 5400);
  assert.equal(state.deadline, null);
  assert.equal(updateTour(state, { type: "tick", now: 21000 }), state);
  state = hold(state, "manual", false, 24000);
  assert.equal(state.deadline, 26000);
  state = hold(state, "pointer", true, 25400);
  assert.equal(state.remaining, 600);
  state = hold(state, "pointer", false, 25440);
  assert.equal(state.deadline, 26040);
  assert.equal(updateTour(state, { type: "tick", now: 26040 }).index, 0);
});
