import { expect, test, type Locator, type Page } from "@playwright/test";
import { openEditor } from "./application-editor-helpers";
const button = (scope: Page | Locator, name: string) =>
  scope.getByRole("button", { name, exact: true });

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(
      "form-8 " +
        primitive +
        " " +
        width +
        "px copies safe settings, reveals a local example and confirms key changes",
      async ({ page, context }) => {
        await context.grantPermissions(["clipboard-read", "clipboard-write"]);
        await openEditor(page, primitive, width, 8);
        const rows = page.getByRole("list", { name: "Workspace keys" }).getByRole("listitem");
        await expect(rows).toHaveCount(4);
        const value = page.getByRole("textbox", { name: "Server default value" });
        await expect(value).toHaveValue(/^demo_server_•+$/);
        await button(page, "Reveal Server default").click();
        await expect(value).toHaveValue("demo_server_production_002_v1");
        const copy = () => page.evaluate(() => navigator.clipboard.readText());
        await button(page, "Copy Server default").click();
        await expect.poll(copy).toBe("demo_server_production_002_v1");
        await page.getByRole("combobox", { name: "Select framework stack" }).click();
        await page.getByRole("option", { name: "React SPA", exact: true }).click();
        await button(page, "Copy environment snippet").click();
        await expect
          .poll(copy)
          .toBe(
            "VITE_BRICKLANE_PUBLISHABLE_KEY=demo_publishable_production_001_v1\nVITE_BRICKLANE_API_URL=https://api.bricklane.example/v1",
          );
        await button(page, "Rotate Server default").click();
        const dialog = page.getByRole("dialog");
        await button(dialog, "Cancel").click();
        await expect(value).toHaveValue("demo_server_production_002_v1");
        await button(page, "Rotate Server default").click();
        await button(dialog, "Rotate key").click();
        await expect(dialog).toBeHidden();
        await expect(value).toHaveValue(/^demo_server_•+$/);
        await button(page, "Reveal Server default").click();
        await expect(value).toHaveValue("demo_server_production_002_v2");
        await button(page, "Revoke Server default").click();
        await page.keyboard.press("Escape");
        await expect(button(page, "Revoke Server default")).toBeFocused();
        await expect(rows).toHaveCount(4);
        await button(page, "Revoke Server default").click();
        await button(dialog, "Revoke key").click();
        await expect(rows).toHaveCount(3);
        await expect(value).toHaveCount(0);
        await expect(button(page, "Add Key")).toBeFocused();
        await button(page, "Dismiss").click();
        await expect(page.getByText("Keep secret keys server-side")).toHaveCount(0);
      },
    );
  }

  test(
    "form-8 " +
      primitive +
      " 320px keeps invalid drafts open and restores focus after adding an example",
    async ({ page }) => {
      await openEditor(page, primitive, 320, 8);
      const add = button(page, "Add Key");
      await add.click();
      const dialog = page.getByRole("dialog", { name: "Create API Key" });
      const create = button(dialog, "Create Key");
      await create.click();
      await expect(dialog).toContainText("Enter a name");
      const input = dialog.getByRole("textbox", { name: "Key name" });
      await input.fill("server default");
      await create.click();
      await expect(dialog).toContainText("unique key name");
      await input.fill("  Sample processing  ");
      await dialog.getByRole("combobox", { name: "Stack", exact: true }).click();
      await page.getByRole("option", { name: "Python", exact: true }).click();
      await dialog.getByRole("checkbox", { name: "Write billing" }).click();
      expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
      await create.click();
      await expect(dialog).toBeHidden();
      await expect(add).toBeFocused();
      const row = page.getByRole("listitem").filter({ hasText: "Sample processing" });
      await expect(row).toContainText("Write billing");
      await expect(row).toContainText("Python");
      await expect(row).toContainText("90 days");
      await expect(page.getByText("5 keys", { exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    },
  );
}
