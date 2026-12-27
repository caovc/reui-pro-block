import { expect, test, type Page } from "@playwright/test";
import { openEditor } from "./application-editor-helpers";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const menuItem = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440] as const) {
    test(
      "Member profile " +
        primitive +
        " " +
        width +
        "px updates annual activity and locates errors across tabs",
      async ({ page }) => {
        await openEditor(page, primitive, width, 5);
        const progress = page.getByRole("progressbar", { name: "Profile completion" });
        await expect(progress).toHaveAttribute("aria-valuenow", "92");
        const days = page.getByRole("group", { name: "2026 activity" });
        await expect(days.getByRole("button")).toHaveCount(41);
        const active = days.getByRole("button", { name: "Wednesday, Apr 22: 14 events" });
        await expect(active).toHaveAttribute("aria-pressed", "true");
        await active.press("ArrowRight");
        await expect(active).toHaveAttribute("aria-pressed", "false");
        await page.keyboard.press("ArrowLeft");
        await expect(active).toBeFocused();
        await page.getByRole("combobox", { name: "Activity year" }).click();
        await page.getByRole("option", { name: "2025", exact: true }).click();
        await expect(page.getByText("57 active days")).toBeVisible();
        await expect(
          page.getByRole("group", { name: "2025 activity" }).getByRole("button"),
        ).toHaveCount(57);
        const first = page.getByLabel("First Name", { exact: true });
        await first.fill(" ");
        await tab(page, "Organizations").click();
        const organization = page.getByLabel("Default Organization", { exact: true });
        await organization.fill(" ");
        await tab(page, "Security").click();
        const recovery = page.getByLabel("Recovery Email", { exact: true });
        await recovery.fill("broken");
        const privacy = page.getByRole("switch", {
          name: "Hide personal email from workspace members",
        });
        await privacy.click();
        const save = button(page, "Save Profile");
        await save.click();
        await expect(first).toBeFocused();
        await expect(page.getByText("Enter a first name.")).toBeVisible();
        await first.fill("Sage");
        await save.click();
        await expect(organization).toBeFocused();
        await organization.fill("Bricklane Studio");
        await save.click();
        await expect(recovery).toBeFocused();
        await expect(privacy).toBeChecked();
        await recovery.fill("sage@bricklane.example");
        await save.click();
        await expect(page.getByText("Profile saved in this preview.")).toBeVisible();
        await expect(page.getByRole("heading", { name: "Sage Kwon" })).toBeVisible();
        await tab(page, "Organizations").click();
        await expect(organization).toHaveValue("Bricklane Studio");
        await button(page, "Open actions for Launch Council").click();
        await menuItem(page, "Review settings").click();
        await expect(page.getByRole("dialog", { name: "Review settings" })).toContainText(
          "Launch Council",
        );
        await page.keyboard.press("Escape");
        await button(page, "Open profile actions").click();
        await menuItem(page, "Refresh identity data").click();
        await expect(progress).toHaveAttribute("aria-valuenow", "100");
        await tab(page, "Profile").click();
        await expect(page.getByText("57 active days")).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }

  test(
    "Member profile " +
      primitive +
      " 320px checks contact records, restores access and cancels edits",
    async ({ page }) => {
      await openEditor(page, primitive, 320, 5);
      const upload = page.locator('input[aria-label="Upload profile image"]');
      await upload.setInputFiles({
        name: "not-allowed.gif",
        mimeType: "image/gif",
        buffer: Buffer.from("Not a supported type"),
      });
      await expect(page.getByRole("alert")).toContainText("not-allowed.gif");
      await button(page, "Add Email").click();
      const add = page.getByRole("dialog", { name: "Add Email" });
      const address = add.getByLabel("Email address");
      await address.fill("IRIS.KWON@bricklane.example");
      await address.press("Enter");
      await expect(add.getByText("This email is already linked.")).toBeVisible();
      await address.fill("sample@bricklane.example");
      await add.getByRole("button", { name: "Add Email" }).click();
      const more = button(page, "Open actions for sample@bricklane.example");
      await expect(more).toBeVisible();
      await button(page, "Save Profile").click();
      await more.click();
      await menuItem(page, "Remove record").click();
      await page
        .getByRole("dialog", { name: "Remove record?" })
        .getByRole("button", { name: "Remove record" })
        .click();
      await expect(more).toHaveCount(0);
      await button(page, "Discard changes").click();
      await expect(more).toBeVisible();
      await button(page, "Open profile actions").click();
      await menuItem(page, "Suspend access").click();
      await button(page, "Suspend access").click();
      await expect(page.getByText("Access suspended.")).toBeVisible();
      await button(page, "Open profile actions").click();
      await menuItem(page, "Restore access").click();
      await button(page, "Restore access").click();
      await expect(page.getByText("Access restored.")).toBeVisible();
      const preview = button(page, "Profile payload preview");
      await preview.click();
      const payload = page.getByRole("dialog", { name: "Profile payload preview" });
      await expect(payload.getByRole("button", { name: "Download profile.json" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(preview).toBeFocused();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    },
  );
}
