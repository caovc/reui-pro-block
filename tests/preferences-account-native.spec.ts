import { test, expect, type Page } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

async function accountTab(page: Page, label: string) {
  await page.getByRole("tab", { name: label, exact: true }).click();
  const panel = page.getByRole("tabpanel", { name: label, exact: true });
  await expect(panel).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  return panel;
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440] as const) {
    test(
      "Account settings " +
        primitive +
        " " +
        width +
        "px profile validation and quiet hour updates stay local",
      async ({ page }) => {
        await openPreference(page, primitive, width, "settings", 7);
        const profile = page.getByRole("tabpanel", { name: "My Profile", exact: true });
        await profile.getByRole("button", { name: "Update", exact: true }).click();
        const name = profile.getByRole("textbox", { name: "Full name", exact: true });
        await expect(name).toBeFocused();
        await name.fill("Jamie West");
        const website = profile.getByRole("textbox", { name: "Website", exact: true });
        await website.fill("wrong");
        const save = profile.getByRole("button", { name: "Save changes" });
        await save.click();
        await expect(website).toBeFocused();
        await expect(website).toHaveAttribute("aria-invalid", "true");
        await website.fill("https://studio.example/site");
        await save.click();
        await expect(website).toHaveValue("studio.example/site");
        await name.fill("Not saved");
        const notices = await accountTab(page, "Notifications");
        const start = notices.getByLabel("Start", { exact: true });
        const end = notices.getByLabel("End", { exact: true });
        await start.click();
        await page.getByRole("option", { name: "10:00 PM", exact: true }).click();
        await expect(end).toContainText("8:00 AM");
        const digest = notices.getByRole("switch", { name: "Weekly digest", exact: true });
        await digest.click();
        await expect(notices.getByLabel("Digest cadence", { exact: true })).toBeDisabled();
        await notices.getByRole("button", { name: "Save preferences" }).click();
        await expect(notices.getByRole("status")).toHaveText("Preferences saved locally.");
        await accountTab(page, "My Profile");
        await expect(name).toHaveValue("Not saved");
        await profile.getByRole("button", { name: "Cancel" }).click();
        await expect(name).toHaveValue("Jamie West");
        await accountTab(page, "Notifications");
        await expect(start).toContainText("10:00 PM");
        await notices.getByRole("button", { name: "Reset" }).click();
        await expect(digest).toBeChecked();
        await expect(start).toContainText("8:00 PM");
      },
    );

    test(
      "Account settings " +
        primitive +
        " " +
        width +
        "px local password checks, session undo and account reset",
      async ({ page }) => {
        await openPreference(page, primitive, width, "settings", 7);
        const tab = page.getByRole("tab", { name: "My Profile", exact: true });
        await tab.press(width < 768 ? "ArrowRight" : "ArrowDown");
        const security = page.getByRole("tabpanel", { name: "Security", exact: true });
        const form = security.getByRole("form", { name: "Change password" });
        const current = form.getByLabel("Current password", { exact: true });
        const next = form.getByLabel("New password", { exact: true });
        const confirm = form.getByLabel("Confirm password", { exact: true });
        const update = form.getByRole("button", { name: "Update password" });
        await current.fill("fictional preview sample");
        await next.fill("short");
        await confirm.fill("other");
        await update.click();
        await expect(next).toBeFocused();
        await expect(confirm).toHaveAttribute("aria-invalid", "true");
        await next.fill("second preview sample");
        await confirm.fill("second preview sample");
        await update.click();
        await expect(form.getByRole("status")).toContainText("Preview check passed.");
        for (const input of [current, next, confirm]) await expect(input).toHaveValue("");
        const phone = security.getByRole("textbox", { name: "Recovery phone" });
        await phone.fill("23");
        await expect(phone).toHaveAttribute("aria-invalid", "true");
        await phone.fill("212 555 0159");
        await current.fill("discard this preview sample");
        await accountTab(page, "My Profile");
        await accountTab(page, "Security");
        await expect(current).toHaveValue("");
        await expect(phone).toHaveValue("212 555 0159");
        const safari = security.getByRole("group", { name: "Safari on iPhone", exact: true });
        const revoke = safari.getByRole("button", { name: "Revoke", exact: true });
        await revoke.click();
        const warning = page.getByRole("alertdialog", { name: "Revoke session?" });
        await expect(warning).toContainText("Safari on iPhone");
        await page.keyboard.press("Escape");
        await expect(revoke).toBeFocused();
        await revoke.click();
        await warning.getByRole("button", { name: "Revoke session", exact: true }).click();
        await expect(safari).toHaveCount(0);
        await expect(security.getByRole("group", { name: "Firefox on Windows" })).toContainText(
          "New York",
        );
        await security.getByRole("button", { name: "Undo" }).click();
        await expect(safari).toBeVisible();
        await security.getByRole("button", { name: "Delete account", exact: true }).click();
        await page
          .getByRole("alertdialog")
          .getByRole("button", { name: "Delete preview account" })
          .click();
        await expect(page.getByRole("heading", { name: "Preview account cleared" })).toBeVisible();
        await page.getByRole("button", { name: "Start a new preview" }).click();
        await expect(tab).toHaveAttribute("aria-selected", "true");
        await accountTab(page, "Security");
        await expect(phone).toHaveValue("415 555 0148");
      },
    );
  }

  test(
    "Account settings " +
      primitive +
      " 320px validates invoices and only offers a built-in demo card",
    async ({ page }) => {
      await openPreference(page, primitive, 320, "settings", 7);
      const panel = await accountTab(page, "Billing");
      await panel.getByRole("button", { name: "Switch to Team" }).click();
      const dialog = page.getByRole("dialog", { name: "Manage plan", exact: true });
      await expect(dialog).toContainText("$79");
      await dialog.getByRole("button", { name: "Switch plan" }).click();
      await expect(panel.getByRole("button", { name: "Manage Team" })).toBeFocused();
      const form = panel.getByRole("form", { name: "Billing details" });
      const email = form.getByRole("textbox", { name: "Billing email", exact: true });
      const company = form.getByRole("textbox", { name: "Company name", exact: true });
      const update = form.getByRole("button", { name: "Update billing", exact: true });
      await email.fill("missing-domain");
      await company.fill("");
      await update.click();
      await expect(email).toBeFocused();
      await expect(company).toHaveAttribute("aria-invalid", "true");
      await email.fill("receipts@studio.example");
      await company.fill("Studio Works");
      await form.getByLabel("Country", { exact: true }).click();
      await page.getByRole("option", { name: "Germany", exact: true }).click();
      const card = form.getByRole("button", { name: "Update", exact: true });
      await card.click();
      const add = page.getByRole("dialog", { name: "Add company card", exact: true });
      await expect(add.locator("input")).toHaveCount(0);
      await add.getByRole("button", { name: "Use demo card" }).click();
      await expect(card).toBeFocused();
      await expect(form).toContainText("9142");
      await update.click();
      await expect(form.getByRole("status")).toHaveText("Billing details updated locally.");
      await accountTab(page, "My Profile");
      await accountTab(page, "Billing");
      await expect(email).toHaveValue("receipts@studio.example");
      await expect(form.getByLabel("Country", { exact: true })).toContainText("Germany");
      await card.click();
      await page.getByRole("button", { name: "Remove demo card", exact: true }).click();
      await expect(form).toContainText("Visa ending in 4242");
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    },
  );
}
