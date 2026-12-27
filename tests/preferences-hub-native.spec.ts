import { test, expect, type Page, type Locator } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

function hubNav(page: Page) {
  return page.getByRole("navigation", { name: "Profile settings", exact: true });
}
async function visitPanel(page: Page, name: string) {
  const button = hubNav(page).getByRole("button", { name, exact: true });
  await button.click();
  await expect(button).toHaveAttribute("aria-current", "page");
  const form = page.getByRole("form", { name, exact: true });
  await expect(form.getByRole("heading", { level: 1, name, exact: true })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  return form;
}
async function savePanel(form: Locator, name: string) {
  const save = form.getByRole("button", { name: "Save Changes", exact: true });
  await Promise.all([expect(form).toHaveAttribute("aria-busy", "true"), save.click()]);
  await expect(form.getByRole("status")).toHaveText(name + " saved in this preview.");
  await expect(save).toBeEnabled();
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440] as const) {
    test(
      "Settings hub " +
        primitive +
        " " +
        width +
        "px keyboard navigation and shared sign-in and session drafts",
      async ({ page }) => {
        await openPreference(page, primitive, width, "profile", 9);
        const nav = hubNav(page);
        const account = nav.getByRole("button", { name: "Account", exact: true });
        await expect(account).toHaveAttribute("aria-expanded", "true");
        await account.press("Enter");
        await expect(nav.getByRole("button", { name: "Sessions" })).toBeHidden();
        await account.press("Space");
        const sessionButton = nav.getByRole("button", { name: "Sessions" });
        await sessionButton.press("Enter");
        const heading = page.getByRole("heading", { name: "Sessions", level: 1 });
        await expect(heading).toBeFocused();
        await heading.press("Escape");
        await expect(sessionButton).toBeFocused();
        const sessions = page.getByRole("form", { name: "Sessions", exact: true });
        await sessions.getByLabel("Session Lifetime", { exact: true }).click();
        await page.getByRole("option", { name: "8 Hours", exact: true }).click();
        await sessions.getByRole("switch", { name: "Trusted Devices" }).click();
        const auth = await visitPanel(page, "Authentication");
        await expect(auth.getByLabel("Session Lifetime", { exact: true })).toContainText("8 Hours");
        await auth.getByLabel("Verification Method", { exact: true }).click();
        await page.getByRole("option", { name: "Verification Link", exact: true }).click();
        await savePanel(auth, "Authentication");
        await visitPanel(page, "Sessions");
        await expect(sessions.getByRole("switch", { name: "Trusted Devices" })).not.toBeChecked();
        await sessions.getByRole("button", { name: "Cancel" }).click();
        await expect(sessions.getByRole("switch", { name: "Trusted Devices" })).toBeChecked();
        await expect(sessions.getByLabel("Session Lifetime", { exact: true })).toContainText(
          "8 Hours",
        );
        const details = await visitPanel(page, "Profile Details");
        const email = details.getByRole("textbox", { name: /^Email Address/ });
        await email.fill("other@studio.example");
        await expect(details.getByText("Unverified", { exact: true })).toBeVisible();
        await details.getByRole("button", { name: "Cancel" }).click();
        await expect(details.getByText("Verified", { exact: true })).toBeVisible();
        const alerts = await visitPanel(page, "Notifications");
        await alerts.getByRole("switch", { name: "Product Updates" }).click();
        await visitPanel(page, "Authentication");
        await expect(auth.getByLabel("Verification Method", { exact: true })).toContainText(
          "Verification Link",
        );
        await visitPanel(page, "Notifications");
        await expect(alerts.getByRole("switch", { name: "Product Updates" })).toBeChecked();
      },
    );

    test(
      "Settings hub " +
        primitive +
        " " +
        width +
        "px enforces organization routing, member role and billing defaults",
      async ({ page }) => {
        await openPreference(page, primitive, width, "profile", 9);
        const org = await visitPanel(page, "Organization");
        const url = org.getByRole("textbox", { name: "Workspace URL" });
        await url.fill("wrong/route");
        const save = org.getByRole("button", { name: "Save Changes" });
        await save.click();
        await expect(url).toBeFocused();
        await expect(url).toHaveAttribute("aria-invalid", "true");
        await url.fill("Studio-7");
        await org.getByRole("switch", { name: "Verified Domain", exact: true }).click();
        await expect(org.getByLabel("Visibility", { exact: true })).toContainText("Invite Only");
        await savePanel(org, "Organization");
        await expect(url).toHaveValue("studio-7");
        const members = await visitPanel(page, "Members");
        const member = members.getByRole("radio", { name: "Member", exact: true });
        await expect(member).toBeChecked();
        await member.press("ArrowDown");
        const admin = members.getByRole("radio", { name: "Admin", exact: true });
        await expect(admin).toBeChecked();
        await expect(admin).toBeFocused();
        await admin.press("ArrowUp");
        await expect(member).toBeChecked();
        await expect(member).toBeFocused();
        await member.press("ArrowDown");
        await expect(admin).toBeChecked();
        await members.getByRole("button", { name: "Cancel" }).click();
        await expect(member).toBeChecked();
        const billing = await visitPanel(page, "Billing");
        await billing.getByLabel("Billing Cycle", { exact: true }).click();
        await page.getByRole("option", { name: "Monthly", exact: true }).click();
        const brand = await visitPanel(page, "Branding");
        const help = brand.getByRole("textbox", { name: "Support URL" });
        await help.fill("http://invalid.example");
        await brand.getByRole("button", { name: "Save Changes" }).click();
        await expect(help).toBeFocused();
        await brand.getByRole("button", { name: "Cancel" }).click();
        await visitPanel(page, "Billing");
        await expect(billing.getByLabel("Billing Cycle", { exact: true })).toContainText("Monthly");
        await billing.getByRole("button", { name: "Cancel" }).click();
        await expect(billing.getByLabel("Billing Cycle", { exact: true })).toContainText("Annual");
      },
    );
  }

  test(
    "Settings hub " + primitive + " 320px scopes, webhook input and local audit changes",
    async ({ page }) => {
      await openPreference(page, primitive, 320, "profile", 9);
      const api = await visitPanel(page, "API Keys");
      const scopes = api.getByRole("group", { name: "API key scopes" });
      await scopes.getByRole("checkbox", { name: "Read", exact: true }).uncheck();
      await scopes.getByRole("checkbox", { name: "Write", exact: true }).uncheck();
      await api.getByRole("button", { name: "Save Changes" }).click();
      await expect(scopes.getByRole("checkbox", { name: "Read", exact: true })).toBeFocused();
      await expect(api.getByText("Choose at least one default scope.")).toBeVisible();
      await scopes.getByRole("checkbox", { name: "Read", exact: true }).check();
      await savePanel(api, "API Keys");
      const webhooks = await visitPanel(page, "Webhooks");
      const endpoint = webhooks.getByRole("textbox", { name: "Endpoint URL" });
      await endpoint.fill("http://studio.example/events");
      await webhooks.getByRole("button", { name: "Save Changes" }).click();
      await expect(endpoint).toHaveAttribute("aria-invalid", "true");
      await endpoint.fill("https://studio.example/events");
      await savePanel(webhooks, "Webhooks");
      const log = await visitPanel(page, "Audit Log");
      const note = log.getByRole("textbox", { name: "Audit Note" });
      await note.fill("Quarterly preview");
      await log.getByRole("button", { name: "Cancel" }).click();
      await expect(note).not.toHaveValue("Quarterly preview");
      await visitPanel(page, "API Keys");
      await expect(scopes.getByRole("checkbox", { name: "Write", exact: true })).not.toBeChecked();
    },
  );
}
