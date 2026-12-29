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
    globSync(
      [
        "src/**/*.{ts,tsx,css,txt}",
        "src/templates/collaboration/drive-settings-free/bricklane-logo.svg",
      ],
      { cwd: root },
    ).map((path) => ["/" + path, readFileSync(new URL(path, root), "utf8")]),
  );
  const families = ["application", "commerce", "data"];
  // Test full family graphs and scoped category entry points separately, then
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
  // A standalone download uses the same component as the live catalog.
  // Compare both primitives with an independent, unfiltered source inventory
  // to catch helpers missing from a production glob as well as a wrong import.
  const entries = {
    form: ["editors", "EditorBlock"],
    stats: ["metrics", "StatsBlock"],
    list: ["lists", "ListBlock"],
    dashboard: ["dashboards", "DashboardBlock"],
    "kanban-board": ["planning", "PlanningBlock"],
    timeline: ["planning", "PlanningBlock"],
    "event-calendar": ["planning", "PlanningBlock"],
    schedule: ["schedule", "ScheduleBlock"],
    settings: ["forms", "SettingsBlock", true],
    profile: ["forms", "SettingsBlock", true],
    sheet: ["sheets", "SheetBlock", true],
    wizard: ["form-flow", "FormFlow"],
    onboarding: ["form-flow", "FormFlow"],
  };
  const inventory = await requests.get("application");
  const router = inventory["/src/blocks/application/index.tsx"];
  for (const [category, [module, component, named]] of Object.entries(entries)) {
    const sample = blocks.find(
      (block) => block.group === "application" && block.category === category,
    );
    assert.ok(sample, category);
    const importLine = router.split("\n").find((line) => line.includes('from "./' + module + '"'));
    assert.ok(importLine?.includes(component), category);
    const branch = router.split('case "' + category + '":')[1]?.split("return ")[1];
    assert.ok(branch?.startsWith("<" + component + " block={block}"), category);
    const binding = named ? "{ " + component + " as ApplicationBlock }" : "ApplicationBlock";
    for (const primitive of ["base", "radix"]) {
      const theme = { ...defaultTheme, primitive, mode: "dark", style: "sera" };
      const actual = blockFiles(sample, inventory, theme, true);
      const expected = blockFiles(sample, all, theme, true);
      assert.deepEqual(Object.keys(actual), Object.keys(expected), category + " " + primitive);
      for (const [path, text] of Object.entries(expected)) {
        assert.equal(actual[path], text, category + " " + primitive + " " + path);
      }
      const example = actual[sample.id + ".tsx"];
      assert.ok(
        example.includes("import " + binding + " from '@/blocks/application/" + module + "';"),
        category,
      );
      assert.ok(example.includes("import '@/blocks/reference.css';"), category);
      assert.ok(actual["src/blocks/reference.css"], category);
      assert.ok(actual["src/blocks/application/" + module + ".tsx"], category);
      assert.ok(!actual["src/blocks/application/index.tsx"], category);
      assert.ok(!actual["src/blocks/application/whiteboard.tsx"], category);
      if (["sheet", "wizard", "onboarding"].includes(category)) {
        for (const name of ["forms.tsx", "form-panel.ts"]) {
          assert.ok(actual["src/blocks/application/" + name], category + " missing " + name);
        }
      }
    }
  }
  const categoryEntries = [
    ["ai-chat-8", "data", "assistants", "{ ChatBlock as DataBlock }"],
    ["filter-sidebar-1", "commerce", "facets", "CommerceBlock"],
    ["solution-crm-3", "data", "solutions", "{ SolutionBlock as DataBlock }"],
    ["blog-1", "commerce", "marketing", "CommerceBlock"],
  ];
  for (const [id, family, module, binding] of categoryEntries) {
    const block = blocks.find((item) => item.id === id);
    assert.equal(blockFamily(block), family);
    const raw = await requests.get(family);
    const path = "src/blocks/" + family + "/";
    for (const primitive of ["base", "radix"]) {
      const theme = { ...defaultTheme, primitive, mode: "dark", style: "sera" };
      const files = blockFiles(block, raw, theme, true);
      assert.deepEqual(files, blockFiles(block, all, theme, true), id + " " + primitive);
      assert.ok(
        files[block.id + ".tsx"].includes(
          "import " + binding + " from '@/blocks/" + family + "/" + module + "';",
        ),
        id,
      );
      assert.equal(files[path + module + ".tsx"], raw["/" + path + module + ".tsx"]);
      assert.ok(files["src/blocks/reference.css"]);
      assert.ok(!files[path + "index.tsx"]);
    }
  }
  for (const block of blocks) {
    assert.equal(loadBlockSources(block), requests.get(blockFamily(block)), block.id);
  }
});
