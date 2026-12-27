import assert from "node:assert/strict";
import test from "node:test";
import {
  changeConnection,
  consoleTilt,
  usageGeometry,
  usagePeriods,
} from "../src/blocks/commerce/launch-model.ts";

test("Usage chart fits its seven buttons and identifies the actual peak", () => {
  const bars = usageGeometry(usagePeriods);
  assert.equal(bars.length, 7);
  assert.deepEqual(
    bars.filter((bar) => bar.peak).map((bar) => bar.value),
    [90],
  );
  for (const [index, bar] of bars.entries()) {
    assert.ok(bar.left >= 0 && bar.left + 13.25 <= 100);
    assert.ok(bar.bottom >= 0 && bar.bottom + bar.height <= 100);
    assert.equal(bar.extrusion, bar.value * 2);
    if (index > 0) assert.ok(bars[index - 1].left + 13.25 < bar.left);
  }
  assert.deepEqual(usageGeometry([]), []);
});

test("Console clamps pointer rotation and centers safely when the viewport collapses", () => {
  assert.deepEqual(consoleTilt(100, 100, 200, 200), { x: 0, y: 0 });
  assert.deepEqual(consoleTilt(-30, 400, 200, 200), { x: -4, y: -5 });
  assert.deepEqual(consoleTilt(500, -20, 200, 200), { x: 4, y: 5 });
  assert.deepEqual(consoleTilt(3, 3, 0, 0), { x: 0, y: 0 });
});

test("Tile and switch update the same list without changing prior selections", () => {
  const original = Object.freeze(["Calendar"]);
  const connected = changeConnection(original, "Chat");
  assert.deepEqual(connected, ["Calendar", "Chat"]);
  const disconnected = changeConnection(connected, "Chat");
  assert.deepEqual(disconnected, original);
  assert.deepEqual(changeConnection(connected, "Calendar"), ["Chat"]);
  assert.deepEqual(connected, ["Calendar", "Chat"]);
});
