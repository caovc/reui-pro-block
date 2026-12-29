import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { bundleAssetFilter } from "../src/lib/bundle-assets.ts";
import { assembleBlockFiles } from "../src/lib/source-files.ts";

const catalog = JSON.parse(readFileSync("src/data/catalog.json", "utf8"));
const raw = Object.fromEntries(
  globSync([
    "src/**/*.{ts,tsx,css}",
    "src/templates/collaboration/drive-settings-free/bricklane-logo.svg",
  ]).map((path) => [`/${path}`, readFileSync(path, "utf8")]),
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
  const panels = {
    "account-admin": [
      "account-admin-state.ts",
      "account-admin-fields.tsx",
      "account-admin-identity.tsx",
      "account-admin-members.tsx",
      "account-admin-notifications.tsx",
      "account-admin-integrations.tsx",
    ],
    "technical-data": [
      "technical-data-fields.tsx",
      "technical-data-datasets.tsx",
      "technical-data-overview.tsx",
      "technical-data-configuration.tsx",
      "technical-data-create.tsx",
    ],
  };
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
      for (const name of panels[module] ?? []) {
        const path = "src/blocks/application/" + name;
        assert.ok(files[path], id + " needs " + name);
        assert.equal(files[path], raw["/" + path], id);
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
  for (const [id, implementation] of [
    ["profile-3", "preferences-personal"],
    ["settings-4", "preferences-connections"],
  ]) {
    const block = blocks.find((entry) => entry.id === id);
    assert.ok(block, id);
    const files = assembleBlockFiles(block, raw);
    assert.equal(Object.keys(files)[0], "src/blocks/application/" + implementation + ".tsx", id);
    assert.equal(files[forms], raw["/" + forms], id);
    assert.ok(files[forms].includes("<PreferenceBlock block={block}"), id);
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

test("every planning entry starts with the displayed view and ships its dependencies", () => {
  const modules = {
    "agenda-personal": ["event-calendar-1", "event-calendar-2", "event-calendar-3"],
    "agenda-roster": ["event-calendar-4"],
    "agenda-clinic": ["event-calendar-5"],
    "agenda-deals": ["event-calendar-6"],
    "board-bugs": ["kanban-board-1"],
    "board-workflow": ["kanban-board-2"],
    "board-sales": ["kanban-board-3"],
    "board-roadmap": ["kanban-board-4"],
    "board-progress": ["kanban-board-5"],
    "board-support": ["kanban-board-6"],
    "board-renewals": ["kanban-board-7"],
    "board-release": ["kanban-board-8"],
    "board-recruiting": ["kanban-board-9"],
    "board-access": ["kanban-board-10"],
    "history-activation": ["timeline-1"],
    "history-rollout": ["timeline-2"],
    "history-finance": ["timeline-3"],
    "history-team": ["timeline-4"],
    "history-changelog": ["timeline-5"],
    "history-approval": ["timeline-6"],
    "history-dropdown": ["timeline-7"],
    "history-sheet": ["timeline-8", "timeline-9"],
  };
  const shared = [
    "src/blocks/application/planning.tsx",
    "src/blocks/application/planning-entries.ts",
  ];
  const dependencies = {
    "event-calendar": [
      "src/blocks/application/agenda-model.ts",
      "src/templates/workflow/strata-calendar-model.ts",
      "src/components/reui/event-calendar/event-calendar.tsx",
    ],
    "kanban-board": [
      "src/blocks/application/board-model.ts",
      "src/blocks/application/board-shell.tsx",
      "src/components/reui/kanban.tsx",
    ],
    timeline: ["src/blocks/application/history-shared.tsx", "src/components/reui/timeline.tsx"],
    "history-sheet": [
      "src/blocks/application/history-team-model.ts",
      "src/blocks/application/history-finance-model.ts",
    ],
    "history-dropdown": ["src/blocks/application/history-rollout-data.ts"],
    "history-approval": ["src/blocks/application/history-approval-model.ts"],
    "history-finance": ["src/blocks/application/history-finance-model.ts"],
    "history-team": ["src/blocks/application/history-team-model.ts"],
  };
  const blocks = catalog
    .flatMap((group) => group.blocks)
    .filter(
      (block) =>
        block.group === "application" &&
        ["event-calendar", "kanban-board", "timeline"].includes(block.category),
    );
  assert.deepEqual(blocks.map((block) => block.id).sort(), Object.values(modules).flat().sort());
  for (const block of blocks) {
    const module = Object.keys(modules).find((key) => modules[key].includes(block.id));
    const view = "src/blocks/application/" + module + ".tsx";
    const result = assembleBlockFiles(block, raw);
    assert.equal(Object.keys(result)[0], view, block.id);
    for (const path of [
      view,
      ...shared,
      ...(dependencies[block.category] ?? []),
      ...(dependencies[module] ?? []),
    ]) {
      assert.ok(result[path], path);
      assert.equal(result[path], raw["/" + path], path);
    }
  }
});

test("every list entry starts with the displayed view and ships its dependencies", () => {
  const modules = {
    "list-orders": ["list-1"],
    "list-capital": ["list-2", "list-3"],
    "list-portfolio": ["list-4"],
    "list-transactions": ["list-5", "list-6", "list-7"],
    "list-directory": ["list-8", "list-9"],
    "list-companies": ["list-10", "list-11"],
  };
  const shared = ["src/blocks/application/lists.tsx", "src/blocks/application/lists-entries.ts"];
  const dependencies = {
    list: ["src/blocks/application/list-shared.tsx"],
    "list-portfolio": [
      "src/blocks/application/list-model.ts",
      "src/blocks/application/dialog-variants/first-run/free/dialog-surface.tsx",
    ],
    "list-orders": ["src/blocks/application/dialog-variants/first-run/free/dialog-surface.tsx"],
    "list-capital": ["src/blocks/application/list-model.ts"],
    "list-transactions": ["src/blocks/application/list-model.ts"],
    "list-companies": ["src/blocks/application/list-model.ts"],
  };
  const blocks = catalog
    .flatMap((group) => group.blocks)
    .filter((block) => block.group === "application" && ["list"].includes(block.category));
  assert.deepEqual(blocks.map((block) => block.id).sort(), Object.values(modules).flat().sort());
  for (const block of blocks) {
    const module = Object.keys(modules).find((key) => modules[key].includes(block.id));
    const view = "src/blocks/application/" + module + ".tsx";
    const result = assembleBlockFiles(block, raw);
    assert.equal(Object.keys(result)[0], view, block.id);
    for (const path of [
      view,
      ...shared,
      ...(dependencies[block.category] ?? []),
      ...(dependencies[module] ?? []),
    ]) {
      assert.ok(result[path], path);
      assert.equal(result[path], raw["/" + path], path);
    }
  }
});

test("every dashboard entry starts with the displayed view and ships its dependencies", () => {
  const modules = {
    "dash-fulfillment": ["dashboard-1"],
    "dash-modules": ["dashboard-2"],
    "dash-worklog": ["dashboard-3"],
    "dash-voice": ["dashboard-4"],
    "dash-edge": ["dashboard-5"],
    "dash-coverage": ["dashboard-6"],
    "dash-retail": ["dashboard-7"],
    "dash-royalty": ["dashboard-8"],
  };
  const shared = [
    "src/blocks/application/dashboards.tsx",
    "src/blocks/application/dashboards-entries.ts",
  ];
  const dependencies = {
    dashboard: ["src/blocks/application/dash-shared.tsx"],
    "dash-fulfillment": ["src/blocks/application/dash-fulfillment-model.ts"],
    "dash-modules": ["src/blocks/application/dash-modules-model.ts"],
    "dash-worklog": ["src/blocks/application/dash-worklog-model.ts"],
    "dash-voice": ["src/blocks/application/dash-voice-model.ts"],
    "dash-edge": ["src/blocks/application/dash-edge-model.ts"],
    "dash-coverage": ["src/blocks/application/dash-coverage-model.ts"],
    "dash-retail": ["src/blocks/application/dash-retail-model.ts"],
    "dash-royalty": ["src/blocks/application/dash-royalty-model.ts"],
  };
  const blocks = catalog
    .flatMap((group) => group.blocks)
    .filter((block) => block.group === "application" && ["dashboard"].includes(block.category));
  assert.deepEqual(blocks.map((block) => block.id).sort(), Object.values(modules).flat().sort());
  for (const block of blocks) {
    const module = Object.keys(modules).find((key) => modules[key].includes(block.id));
    const view = "src/blocks/application/" + module + ".tsx";
    const result = assembleBlockFiles(block, raw);
    assert.equal(Object.keys(result)[0], view, block.id);
    for (const path of [
      view,
      ...shared,
      ...(dependencies[block.category] ?? []),
      ...(dependencies[module] ?? []),
    ]) {
      assert.ok(result[path], path);
      assert.equal(result[path], raw["/" + path], path);
    }
  }
});

test("every editor entry starts with the displayed view and ships its dependencies", () => {
  const modules = {
    "editor-profile": ["form-1"],
    "editor-checkout": ["form-2"],
    "editor-invoice": ["form-3"],
    "editor-auth": ["form-4"],
    "editor-member": ["form-5"],
    "editor-verification": ["form-6"],
    "editor-ticket": ["form-7"],
    "editor-keys": ["form-8"],
    "editor-roles": ["form-9"],
    "editor-customer": ["form-10"],
    "editor-deployment": ["form-11"],
    "editor-product": ["form-12"],
  };
  const shared = [
    "src/blocks/application/editors.tsx",
    "src/blocks/application/editors-entries.ts",
  ];
  const dependencies = {
    "editor-profile": ["src/blocks/application/editor-profile-model.ts"],
    "editor-checkout": ["src/blocks/application/editor-checkout-model.ts"],
    "editor-invoice": [
      "src/blocks/application/editor-invoice-model.ts",
      "src/blocks/application/wizard-invoice.tsx",
    ],
    "editor-auth": ["src/blocks/application/editor-auth-model.ts"],
    "editor-member": [
      "src/blocks/application/editor-member-model.ts",
      "src/blocks/application/editor-member-activity.tsx",
    ],
    "editor-verification": ["src/blocks/application/editor-verification-model.ts"],
    "editor-keys": ["src/blocks/application/editor-keys-model.ts"],
    "editor-roles": [
      "src/blocks/application/editor-roles-model.ts",
      "src/blocks/application/editor-roles-tree.tsx",
      "src/blocks/application/editor-profile-fields.tsx",
      "src/components/reui/tree.tsx",
    ],
    "editor-customer": ["src/blocks/application/editor-customer-model.ts"],
    "editor-deployment": ["src/blocks/application/editor-deployment-model.ts"],
    "editor-product": [
      "src/blocks/application/editor-product-model.ts",
      "src/blocks/application/wizard-product-media.ts",
    ],
    "editor-ticket": [
      "src/blocks/application/sheet-ticket.tsx",
      "src/blocks/application/editor-ticket-notes.tsx",
    ],
  };
  const blocks = catalog
    .flatMap((group) => group.blocks)
    .filter((block) => block.group === "application" && ["form"].includes(block.category));
  assert.deepEqual(blocks.map((block) => block.id).sort(), Object.values(modules).flat().sort());
  for (const block of blocks) {
    const module = Object.keys(modules).find((key) => modules[key].includes(block.id));
    const view = "src/blocks/application/" + module + ".tsx";
    const result = assembleBlockFiles(block, raw);
    assert.equal(Object.keys(result)[0], view, block.id);
    for (const path of [
      view,
      ...shared,
      ...(dependencies[block.category] ?? []),
      ...(dependencies[module] ?? []),
    ]) {
      assert.ok(result[path], path);
      assert.equal(result[path], raw["/" + path], path);
    }
  }
});

test("schedule editors ship their controls and the displayed view first", () => {
  const pages = {
    "schedule-5": "booking-attendance",
    "schedule-6": "booking-create",
    "schedule-7": "booking-webinar",
    "schedule-10": "booking-deadline",
  };
  const blocks = catalog
    .flatMap((group) => group.blocks)
    .filter((block) => Object.hasOwn(pages, block.id));
  assert.equal(blocks.length, 4);
  for (const block of blocks) {
    const view = "src/blocks/application/" + pages[block.id] + ".tsx";
    const files = assembleBlockFiles(block, raw);
    assert.equal(Object.keys(files)[0], view);
    for (const path of [
      view,
      "src/blocks/application/schedule.tsx",
      "src/blocks/application/booking-shared.tsx",
      "src/blocks/application/booking-clock.ts",
      "src/blocks/application/booking-model.ts",
      "src/components/reui/time-picker.tsx",
    ]) {
      assert.ok(files[path], path);
      assert.equal(files[path], raw["/" + path], path);
    }
  }
});

test("every metric entry starts with the displayed view and ships its dependencies", () => {
  const modules = {
    "metrics-overview": ["stats-1", "stats-2"],
    "metrics-renewals": ["stats-3"],
    "metrics-leads": ["stats-4"],
    "metrics-wallet": ["stats-5"],
    "metrics-reps": ["stats-6"],
    "metrics-churn": ["stats-7"],
    "metrics-analytics": ["stats-8"],
    "metrics-tasks": ["stats-9"],
    "metrics-revenue": ["stats-10"],
    "metrics-quota": ["stats-11"],
    "metrics-support": ["stats-12"],
    "metrics-checks": ["stats-13"],
    "metrics-adoption": ["stats-14"],
    "metrics-callouts": ["stats-15"],
    "metrics-portfolio": ["stats-17"],
    "metrics-capacity": ["stats-18"],
  };
  const shared = [
    "src/blocks/application/metrics.tsx",
    "src/blocks/application/metrics-entries.ts",
  ];
  const dependencies = {
    "metrics-overview": [
      "src/blocks/application/metrics-overview-model.ts",
      "src/blocks/application/metrics-overview-actions.tsx",
    ],
    "metrics-renewals": ["src/blocks/application/metrics-renewals-model.ts"],
    "metrics-wallet": ["src/blocks/application/metrics-wallet-model.ts"],
    "metrics-reps": ["src/blocks/application/metrics-reps-model.ts"],
    "metrics-tasks": ["src/blocks/application/metrics-tasks-model.ts"],
    "metrics-quota": ["src/blocks/application/metrics-quota-model.ts"],
    "metrics-portfolio": [
      "src/blocks/application/metrics-gauge.tsx",
      "src/blocks/application/metrics-gauge-model.ts",
    ],
  };
  const blocks = catalog
    .flatMap((group) => group.blocks)
    .filter((block) => block.group === "application" && ["stats"].includes(block.category));
  assert.deepEqual(blocks.map((block) => block.id).sort(), Object.values(modules).flat().sort());
  for (const block of blocks) {
    const module = Object.keys(modules).find((key) => modules[key].includes(block.id));
    const view = "src/blocks/application/" + module + ".tsx";
    const result = assembleBlockFiles(block, raw);
    assert.equal(Object.keys(result)[0], view, block.id);
    for (const path of [
      view,
      ...shared,
      ...(dependencies[block.category] ?? []),
      ...(dependencies[module] ?? []),
    ]) {
      assert.ok(result[path], path);
      assert.equal(result[path], raw["/" + path], path);
    }
  }
});

test("every preference entry starts with the displayed view and ships its dependencies", () => {
  const modules = {
    "preferences-import": ["settings-1"],
    "preferences-privacy": ["settings-2"],
    "preferences-general": ["settings-3"],
    "preferences-connections": ["settings-4"],
    "preferences-events": ["settings-6"],
    "preferences-account": ["settings-7"],
    "preferences-webhooks": ["settings-8"],
    "preferences-display": ["settings-9"],
    "preferences-security": ["settings-10"],
    "preferences-channels": ["settings-11"],
    "preferences-delivery": ["settings-12"],
    "preferences-gallery": ["settings-13"],
    "preferences-integrations": ["settings-14"],
    "preferences-workspace": ["settings-15"],
    "preferences-apps": ["settings-16"],
    "preferences-team": ["profile-1"],
    "preferences-personal": ["profile-3"],
    "preferences-digest": ["profile-5"],
    "preferences-billing": ["profile-8"],
    "preferences-hub": ["profile-9"],
    "preferences-keys": ["profile-10"],
  };
  const shared = [
    "src/blocks/application/preferences.tsx",
    "src/blocks/application/preferences-entries.ts",
  ];
  const dependencies = {
    profile: ["src/blocks/application/forms.tsx", "src/blocks/application/form-panel.ts"],
    settings: ["src/blocks/application/forms.tsx", "src/blocks/application/form-panel.ts"],
    "preferences-team": [
      "src/templates/collaboration/drive-settings-team.tsx",
      "src/templates/collaboration/drive-settings-billing.tsx",
      "src/templates/collaboration/drive-settings-free/bricklane-logo.svg",
    ],
    "preferences-account": [
      "src/templates/workflow/echo-settings-data.ts",
      "src/blocks/application/preferences-account-security.tsx",
    ],
    "preferences-general": [
      "src/templates/workflow/lucent-general-settings.tsx",
      "src/templates/workflow/lucent-origins-dialog.tsx",
      "src/templates/workflow/lucent-preferences.css",
      "src/blocks/application/preferences-general-model.ts",
    ],
    "preferences-workspace": [
      "src/blocks/application/preferences-workspace-model.ts",
      "src/blocks/application/history-shared.tsx",
    ],
    "preferences-keys": ["src/blocks/application/preferences-keys-dialog.tsx"],
    "preferences-billing": ["src/blocks/application/preferences-billing-dialog.tsx"],
    "preferences-personal": ["src/blocks/application/preferences-personal-fields.tsx"],
    "preferences-integrations": ["src/blocks/application/preferences-integrations-columns.tsx"],
  };
  const entries = catalog
    .flatMap((group) => group.blocks)
    .filter(
      (block) => block.group === "application" && ["settings", "profile"].includes(block.category),
    );
  const existing = ["settings-5", "profile-2", "profile-4", "profile-6", "profile-7"];
  assert.deepEqual(
    entries.map((block) => block.id).sort(),
    [...existing, ...Object.values(modules).flat()].sort(),
  );
  const blocks = entries.filter((block) => !existing.includes(block.id));
  for (const block of blocks) {
    const module = Object.keys(modules).find((key) => modules[key].includes(block.id));
    const view = "src/blocks/application/" + module + ".tsx";
    const result = assembleBlockFiles(block, raw);
    assert.equal(Object.keys(result)[0], view, block.id);
    for (const path of [
      view,
      ...shared,
      ...(dependencies[block.category] ?? []),
      ...(dependencies[module] ?? []),
    ]) {
      assert.ok(result[path], path);
      assert.equal(result[path], raw["/" + path], path);
    }
  }
});

test("marketing examples open their own implementation and retain the shared previews", () => {
  const groups = {
    blog: [
      "journal-index",
      "journal-covers",
      "journal-slider",
      "journal-news",
      "journal-feature",
      "journal-next",
    ],
    compare: ["explainer-tracks", "explainer-matrix", "explainer-manual"],
    "how-it-works": [
      "explainer-steps",
      "explainer-tiles",
      "explainer-guide",
      "explainer-tour",
      "explainer-workspace",
    ],
    cta: [
      "callout-newsletter",
      "callout-features",
      "callout-brief",
      "callout-proof",
      "callout-aurora",
      "callout-streams",
      "callout-agency",
      "callout-earth",
      "invite-space",
      "invite-handoff",
      "invite-tower",
      "invite-mars",
      "invite-tools",
      "invite-updates",
      "invite-checklist",
      "invite-contact",
      "invite-rating",
    ],
    hero: [
      "launch-usage",
      "launch-revenue",
      "launch-blocks",
      "launch-people",
      "launch-integrations",
      "launch-security",
      "launch-crew",
      "launch-waitlist",
      "spotlight-registry",
      "spotlight-editor",
      "spotlight-features",
      "spotlight-brands",
      "maker-community",
      "maker-split",
      "maker-features",
      "maker-shipping",
    ],
  };
  const expected = Object.fromEntries(
    Object.entries(groups).flatMap(([category, views]) =>
      views.map((view, index) => [category + "-" + (index + 1), view]),
    ),
  );
  const blocks = catalog
    .flatMap((group) => group.blocks)
    .filter((block) => block.group === "marketing" && Object.hasOwn(groups, block.category));
  assert.deepEqual(blocks.map((block) => block.id).sort(), Object.keys(expected).sort());
  for (const block of blocks) {
    const files = assembleBlockFiles(block, raw);
    const view = "src/blocks/commerce/" + expected[block.id] + ".tsx";
    assert.equal(Object.keys(files)[0], view, block.id);
    for (const path of [
      view,
      "src/blocks/commerce/marketing-entries.ts",
      "src/blocks/commerce/marketing.tsx",
      "src/blocks/commerce/demo-console.tsx",
      "src/blocks/commerce/launch-console.tsx",
      "src/blocks/commerce/launch-console.css",
      "src/blocks/application/nested-dialog-escape.ts",
      "src/blocks/application/editor-member-model.ts",
      "src/blocks/application/wizard-invites-model.ts",
      "src/blocks/reference.css",
    ]) {
      assert.ok(files[path], path);
      assert.equal(files[path], raw["/" + path], path);
    }
    assert.ok(!files["src/blocks/commerce/heroes.tsx"]);
  }
});

test("Solution dashboards, ledgers and directories open their specialized views, including source for their controls", () => {
  const expected = {
    "solution-inventory-2": "stock-ledger",
    "solution-inventory-3": "stock-reorder",
    "solution-inventory-6": "stock-health",
    "solution-ai-ops-3": "ops-prompts",
    "solution-ai-ops-8": "ops-spend",
    "solution-billing-1": "meter-invoices",
    "solution-billing-7": "meter-usage",
    "solution-users-1": "members-directory",
    "solution-users-8": "members-access",
    "solution-crm-3": "deals-contacts",
    "solution-crm-1": "overview-pipeline",
    "solution-inventory-1": "overview-inventory",
    "solution-inventory-5": "overview-shop",
    "solution-travel-1": "overview-travel",
    "solution-ai-ops-1": "fleetops-routing",
    "solution-ai-ops-9": "fleetops-cost",
    "solution-agents-1": "fleetops-runs",
    "solution-agents-8": "fleetops-evaluation",
    "solution-inventory-7": "dispatchdesk-product",
    "solution-inventory-10": "dispatchdesk-label",
    "solution-inventory-11": "dispatchdesk-order",
    "solution-bookings-4": "dispatchdesk-rooms",
    "solution-billing-5": "ledgerdraft-invoice",
    "solution-crm-2": "pipeline-risk",
    "solution-crm-4": "pipeline-sheet",
    "solution-crm-6": "pipeline-import",
    "solution-crm-7": "pipeline-workspace",
    "solution-crm-8": "pipeline-forecast",
    "solution-crm-9": "pipeline-desk",
  };
  const solutions = catalog
    .flatMap((group) => group.blocks)
    .filter((block) => block.group === "solutions");
  for (const [id, module] of Object.entries(expected)) {
    const block = solutions.find((item) => item.id === id);
    assert.ok(block, id);
    const files = assembleBlockFiles(block, raw);
    const entry = "src/blocks/data/" + module + ".tsx";
    assert.equal(Object.keys(files)[0], entry, id);
    for (const path of [
      entry,
      "src/blocks/data/solution-entries.ts",
      "src/blocks/data/solutions.tsx",
      "src/blocks/application/board-definition.ts",
      "src/blocks/application/board-model.ts",
      "src/blocks/application/board-ui.tsx",
      "src/blocks/application/empty-variants/first-run/csv.ts",
      "src/blocks/data/pipeline-record-model.ts",
      "src/blocks/data/pipeline-workspace-model.ts",
      "src/blocks/data/dispatchdesk-signature-pad.tsx",
      "src/blocks/data/dispatchdesk-rooms-model.ts",
      "src/blocks/commerce/product-carousels.tsx",
      "src/blocks/commerce/wishlist-artwork.ts",
      "src/templates/business/surge-free/date-selector.tsx",
      "src/blocks/application/editor-invoice-model.ts",
      "src/blocks/application/dash-shared-range.tsx",
      "src/blocks/application/metrics-overview-actions.tsx",
      "src/blocks/application/metrics-overview-model.ts",
      "src/blocks/application/technical-inspector.tsx",
      "src/blocks/application/wizard-billing-fields.tsx",
      "src/blocks/data/grid.tsx",
      "src/blocks/data/grid-advanced-model-grid.tsx",
      "src/blocks/application/wizard-invites-model.ts",
      "src/blocks/application/history-files.ts",
      "src/blocks/application/dash-shared-csv.ts",
      "src/blocks/application/dash-shared.tsx",
      "src/blocks/application/metrics-gauge-menu.tsx",
      "src/components/reui/data-grid/data-grid.tsx",
    ]) {
      assert.ok(files[path], path);
      assert.equal(files[path], raw["/" + path], path);
    }
  }
});

test("all seven filter sidebars select their own view and retain the shared controls", () => {
  const modules = {
    "filter-sidebar-1": "facet-card",
    "filter-sidebar-2": "facet-tray",
    "filter-sidebar-3": "facet-card",
    "filter-sidebar-4": "facet-tray",
    "filter-sidebar-5": "facet-sheet",
    "filter-sidebar-6": "facet-card",
    "filter-sidebar-7": "facet-tray",
  };
  const blocks = catalog
    .flatMap((category) => category.blocks)
    .filter((block) => block.category === "filter-sidebar");
  assert.deepEqual(blocks.map((block) => block.id).sort(), Object.keys(modules));
  for (const block of blocks) {
    const files = assembleBlockFiles(block, raw);
    const view = "src/blocks/commerce/" + modules[block.id] + ".tsx";
    assert.equal(Object.keys(files)[0], view, block.id);
    for (const path of [
      view,
      "src/blocks/commerce/facets.tsx",
      "src/blocks/commerce/facets-entries.ts",
      "src/blocks/commerce/facet-model.ts",
      "src/blocks/commerce/facet-state.ts",
      "src/blocks/commerce/facet-results.tsx",
      "src/blocks/commerce/facet-fields.tsx",
      "src/blocks/commerce/facet-layout.tsx",
      "src/components/ui/slider.tsx",
    ]) {
      assert.ok(files[path], block.id + " " + path);
      assert.equal(files[path], raw["/" + path], path);
    }
  }
});

test("data downloads retain inventory media only in the solution graph", () => {
  const byId = new Map(catalog.flatMap(({ blocks }) => blocks.map((block) => [block.id, block])));
  const image = "/src/blocks/data/assets/stock-audio/products.webp";
  for (const id of [
    "agent-activity-2",
    "agent-activity-3",
    "data-grid-advanced-15",
    "data-grid-advanced-16",
    "solution-inventory-2",
  ]) {
    const block = byId.get(id);
    assert.ok(block, id);
    const files = assembleBlockFiles(block, raw);
    const include = bundleAssetFilter(block.group, files);
    const inventory = id === "solution-inventory-2";
    assert.equal(include(image), inventory, id);
    assert.equal(include("/src/blocks/data/assets/stock-audio/ATTRIBUTION.md"), inventory, id);
    assert.equal(Object.hasOwn(files, "src/blocks/data/stock-cells.tsx"), inventory, id);
    assert.equal(Object.hasOwn(files, "src/blocks/data/index.tsx"), !inventory, id);
  }
});

test("Assistant previews default to the mounted page and include their local dependencies", () => {
  const expected = {
    "ai-chat-8": "voice-assistant",
    "ai-chat-9": "branching-chat",
    "ai-chat-10": "assistant-structured",
    "ai-chat-11": "assistant-receipts",
    "ai-chat-12": "assistant-docs",
    "ai-chat-13": "assistant-popup",
  };
  const catalogBlocks = catalog.flatMap((group) => group.blocks);
  for (const [id, module] of Object.entries(expected)) {
    const block = catalogBlocks.find((block) => block.id === id);
    const files = assembleBlockFiles(block, raw);
    const base = "src/blocks/data/";
    assert.equal(Object.keys(files)[0], base + module + ".tsx", id);
    const shared = ["assistants.tsx", "assistants-entries.ts"];
    if (["ai-chat-10", "ai-chat-11", "ai-chat-12"].includes(id)) {
      shared.push(
        "assistant-model.ts",
        "assistant-controller.ts",
        "assistant-composer.tsx",
        "assistant-messages.tsx",
        "ai-chat-session.ts",
      );
    }
    if (raw["/" + base + module + "-model.ts"]) shared.push(module + "-model.ts");
    for (const f of shared) {
      assert.ok(files[base + f], id + " " + f);
      assert.equal(files[base + f], raw["/" + base + f]);
    }
    assert.ok(!files[base + "ai.tsx"]);
  }
});
