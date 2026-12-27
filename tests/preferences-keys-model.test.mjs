import test from "node:test";
import assert from "node:assert/strict";
import { keyValue } from "../src/blocks/application/editor-keys-model.ts";
import {
  originalKeys,
  developerKeyIssue,
  newDeveloperKey,
  previewKey,
  updateDeveloperKeys,
} from "../src/blocks/application/preferences-keys-model.ts";
import { languages, sampleFor, topics } from "../src/blocks/application/preferences-keys-data.ts";

test("demo-only secret and publishable keys have unique names, masked previews and local domains", () => {
  const draft = { name: "  Checkout worker  ", type: "Publishable" };
  assert.equal(developerKeyIssue(draft, originalKeys), "");
  assert.match(developerKeyIssue({ ...draft, name: "  web checkout " }, originalKeys), /unique/);
  assert.match(developerKeyIssue({ ...draft, name: "   " }, originalKeys), /name/);
  const example = newDeveloperKey(draft, 6);
  assert.equal(example.name, "Checkout worker");
  assert.equal(example.kind, "publishable");
  assert.deepEqual(example.domains, ["app.birch.example"]);
  assert.equal(newDeveloperKey({ ...draft, type: "Secret" }, 7).domains.length, 0);
  for (const row of [...originalKeys, example]) {
    assert.match(keyValue(row), /^demo_/);
    assert.ok(!previewKey(row).includes(keyValue(row)));
    assert.ok(previewKey(row).includes("…"));
  }
});

test("roll handles both key kinds, revoke keeps the record and only revoked rows can be deleted", () => {
  const initial = structuredClone(originalKeys);
  assert.equal(updateDeveloperKeys(originalKeys, 2, "Delete Key"), originalKeys);
  for (const id of [1, 2]) {
    const rolled = updateDeveloperKeys(originalKeys, id, "Roll Key");
    assert.notEqual(previewKey(rolled[id - 1]), previewKey(originalKeys[id - 1]));
    assert.equal(rolled[id - 1].revision, 2);
    const revoked = updateDeveloperKeys(rolled, id, "Revoke Key");
    assert.equal(revoked.length, 5);
    assert.equal(revoked[id - 1].revoked, "today");
    assert.equal(updateDeveloperKeys(revoked, id, "Roll Key"), revoked);
    const remaining = updateDeveloperKeys(revoked, id, "Delete Key");
    assert.equal(remaining.length, 4);
    assert.ok(remaining.every((row) => row.id !== id));
  }
  assert.deepEqual(originalKeys, initial);
});

test("the three SDK topics offer fifteen separate samples without copying demo table values", () => {
  const examples = languages.flatMap((language) =>
    topics.map((topic) => sampleFor(language, topic)),
  );
  assert.equal(new Set(examples.map((item) => item.code)).size, 15);
  assert.equal(new Set(examples.map((item) => item.filename)).size, 15);
  for (const example of examples) {
    assert.match(example.code, /demo_server_example/);
    assert.ok(originalKeys.every((row) => !example.code.includes(keyValue(row))));
  }
});
