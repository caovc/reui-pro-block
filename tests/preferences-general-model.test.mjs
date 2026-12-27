import assert from "node:assert/strict";
import test from "node:test";
import { readOriginList } from "../src/blocks/application/preferences-general-model.ts";
import { workspaceOrigin } from "../src/templates/workflow/lucent-preferences-data.ts";

test("A local origin list deduplicates the same address across columns and lines", () => {
  assert.deepEqual(
    readOriginList(
      '\uFEFF"https://EXAMPLE.test:443", http://localhost:4173\r\n\nhttps://example.test/',
    ),
    ["https://example.test", "http://localhost:4173"],
  );
  assert.equal(workspaceOrigin("https://[::1]:4173/"), "https://[::1]:4173");
});
test("The origin form and file importer both reject credentials, unsupported schemes and non-origin paths", () => {
  for (const input of [
    "https://person@example.test",
    "https://example.test/path",
    "https:example.test",
    "file:///home",
    "https://example.test#",
    "http://example.test?name=demo",
    "https://example.test/../",
  ]) {
    assert.equal(workspaceOrigin(input), null, input);
    assert.throws(() => readOriginList("https://good.example\n" + input), /line 2/);
  }
  assert.throws(() => readOriginList(" \n"), /No origins/);
});
