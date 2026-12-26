import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { blockFamily } from "../src/lib/source-files.ts";

test("per-family block sources preserve every reachable file on both foundations", async (t) => {
  const root = new URL("../", import.meta.url);
  const server = await createServer({
    configFile: false,
    root: fileURLToPath(root),
    resolve: { alias: { "@": fileURLToPath(new URL("src", root)) } },
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, watch: null, ws: false },
  });
  t.after(() => server.close());

  const { loadBlockSources, blockFiles } = await server.ssrLoadModule("/src/lib/source.ts");
  const { defaultTheme } = await server.ssrLoadModule("/src/components/site/preview-theme.ts");
  const blocks = JSON.parse(readFileSync(new URL("src/data/catalog.json", root), "utf8")).flatMap(
    (category) => category.blocks,
  );
  const all = Object.fromEntries(
    globSync("src/**/*.{ts,tsx,css,txt}", { cwd: root }).map((path) => [
      "/" + path,
      readFileSync(new URL(path, root), "utf8"),
    ]),
  );
  const families = ["application", "commerce", "data"];
  // All variants enter through their family index. Test its full graph, then
  // check the selector and request identity for every catalog entry.
  const requests = new Map();
  for (const family of families) {
    const first = blocks.find((block) => blockFamily(block) === family);
    assert.ok(first);
    const request = loadBlockSources(first);
    requests.set(family, request);
    const raw = await request;
    for (const other of families) {
      assert.equal(Object.hasOwn(raw, `/src/blocks/${other}/index.tsx`), other === family);
    }
    for (const primitive of ["base", "radix"]) {
      const theme = { ...defaultTheme, primitive, mode: "dark", style: "sera" };
      const actual = blockFiles(first, raw, theme, true);
      const expected = blockFiles(first, all, theme, true);
      assert.deepEqual(Object.keys(actual), Object.keys(expected), family + " " + primitive);
      for (const [path, contents] of Object.entries(expected)) {
        assert.equal(actual[path], contents, family + " " + primitive + " " + path);
      }
    }
  }
  for (const block of blocks) {
    assert.equal(loadBlockSources(block), requests.get(blockFamily(block)), block.id);
  }
});
