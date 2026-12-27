import { test } from "node:test";
import assert from "node:assert/strict";
import {
  firstCallDay,
  lastCallDay,
  callSlots,
  monthOpening,
  validCall,
} from "../src/blocks/commerce/invite-model.ts";
import {
  services,
  filterServices,
  changesPending,
  tilePosition,
  toggleService,
} from "../src/blocks/commerce/invite-tool-model.ts";

test("call dates use inclusive civil-day limits including the local DST transition", () => {
  assert.deepEqual(callSlots(new Date(2027, 2, 7, 23, 59)), []);
  assert.deepEqual(callSlots(firstCallDay), ["09:00", "13:00", "16:00"]);
  assert.deepEqual(callSlots(new Date(2027, 2, 12, 21)), ["09:00", "11:00"]);
  assert.deepEqual(callSlots(new Date(2027, 2, 13)), []);
  assert.deepEqual(callSlots(new Date(2027, 2, 14)), []);
  assert.deepEqual(callSlots(new Date(2027, 2, 15)), callSlots(firstCallDay));
  assert.deepEqual(callSlots(new Date(2027, 3, 12, 23, 59)), callSlots(lastCallDay));
  assert.deepEqual(callSlots(new Date(2027, 3, 13)), []);
  assert.deepEqual(callSlots(new Date(NaN)), []);
});

test("month jumps land on the first available day and reject stale slots", () => {
  assert.deepEqual(monthOpening(new Date(2027, 2, 21)), firstCallDay);
  const april = monthOpening(new Date(2027, 3, 10));
  assert.deepEqual(april, new Date(2027, 3, 1));
  assert.equal(monthOpening(new Date(2027, 4, 1)), null);
  assert.equal(monthOpening(new Date(NaN)), null);
  assert.equal(validCall({ day: firstCallDay, time: "13:00" }), true);
  assert.equal(validCall({ day: april, time: "13:00" }), false);
  assert.equal(validCall({ day: april, time: "14:00" }), true);
  assert.equal(validCall({ day: new Date(2027, 3, 3), time: "14:00" }), false);
});

test("the projected stack stays on the floor and paints front tiles last", () => {
  assert.equal(services.length, 11);
  assert.equal(new Set(services.map((item) => item.name)).size, 11);
  let previous = -1;
  let previousColumn = -1;
  for (const service of services) {
    const { x, y } = tilePosition(service);
    assert.ok(x >= 41 && x <= 624 - 41);
    assert.ok(y >= 24 && y <= 340 - 56);
    if (service.row === 2 && service.column === 4) {
      // OpenAI and Replit share the same row, ordered from left to right.
      assert.equal(y, previous);
      assert.ok(x > previousColumn);
    } else assert.ok(y > previous);
    assert.equal((service.column + service.row) % 2 === 0, true);
    previous = y;
    previousColumn = x;
  }
});

test("local integrations retain off-screen choices and ignore reordering", () => {
  assert.deepEqual(
    filterServices("  gITHub ").map((item) => item.name),
    ["GitHub"],
  );
  assert.deepEqual(
    filterServices("cache").map((item) => item.name),
    ["Redis"],
  );
  assert.deepEqual(filterServices("   "), services);
  assert.deepEqual(filterServices("not-an-integration"), []);
  const active = Object.freeze(["Slack", "Redis"]);
  const fresh = toggleService(active, "GitHub");
  assert.deepEqual(fresh, ["Slack", "Redis", "GitHub"]);
  assert.equal(changesPending(active, fresh), true);
  assert.equal(changesPending(active, ["Redis", "Slack"]), false);
  assert.equal(changesPending(active, ["Slack", "Discord"]), true);
  assert.deepEqual(toggleService(fresh, "GitHub"), active);
  assert.equal(changesPending(active, []), true);
});
