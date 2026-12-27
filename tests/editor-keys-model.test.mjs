import assert from "node:assert/strict";
import test from "node:test";
import {
  addedKey,
  applyKeyChange,
  defaultKeys,
  emptyKey,
  environmentText,
  keyPreview,
  keyValidation,
  keyValue,
  stacks,
} from "../src/blocks/application/editor-keys-model.ts";

test("Every stack exports a public example or masked placeholder and no server value", () => {
  for (const stack of stacks) {
    const settings = environmentText(stack, defaultKeys);
    for (const row of defaultKeys.filter((row) => row.kind !== "publishable")) {
      assert.ok(!settings.includes(keyValue(row)), stack);
      assert.notEqual(keyPreview(row), keyValue(row));
    }
    assert.match(settings, /https:\/\/api\.bricklane\.example\/v1/);
  }
  const browser = environmentText("React SPA", defaultKeys);
  assert.ok(!browser.includes("SECRET"));
  assert.ok(!browser.includes("WEBHOOK"));
  assert.match(browser, /^VITE_BRICKLANE_PUBLISHABLE_KEY=demo_publishable_production_001_v1/);
});

test("A draft needs a unique name, an owner and at least one scope", () => {
  const valid = { ...emptyKey(), name: "  Local worker  " };
  assert.equal(keyValidation(valid, defaultKeys), "");
  for (const change of [
    { name: " " },
    { name: "SERVER default " },
    { name: "a".repeat(49) },
    { owners: [] },
    { scopes: [] },
  ]) {
    assert.ok(keyValidation({ ...valid, ...change }, defaultKeys));
  }
  const row = addedKey(valid, 9);
  assert.equal(row.name, "Local worker");
  assert.equal(row.status, "Active");
  assert.deepEqual(row.owners, valid.owners);
  assert.deepEqual(row.scopes, valid.scopes);
});

test("Rotation changes only the selected demo and revocation removes its placeholder", () => {
  const before = defaultKeys[3];
  const rotated = applyKeyChange(defaultKeys, 4, "rotate");
  assert.notEqual(keyValue(before), keyValue(rotated[3]));
  assert.equal(rotated[3].status, "Restricted");
  assert.deepEqual(rotated.slice(0, 3), defaultKeys.slice(0, 3));
  const remaining = applyKeyChange(rotated, 4, "revoke");
  assert.equal(remaining.length, 3);
  assert.doesNotMatch(environmentText("Webhooks", remaining), /WEBHOOK_KEY/);
  assert.deepEqual(applyKeyChange(remaining, 1, "revoke"), remaining);
  assert.equal(defaultKeys[3].revision, 1);
});
