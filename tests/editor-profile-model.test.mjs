import test from "node:test";
import assert from "node:assert/strict";
import {
  completion,
  initialProfile,
  profileErrors,
  slots,
} from "../src/blocks/application/editor-profile-model.ts";

test("Profile completion reflects valid fields and a local profile photo", () => {
  const initial = initialProfile();
  assert.deepEqual(profileErrors(initial), {});
  assert.equal(completion(initial, false), 84);
  assert.equal(completion(initial, true), 100);
  assert.equal(completion({ ...initial, name: "  ", specialties: [], phone: "abc" }, true), 64);
  assert.ok(profileErrors({ ...initial, name: "   " }).name);
  assert.ok(profileErrors({ ...initial, phone: "invalid7" }).phone);
  assert.equal(profileErrors({ ...initial, phone: "+44 (20) 5555-0123" }).phone, undefined);
});

test("Availability has the free calendar's half-hour cadence and blocks taken slots", () => {
  const initial = initialProfile();
  assert.equal(slots.length, 18);
  assert.equal(slots[0].time, "09:00");
  assert.equal(slots.at(-1).time, "17:30");
  assert.ok(profileErrors({ ...initial, birth: new Date(2999, 0, 1) }).birth);
  assert.ok(profileErrors({ ...initial, date: initial.birth }).date);
  assert.ok(profileErrors({ ...initial, time: "10:05" }).date);
  for (const { time, available } of slots) {
    assert.equal(!profileErrors({ ...initial, time }).date, available);
  }
});
