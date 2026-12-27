import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "settings-14 " +
        primitive +
        " " +
        width +
        "px sorts and paginates 31 APIs, assigns teams and rotates only a demo key",
      async ({ page, context }) => {
        await context.grantPermissions(["clipboard-read", "clipboard-write"]);
        await openPreference(page, primitive, width, "settings", 14);
        const view = page.locator('[data-preference="settings-14"]');
        const button = (name: string) => view.getByRole("button", { name, exact: true });
        const rows = view.locator("tbody tr");
        const first = rows.first();
        const dialog = page.getByRole("dialog");
        const check = (name: string) => view.getByRole("switch", { name, exact: true });
        const enabled = check("Enable AI Meeting Notes");
        await expect(rows).toHaveCount(10);
        await expect(first).toContainText("AI Meeting Notes");
        await expect(view).toContainText("1 - 10 of 31");
        await expect(first).toContainText("demo_webhook_sample_001_v1");
        await first.getByRole("button", { name: "Copy API key" }).click();
        await expect
          .poll(() => page.evaluate(() => navigator.clipboard.readText()))
          .toBe("demo_webhook_sample_001_v1");
        await expect(enabled).not.toBeChecked();
        await enabled.press("Space");
        await expect(enabled).toBeChecked();
        await check("Pause all").click();
        await expect(enabled).toBeDisabled();
        await expect(enabled).not.toBeChecked();
        await button("Go to page 2").click();
        await expect(rows.first().getByRole("switch")).toBeDisabled();
        await check("Pause all").click();
        await button("Go to page 1").click();
        await expect(enabled).toBeChecked();
        await expect(check("Enable Async Feedback")).not.toBeChecked();
        await first.getByRole("checkbox").click();
        await expect(button("Clear selection (1)")).toBeVisible();
        await button("Positions").click();
        await dialog.getByRole("combobox", { name: "Responsible team" }).click();
        await page.getByRole("option", { name: "Finance" }).click();
        await dialog.getByRole("button", { name: "Assign team" }).click();
        await expect(view.getByRole("status")).toHaveText("Assigned 1 to Finance.");
        await expect(first.getByRole("checkbox")).not.toBeChecked();
        await button("Edit AI Meeting Notes").click();
        await expect(dialog.getByRole("combobox", { name: "Responsible team" })).toContainText(
          "Finance",
        );
        const save = dialog.getByRole("button", { name: "Save changes" });
        const input = dialog.getByRole("textbox", { name: "Integration name" });
        await input.fill("Async Feedback");
        await expect(save).toBeDisabled();
        await input.fill("AI Meeting Notes");
        await dialog.getByRole("button", { name: "Rotate demo key" }).click();
        await expect(dialog).toContainText("demo_webhook_sample_001_v2");
        await save.click();
        await expect(first).toContainText("demo_webhook_sample_001_v2");
        await first.getByRole("button", { name: "Copy API key" }).click();
        await expect
          .poll(() => page.evaluate(() => navigator.clipboard.readText()))
          .toBe("demo_webhook_sample_001_v2");
        await button("Daily Calls").click();
        await page.getByRole("menuitem", { name: "Desc", exact: true }).click();
        await expect(view.locator('th[data-col-id="calls"]')).toHaveAttribute(
          "aria-sort",
          "descending",
        );
        await expect(first).toContainText("Release Stream");
        await expect(first).toContainText("26,700");
        await button("Go to page 4").click();
        await expect(rows).toHaveCount(1);
        await expect(first).toContainText("Team Calls");
        await button("Integration").click();
        await page.getByRole("menuitem", { name: "Asc", exact: true }).click();
        await expect(first).toContainText("AI Meeting Notes");
        await view.getByRole("combobox", { name: "Rows per page" }).click();
        await page.getByRole("option", { name: "5", exact: true }).click();
        await expect(rows).toHaveCount(5);
        await view.getByRole("checkbox", { name: "Select all", exact: true }).click();
        await expect(button("Clear selection (5)")).toBeVisible();
        await button("Clear selection (5)").click();
        await expect(first.getByRole("checkbox")).not.toBeChecked();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
