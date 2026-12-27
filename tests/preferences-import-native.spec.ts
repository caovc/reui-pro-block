import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "settings-1 " +
        primitive +
        " " +
        width +
        "px limits choices, changes destination, reviews and undoes a two-step import",
      async ({ page }) => {
        await openPreference(page, primitive, width, "settings", 1);
        const view = page.locator('[data-preference="settings-1"]');
        const button = (name: string) => view.getByRole("button", { name, exact: true });
        const pick = (name: string) => view.getByRole("checkbox", { name, exact: true });
        await expect(view.getByRole("checkbox")).toHaveCount(9);
        await button("Next step").click();
        await expect(view.getByRole("alert")).toHaveText(
          "Select at least one service to continue.",
        );
        await pick("Stripe").press("Space");
        await expect(pick("Stripe")).toBeChecked();
        await view.getByText("Supabase", { exact: true }).click();
        await expect(pick("Supabase")).toBeChecked();
        await pick("OpenAI").click();
        await expect(pick("OpenAI")).not.toBeChecked();
        await expect(view.getByRole("alert")).toContainText("Choose up to 2 services.");
        await pick("Supabase").click();
        await pick("Anthropic").click();
        await expect(view.getByRole("checkbox", { checked: true })).toHaveCount(2);
        await button("Go back").click();
        const destination = page.getByRole("dialog", { name: "Import destination" });
        await destination.getByRole("combobox", { name: "Task destination" }).click();
        await page.getByRole("option", { name: "Team review" }).click();
        await destination.getByRole("button", { name: "Choose services" }).click();
        await expect(button("Go back")).toBeFocused();
        const next = view.getByRole("button", { name: /\(2\).*Next step/ });
        await next.click();
        const dialog = page.getByRole("dialog", { name: "Review import" });
        await expect(dialog).toContainText("Team review");
        await expect(dialog).toContainText("Check the March invoices");
        const submit = dialog.getByRole("button", { name: "Import sample tasks" });
        await expect(submit).toBeDisabled();
        await dialog.getByRole("checkbox", { name: /Confirm the two-step/ }).click();
        await expect(submit).toBeEnabled();
        await dialog.getByRole("button", { name: "Go back" }).click();
        await expect(next).toBeFocused();
        await next.click();
        await expect(submit).toBeDisabled();
        await dialog.getByRole("checkbox", { name: /Confirm the two-step/ }).press("Space");
        await submit.click();
        await expect(view.getByRole("status")).toContainText("Imported to Team review");
        await expect(view.getByRole("listitem")).toHaveText([
          "Check the March invoices",
          "Compare two draft summaries",
        ]);
        await button("Undo import").click();
        await expect(view.getByRole("listitem")).toHaveCount(0);
        await expect(pick("Anthropic")).toBeChecked();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
