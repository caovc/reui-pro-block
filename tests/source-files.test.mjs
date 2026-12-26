import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { assembleBlockFiles } from "../src/lib/source-files.ts";

const catalog = JSON.parse(readFileSync("src/data/catalog.json", "utf8"));
const raw = Object.fromEntries(
  globSync("src/**/*.{ts,tsx,css}").map((path) => [`/${path}`, readFileSync(path, "utf8")]),
);

test("every catalog block opens a reachable, complete implementation instead of a usage stub", () => {
  for (const category of catalog) {
    for (const block of category.blocks) {
      const files = assembleBlockFiles(block, raw);
      const main = Object.keys(files)[0];
      assert.match(main, /^src\/blocks\/.+\.tsx$/, block.id);
      assert.doesNotMatch(main, /\/index\.tsx$/, block.id);
      assert.equal(files[main], raw[`/${main}`], `${block.id}: original implementation content`);
      assert.ok(files[main].length > 1000, `${block.id}: implementation must not be a router stub`);
      assert.ok(files[`${block.id}.tsx`].includes("export default function Example"));
      assert.ok(files["src/theme.css"]);
    }
  }
});

test("representative blocks expose their actual variant module and retain supporting files", () => {
  const cases = {
    "app-shell-1": "application/shells/standard",
    "app-shell-33": "application/shells/fleet-center",
    "auth-20": "application/auth-centered",
    "chart-42": "data/bar-slo-sync",
    "ai-chat-9": "data/branching-chat",
    "checkout-3": "commerce/checkout-specialized",
  };
  for (const [id, module] of Object.entries(cases)) {
    const block = catalog.flatMap((category) => category.blocks).find((block) => block.id === id);
    assert.ok(block, id);
    const files = assembleBlockFiles(block, raw);
    assert.equal(Object.keys(files)[0], `src/blocks/${module}.tsx`);
    assert.ok(Object.keys(files).some((path) => path.startsWith("src/components/")));
  }
});

test("specialized account and technical panels open their body and retain the form shell", () => {
  const panelIds = {
    "account-admin": ["profile-2"],
    account: ["profile-4"],
    "account-referrals": ["profile-6"],
    "account-capture": ["profile-7"],
    "account-capabilities": ["settings-5"],
    "sheet-project": ["sheet-1"],
    "sheet-help": ["sheet-2", "sheet-3"],
    "sheet-chat": ["sheet-4", "sheet-10"],
    "sheet-comments": ["sheet-5"],
    "sheet-view": ["sheet-6"],
    "sheet-notifications": ["sheet-7"],
    "sheet-relay": ["sheet-8"],
    "sheet-ticket": ["sheet-9"],
    "sheet-metric": ["sheet-11"],
    "technical-cron": ["sheet-12", "sheet-13"],
    "technical-audit": ["sheet-14"],
    "technical-deploy": ["sheet-15", "sheet-16"],
    "technical-firewall": ["sheet-17", "sheet-18", "sheet-19"],
    "technical-slo": ["sheet-20", "sheet-21"],
    "technical-data": ["sheet-22", "sheet-23", "sheet-24"],
  };
  const blocks = catalog.flatMap((category) => category.blocks);
  const forms = "src/blocks/application/forms.tsx";
  for (const [module, ids] of Object.entries(panelIds)) {
    const panel = `src/blocks/application/${module}.tsx`;
    for (const id of ids) {
      const block = blocks.find((entry) => entry.id === id);
      assert.ok(block, id);
      const files = assembleBlockFiles(block, raw);
      assert.equal(Object.keys(files)[0], panel, id);
      assert.equal(files[panel], raw[`/${panel}`], id);
      assert.equal(files[forms], raw[`/${forms}`], id);
      if (id.startsWith("sheet-")) {
        const shell = "src/blocks/application/sheets.tsx";
        assert.ok(files[shell], id);
        assert.equal(files[shell], raw[`/${shell}`], id);
      }
      if (module.startsWith("technical-")) {
        const helpers = module === "technical-audit" ? "events" : "model";
        for (const name of [`${module}-${helpers}.ts`, "technical-inspector.tsx"]) {
          const path = `src/blocks/application/${name}`;
          assert.ok(files[path], `${id} should include ${name}`);
          assert.equal(files[path], raw[`/${path}`], id);
        }
      }
      assert.equal(
        files["src/blocks/application/form-panel.ts"],
        raw["/src/blocks/application/form-panel.ts"],
        id,
      );
    }
  }
  for (const id of ["profile-3", "settings-4"]) {
    const block = blocks.find((entry) => entry.id === id);
    assert.ok(block, id);
    assert.equal(Object.keys(assembleBlockFiles(block, raw))[0], forms, id);
  }
});

test("every wizard and onboarding variant opens the matching flow and includes its local controls", () => {
  const modules = {
    "wizard-billing": ["wizard-1"],
    "wizard-vendor": ["wizard-2"],
    "wizard-invoice": ["wizard-3"],
    "wizard-upgrade": ["wizard-4"],
    "wizard-invites": ["wizard-5"],
    "wizard-product": ["wizard-6"],
    "wizard-transfer": ["wizard-7"],
    "onboarding-showcase": ["onboarding-1", "onboarding-7", "onboarding-9"],
    "onboarding-sidebar": ["onboarding-2", "onboarding-3"],
    "onboarding-progress": ["onboarding-4"],
    "onboarding-modal": ["onboarding-5"],
    "onboarding-agent": ["onboarding-6"],
    "onboarding-terminal": ["onboarding-8"],
  };
  const shared = [
    "src/blocks/application/form-flow.tsx",
    "src/blocks/application/form-flow-entries.ts",
  ];
  const flows = catalog
    .flatMap((group) => group.blocks)
    .filter(
      (block) => block.group === "application" && ["wizard", "onboarding"].includes(block.category),
    );
  assert.deepEqual(flows.map((block) => block.id).sort(), Object.values(modules).flat().sort());
  for (const block of flows) {
    const module = Object.keys(modules).find((key) => modules[key].includes(block.id));
    const panel = "src/blocks/application/" + module + ".tsx";
    const result = assembleBlockFiles(block, raw);
    assert.equal(Object.keys(result)[0], panel, block.id);
    const model = module.startsWith("wizard") ? module + "-model.ts" : "onboarding-model.ts";
    for (const path of [panel, ...shared, "src/blocks/application/" + model]) {
      assert.ok(result[path], path);
      assert.equal(result[path], raw["/" + path], path);
    }
  }
});
