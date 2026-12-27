import assert from "node:assert/strict";
import test from "node:test";
import { initialTour, updateTour } from "../src/blocks/commerce/explainer-playback-model.ts";

function hold(state, reason, active, now) {
  return updateTour(state, { type: "pause", reason, active, now });
}

function start(count, dwell) {
  return hold(hold(initialTour({ count, dwell }), "hidden", false, 10), "motion", false, 20);
}

for (const [count, dwell] of [
  [4, 6000],
  [3, 5000],
]) {
  test("Tour waits for all " + dwell + "ms per tab and wraps once", () => {
    let state = start(count, dwell);
    for (let n = 1; n <= count; n++) {
      const now = 20 + n * dwell;
      assert.equal(updateTour(state, { type: "tick", now: now - 1 }), state);
      state = updateTour(state, { type: "tick", now });
      assert.equal(state.index, n % count);
    }
  });
}

test("Hover, focus, visibility and a modal retain the remaining time independently", () => {
  let state = hold(start(4, 6000), "pointer", true, 1520);
  for (const reason of ["focus", "dialog", "hidden"]) state = hold(state, reason, true, 2300);
  assert.equal(state.remaining, 4500);
  for (const reason of ["pointer", "dialog", "hidden"]) {
    state = hold(state, reason, false, 9000);
    assert.equal(state.deadline, null);
  }
  assert.equal(updateTour(state, { type: "tick", now: 20000 }), state);
  state = hold(state, "focus", false, 21000);
  assert.equal(state.deadline, 25500);
  assert.equal(updateTour(state, { type: "tick", now: 25500 }).index, 1);
});

test("Manual selection while paused resets the interval, invalid tabs are ignored", () => {
  const waiting = hold(start(3, 5000), "manual", true, 3000);
  const selected = updateTour(waiting, { type: "select", index: 2, now: 4100 });
  assert.equal(selected.index, 2);
  assert.equal(selected.deadline, null);
  for (const index of [-1, 3, 1.5, NaN])
    assert.equal(updateTour(selected, { type: "select", index, now: 4101 }), selected);
  const ready = hold(selected, "manual", false, 9000);
  assert.equal(ready.deadline, 14000);
  assert.equal(updateTour(ready, { type: "tick", now: 14000 }).index, 0);
});

test("Motion policy and a disabled timer leave navigation available", () => {
  for (const initial of [start(3, 0), start(1, 6000), hold(start(4, 6000), "motion", true, 1000)]) {
    assert.equal(initial.deadline, null);
    assert.equal(updateTour(initial, { type: "tick", now: 50000 }), initial);
    const index = initial.count - 1;
    assert.equal(updateTour(initial, { type: "select", index, now: 50001 }).index, index);
  }
});
