import assert from "node:assert/strict";
import { test } from "node:test";
import {
  filterGuides,
  filterShortcuts,
  guides,
  shortcuts,
} from "../src/blocks/application/sheet-help-model.ts";

test("guide search includes steps and sections, with stable keys and an accurate checklist", () => {
  assert.equal(new Set(guides.map((item) => item.id)).size, 6);
  assert.deepEqual(
    filterGuides("  CSV duplicate  ").map((item) => item.id),
    ["import"],
  );
  assert.deepEqual(
    filterGuides("GETTING STARTED").map((item) => item.id),
    ["launch", "import", "rules"],
  );
  const checklist = guides.find((item) => item.id === "launch");
  assert.equal(checklist.badge, `${checklist.steps.length} steps`);
  assert.deepEqual(filterGuides("unlisted"), []);
});

test("the keyboard reference distinguishes chords and sequences and supports key aliases", () => {
  const select = (query) => filterShortcuts(query).flatMap((section) => section.commands);
  assert.equal(shortcuts.length, 5);
  assert.equal(select("").length, 24);
  assert.equal(select("Triage").length, 5);
  assert.deepEqual(select("ctrl + enter"), select("⌃↵"));
  assert.deepEqual(select("⌘K")[0].keys, [["Cmd", "K"]]);
  assert.deepEqual(select("G then P")[0].keys, [["G"], ["P"]]);
  assert.deepEqual(select("switch workspace")[0].keys, [["O"], ["W"]]);
  assert.equal(select("missing command").length, 0);
});
