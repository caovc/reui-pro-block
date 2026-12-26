import { expect, test, type Page } from "@playwright/test";
import {
  button,
  checkPanel,
  field,
  openSetup,
  tab,
} from "./application-onboarding-sidebar-helpers";

test.use({ actionTimeout: 5000 });

async function reachAgent(page: Page, id: 6 | 8) {
  const next = button(page, id === 6 ? "Next step" : "Continue");
  await expect(tab(page, "API access")).toBeDisabled();
  for (const destination of ["Role", "Source", "Workspace", "Goals", "Invite", "Agent"]) {
    await next.click();
    await checkPanel(page, destination);
  }
  await expect(page.getByRole("radio", { name: "OpenAI Codex", exact: true })).toBeChecked();
  return next;
}

async function checkCopy(page: Page, value: string) {
  await button(page, "Copy command").click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(value);
}

for (const primitive of ["base", "radix"] as const) {
  for (const id of [6, 8] as const) {
    for (const width of [390, 1440]) {
      test(
        "Onboarding " +
          id +
          " " +
          primitive +
          " " +
          width +
          "px previews the selected agent, copies and reviews setup",
        async ({ page, context }) => {
          await context.grantPermissions(["clipboard-read", "clipboard-write"]);
          await openSetup(page, primitive, width, id);
          if (id === 8) await expect(page.locator(".reui-reference.dark").first()).toBeVisible();
          const next = await reachAgent(page, id);
          const cursor = page.getByRole("radio", { name: "Cursor", exact: true });
          await cursor.click();
          await expect(cursor).toBeChecked();
          await next.click();
          await checkPanel(page, "API access");
          await expect(
            page.getByRole("heading", { name: "Set Up Cursor", exact: true }),
          ).toBeVisible();
          await checkCopy(page, "# bricklane demo install cursor");
          const install = page.getByRole("checkbox", { name: "Reviewed Install the Plugin" });
          await install.click();
          await expect(
            page.getByText("Cursor checklist reviewed.", { exact: false }),
          ).toBeVisible();
          await button(page, "Toggle Set Your API Key as an Environment Variable").click();
          await checkCopy(page, "# BRICKLANE_KEY=demo-cursor");
          await button(page, "Previous").click();
          await expect(cursor).toBeChecked();
          await page.getByRole("radio", { name: "OpenCode", exact: true }).click();
          await next.click();
          await expect(install).not.toBeChecked();
          await checkCopy(page, "# bricklane demo install opencode");
          await button(page, "Toggle Get Your API Key").click();
          await button(page, "Open API Keys").click();
          const keys = page.getByRole("dialog", { name: "Demo API keys" });
          await expect(keys.getByRole("textbox")).toHaveCount(0);
          await keys.getByRole("button", { name: "Copy demo key" }).click();
          await expect
            .poll(() => page.evaluate(() => navigator.clipboard.readText()))
            .toBe("demo-opencode");
          await keys.getByRole("button", { name: "Done" }).click();
          await expect(keys).toBeHidden();
          await button(page, "Get started").click();
          await checkPanel(page, "Workspace ready");
          await button(page, "Open Birch Studio").click();
          await expect(page.getByText("Agent · opencode")).toBeVisible();
          await button(page, "Start over").click();
          await checkPanel(page, "Profile");
        },
      );
    }

    test(
      "Onboarding " +
        id +
        " " +
        primitive +
        " 320px keeps guides local and keyboard selection intact",
      async ({ page }) => {
        await openSetup(page, primitive, 320, id);
        if (id === 8) {
          await button(page, "workspace settings").click();
          const settings = page.getByRole("dialog", { name: "Workspace settings" });
          const workspace = settings.getByRole("textbox", { name: "Workspace name" });
          await workspace.fill(" ");
          await expect(settings.getByRole("button", { name: "Save changes" })).toBeDisabled();
          await workspace.fill("Field Office");
          await settings.getByRole("button", { name: "Save changes" }).click();
          await expect(settings).toBeHidden();
        }
        await field(page, "Full name").fill("Jess Lane");
        const next = await reachAgent(page, id);
        const codex = page.getByRole("radio", { name: "OpenAI Codex", exact: true });
        const cursor = page.getByRole("radio", { name: "Cursor", exact: true });
        await codex.focus();
        // Radix checks the held arrow when deferred roving focus reaches Cursor.
        await page.keyboard.down("ArrowUp");
        try {
          await expect(cursor).toBeFocused();
          await expect(cursor).toBeChecked();
        } finally {
          await page.keyboard.up("ArrowUp");
        }
        await expect(cursor).toBeFocused();
        await expect(cursor).toBeChecked();
        await next.click();
        await checkPanel(page, "API access");
        for (const [label, title] of [
          ["Docs", "Cursor setup guide"],
          ["GitHub", "Cursor repository preview"],
        ]) {
          await button(page, label).click();
          const modal = page.getByRole("dialog", { name: title });
          await expect(modal).toBeVisible();
          await expect(modal.getByRole("link")).toHaveCount(0);
          await page.keyboard.press("Escape");
          await expect(modal).toBeHidden();
        }
        await button(page, "Get started").click();
        await checkPanel(page, "Workspace ready");
        await expect(
          button(page, id === 8 ? "Open Field Office" : "Open Birch Studio"),
        ).toBeVisible();
        await button(page, "Review setup").click();
        await expect(field(page, "Full name")).toHaveValue("Jess Lane");
      },
    );
  }
}
