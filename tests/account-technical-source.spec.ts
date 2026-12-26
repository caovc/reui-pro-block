import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { strFromU8 } from "fflate";
import {
  captureOriginalArchive,
  expectRawBytes,
  fileBytes,
  readStarterBlockMetadata,
  sourceText,
  type SourceTarget,
} from "./fidelity-next-source.helpers";

const cases = [
  {
    id: "wizard-1",
    category: "wizard",
    name: "Billing Setup",
    module: "wizard-billing",
    width: 1440,
  },
  {
    id: "wizard-2",
    category: "wizard",
    name: "Vendor Onboarding",
    module: "wizard-vendor",
    width: 390,
  },
  {
    id: "wizard-3",
    category: "wizard",
    name: "Send Invoice",
    module: "wizard-invoice",
    width: 1440,
  },
  {
    id: "wizard-4",
    category: "wizard",
    name: "Plan Upgrade",
    module: "wizard-upgrade",
    width: 390,
  },
  {
    id: "wizard-5",
    category: "wizard",
    name: "Team Invitations",
    module: "wizard-invites",
    width: 1440,
  },
  {
    id: "wizard-6",
    category: "wizard",
    name: "Product Setup Wizard",
    module: "wizard-product",
    width: 390,
  },
  {
    id: "wizard-7",
    category: "wizard",
    name: "Fund Transfer",
    module: "wizard-transfer",
    width: 1440,
  },
  {
    id: "onboarding-1",
    category: "onboarding",
    name: "Live Preview Wizard",
    module: "onboarding-showcase",
    width: 390,
  },
  {
    id: "onboarding-2",
    category: "onboarding",
    name: "Sidebar Stepper Wizard",
    module: "onboarding-sidebar",
    width: 1440,
  },
  {
    id: "onboarding-3",
    category: "onboarding",
    name: "Split-Screen Signup",
    module: "onboarding-sidebar",
    width: 390,
  },
  {
    id: "onboarding-4",
    category: "onboarding",
    name: "Centered Setup Flow",
    module: "onboarding-progress",
    width: 1440,
  },
  {
    id: "onboarding-5",
    category: "onboarding",
    name: "Onboarding Dialog",
    module: "onboarding-modal",
    width: 390,
  },
  {
    id: "onboarding-6",
    category: "onboarding",
    name: "Agent & API Setup",
    module: "onboarding-agent",
    width: 1440,
  },
  {
    id: "onboarding-7",
    category: "onboarding",
    name: "Screenshot Carousel Setup",
    module: "onboarding-showcase",
    width: 390,
  },
  {
    id: "onboarding-8",
    category: "onboarding",
    name: "CLI Agent Setup",
    module: "onboarding-terminal",
    width: 1440,
  },
  {
    id: "onboarding-9",
    category: "onboarding",
    name: "Marketing Hero Signup",
    module: "onboarding-showcase",
    width: 390,
  },
  { id: "sheet-1", category: "sheet", name: "Create Project", module: "sheet-project", width: 390 },
  { id: "sheet-2", category: "sheet", name: "Help Center", module: "sheet-help", width: 1440 },
  { id: "sheet-4", category: "sheet", name: "AI Model Chat", module: "sheet-chat", width: 1440 },
  {
    id: "sheet-5",
    category: "sheet",
    name: "Comment Thread",
    module: "sheet-comments",
    width: 390,
  },
  { id: "sheet-6", category: "sheet", name: "View Customizer", module: "sheet-view", width: 1440 },
  {
    id: "sheet-7",
    category: "sheet",
    name: "Notifications Feed",
    module: "sheet-notifications",
    width: 390,
  },
  { id: "sheet-8", category: "sheet", name: "Relay Settings", module: "sheet-relay", width: 1440 },
  {
    id: "sheet-9",
    category: "sheet",
    name: "Ticket Edit Sheet",
    module: "sheet-ticket",
    width: 390,
  },
  {
    id: "sheet-11",
    category: "sheet",
    name: "Metric Detail Sheet",
    module: "sheet-metric",
    width: 390,
  },
  {
    id: "sheet-16",
    category: "sheet",
    name: "Failed Deploy",
    module: "technical-deploy",
    width: 390,
  },
  {
    id: "sheet-18",
    category: "sheet",
    name: "Edit Firewall Rule",
    module: "technical-firewall",
    width: 1440,
  },
  {
    id: "sheet-20",
    category: "sheet",
    name: "SLO Error Budget",
    module: "technical-slo",
    width: 390,
  },
  { id: "sheet-13", category: "sheet", name: "New Cron Job", module: "technical-cron", width: 390 },
  {
    id: "sheet-14",
    category: "sheet",
    name: "Audit Event Detail",
    module: "technical-audit",
    width: 1440,
  },
  {
    id: "sheet-22",
    category: "sheet",
    name: "Data Connection",
    module: "technical-data",
    width: 390,
  },
  {
    id: "sheet-23",
    category: "sheet",
    name: "New Connection",
    module: "technical-data",
    width: 390,
  },
  {
    id: "sheet-24",
    category: "sheet",
    name: "Dataset Preview",
    module: "technical-data",
    width: 390,
  },
  {
    id: "profile-2",
    category: "profile",
    name: "Admin Permissions",
    module: "account-admin",
    width: 1440,
  },
  {
    id: "profile-4",
    category: "profile",
    name: "Mailbox Accounts",
    module: "account",
    width: 1440,
  },
  {
    id: "profile-6",
    category: "profile",
    name: "Referral Rewards",
    module: "account-referrals",
    width: 390,
  },
  {
    id: "profile-7",
    category: "profile",
    name: "Meeting Capture",
    module: "account-capture",
    width: 390,
  },
  {
    id: "settings-5",
    category: "settings",
    name: "Role Capabilities",
    module: "account-capabilities",
    width: 1440,
  },
] as const;
const forms = "src/blocks/application/forms.tsx";
const workflow = "src/templates/workflow";
const panelDependencies: Record<string, string[]> = {
  "wizard-billing": ["src/blocks/application/wizard-billing-model.ts"],
  "wizard-vendor": [
    "src/blocks/application/wizard-vendor-model.ts",
    "src/blocks/application/wizard-vendor-frame.tsx",
    "src/blocks/application/wizard-vendor-flow.ts",
  ],
  "wizard-invoice": [
    "src/blocks/application/wizard-invoice-model.ts",
    "src/blocks/application/wizard-billing-fields.tsx",
  ],
  "wizard-upgrade": [
    "src/blocks/application/wizard-upgrade-model.ts",
    "src/blocks/application/wizard-billing-fields.tsx",
  ],
  "wizard-invites": [
    "src/blocks/application/wizard-invites-model.ts",
    "src/blocks/application/wizard-vendor-frame.tsx",
    "src/blocks/application/wizard-vendor-flow.ts",
  ],
  "wizard-product": [
    "src/blocks/application/wizard-product-model.ts",
    "src/blocks/application/wizard-product-media.ts",
    "src/blocks/application/wizard-product-gallery.tsx",
    "src/blocks/application/wizard-product-options.tsx",
    "src/blocks/application/wizard-product-variants.tsx",
  ],
  "wizard-transfer": ["src/blocks/application/wizard-transfer-model.ts"],
  "onboarding-showcase": [
    "src/blocks/application/onboarding-model.ts",
    "src/blocks/application/onboarding-shared.ts",
    "src/blocks/application/onboarding-fields.tsx",
    "src/blocks/application/onboarding-steps.tsx",
    "src/blocks/application/onboarding-showcase-media.tsx",
    "src/blocks/application/auth-growth.css",
  ],
  "onboarding-sidebar": [
    "src/blocks/application/onboarding-model.ts",
    "src/blocks/application/onboarding-shared.ts",
    "src/blocks/application/onboarding-fields.tsx",
    "src/blocks/application/onboarding-steps.tsx",
    "src/blocks/application/onboarding-sidebar-art.tsx",
  ],
  "onboarding-progress": [
    "src/blocks/application/onboarding-model.ts",
    "src/blocks/application/onboarding-shared.ts",
    "src/blocks/application/onboarding-fields.tsx",
    "src/blocks/application/onboarding-steps.tsx",
  ],
  "onboarding-modal": [
    "src/blocks/application/onboarding-model.ts",
    "src/blocks/application/onboarding-shared.ts",
    "src/blocks/application/onboarding-fields.tsx",
    "src/blocks/application/onboarding-steps.tsx",
    "src/blocks/application/onboarding-modal.css",
  ],
  "onboarding-agent": [
    "src/blocks/application/onboarding-model.ts",
    "src/blocks/application/onboarding-shared.ts",
    "src/blocks/application/onboarding-fields.tsx",
    "src/blocks/application/onboarding-steps.tsx",
    "src/blocks/application/onboarding-agent-model.ts",
    "src/blocks/application/onboarding-agent-setup.tsx",
  ],
  "onboarding-terminal": [
    "src/blocks/application/onboarding-model.ts",
    "src/blocks/application/onboarding-shared.ts",
    "src/blocks/application/onboarding-fields.tsx",
    "src/blocks/application/onboarding-steps.tsx",
    "src/blocks/application/onboarding-agent-model.ts",
    "src/blocks/application/onboarding-agent-setup.tsx",
  ],

  "technical-deploy": [
    "src/blocks/data/trend-foundation.tsx",
    "src/blocks/application/technical-deploy-model.ts",
    "src/templates/workflow/strata-releases-model.ts",
  ],
  "technical-firewall": [
    "src/blocks/application/technical-firewall-rule.tsx",
    "src/components/reui/filters/filters.tsx",
  ],
  "technical-slo": [
    "src/blocks/application/technical-slo-form.tsx",
    "src/blocks/data/bar-burn-plots.tsx",
    "src/templates/workflow/strata-services-model.ts",
    "src/templates/workflow/strata-slo-engine.ts",
  ],
  "sheet-notifications": [
    "src/templates/workflow/tempo-notifications-data.ts",
    "src/templates/workflow/tempo-notifications.css",
    "src/blocks/application/navbar-variants/toolbars/notification-feed-model.ts",
  ],
  "sheet-chat": [
    "src/blocks/application/sheet-chat-composer.tsx",
    "src/blocks/data/ai-chat-session.ts",
  ],
  "sheet-ticket": ["src/blocks/application/sheet-edit-model.ts"],
  "sheet-project": ["src/blocks/application/sheet-edit-shared.tsx"],
  "technical-cron": [
    `${workflow}/strata-cron.ts`,
    `${workflow}/strata-jobs-model.ts`,
    `${workflow}/strata-domain.ts`,
  ],
  "technical-audit": [
    "src/components/reui/timeline.tsx",
    "src/components/reui/code-block/code-block.tsx",
  ],
  "account-admin": [
    "src/blocks/application/account-admin-state.ts",
    "src/blocks/application/account-admin-fields.tsx",
    "src/blocks/application/account-admin-identity.tsx",
    "src/blocks/application/account-admin-members.tsx",
    "src/blocks/application/account-admin-notifications.tsx",
    "src/blocks/application/account-admin-integrations.tsx",
  ],
  "technical-data": [
    "src/blocks/application/technical-data-fields.tsx",
    "src/blocks/application/technical-data-datasets.tsx",
    "src/blocks/application/technical-data-overview.tsx",
    "src/blocks/application/technical-data-configuration.tsx",
    "src/blocks/application/technical-data-create.tsx",
    `${workflow}/strata-source-providers.ts`,
    `${workflow}/strata-sources-model.ts`,
    `${workflow}/strata-domain.ts`,
  ],
};
const adminControls = [
  "src/templates/collaboration/drive-settings-free.tsx",
  "src/templates/collaboration/drive-settings-data.ts",
  "src/templates/collaboration/drive-settings-options.ts",
  "src/templates/collaboration/drive-settings-free/phone-input.tsx",
  "src/templates/collaboration/assets/drive-phone-LICENSES.txt",
];

for (const primitive of ["radix", "base"] as const) {
  for (const { id, category, name, module, width } of cases) {
    test(`${id} ${primitive} opens, copies and downloads its panel implementation`, async ({
      page,
      context,
    }, info) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.setViewportSize({ width, height: 844 });
      const leaf = `src/blocks/application/${module}.tsx`;
      const preset = new URLSearchParams({ preset: JSON.stringify({ primitive, style: "sera" }) });
      const target: SourceTarget = {
        id,
        kind: "block",
        name,
        route: `${primitive === "base" ? "./base/" : "./"}#/block/application/${category}/${id}?${preset}`,
        defaultPath: leaf,
        selectedPath: leaf,
        requiredFiles: [
          leaf,
          forms,
          ...(["wizard", "onboarding"].includes(category)
            ? [
                "src/blocks/application/form-flow.tsx",
                "src/blocks/application/form-flow-entries.ts",
              ]
            : []),
          ...(category === "sheet" ? ["src/blocks/application/sheets.tsx"] : []),
          "src/blocks/application/form-panel.ts",
          ...(panelDependencies[module] ?? []),
          ...(id === "profile-2" ? adminControls : []),
        ],
      };
      await page.goto(target.route);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      const drawer = category === "sheet";
      const opener = drawer
        ? page.getByRole("button", { name: "View code", exact: true })
        : page.getByRole("tab", { name: "Code", exact: true });
      await opener.click();
      const panel = drawer
        ? page.getByRole("dialog")
        : page.getByRole("tabpanel", { name: "Code" });
      const choice = panel.getByRole("combobox", { name: "Source file", exact: true });
      await expect(choice).toHaveText(leaf);
      const code = panel.locator(".source-code");
      const expected = await fileBytes(leaf);
      await expect.poll(() => sourceText(code, target)).toBe(expected.toString());
      await code.getByRole("button", { name: "Copy", exact: true }).click();
      await expect
        .poll(() => page.evaluate(() => navigator.clipboard.readText()))
        .toBe(expected.toString());

      const pending = page.waitForEvent("download");
      await code.getByRole("button", { name: "Download source file", exact: true }).click();
      const downloaded = await pending;
      expect(downloaded.suggestedFilename()).toBe(basename(leaf));
      expectRawBytes(await readFile((await downloaded.path())!), expected, leaf);

      const { files } = await captureOriginalArchive(page, target, panel, info);
      for (const path of target.requiredFiles) {
        expect(files[path], path).toBeDefined();
        expectRawBytes(files[path]!, await fileBytes(path), path);
      }
      expect(readStarterBlockMetadata(strFromU8(files["src/Example.tsx"]!))).toMatchObject({
        id,
        category,
        name,
      });
    });
  }
}
