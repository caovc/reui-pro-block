import { expect, test } from "@playwright/test";
import { openEditor } from "./application-editor-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440] as const) {
    test(
      "Customer onboarding " +
        primitive +
        " " +
        width +
        "px updates the plan and restores saved owners",
      async ({ page }) => {
        await openEditor(page, primitive, width, 10);
        const form = page.getByRole("form");
        const create = form.getByRole("button", { name: "Create Plan", exact: true });
        const company = form.getByLabel("Company Name", { exact: true });
        const workspace = form.getByLabel("Workspace URL", { exact: true });
        const chips = form.locator('[data-slot="combobox-chip"]');
        const samples = form.getByRole("switch", { name: "Include Sample Data" });
        await expect(chips).toHaveCount(2);
        await company.fill(" ");
        await create.click();
        await expect(company).toBeFocused();
        await expect(form.getByText("Enter a company name.")).toBeVisible();
        await company.fill("Studio Shore");
        await workspace.fill("shore/work");
        await create.click();
        await expect(workspace).toBeFocused();
        await expect(workspace).toHaveAttribute("aria-invalid", "true");
        await workspace.fill("shore");
        const initial = form.getByRole("radio", { name: "Pipeline" });
        const support = form.getByRole("radio", { name: "Support" });
        await initial.focus();
        await page.keyboard.down("ArrowDown");
        try {
          await expect(support).toBeFocused();
          await expect(support).toBeChecked();
        } finally {
          await page.keyboard.up("ArrowDown");
        }
        await expect(support).toBeFocused();
        await expect(support).toBeChecked();
        for (const [label, value] of [
          ["Team Size", "1-10 people"],
          ["Launch Window", "This week"],
          ["Starter Template", "Customer success"],
          ["First Source", "Help desk"],
        ] as const) {
          const select = form.getByRole("combobox", { name: label, exact: true });
          await select.click();
          await page.getByRole("option", { name: value, exact: true }).click();
          await expect(select).toHaveText(value);
        }
        for (const owner of ["Eli Ford", "Noor Patel"]) {
          await chips
            .filter({ hasText: owner })
            .locator('[data-slot="combobox-chip-remove"]')
            .click();
        }
        const owners = form.getByRole("combobox", { name: "Owners" });
        await create.click();
        await expect(owners).toBeFocused();
        await expect(form.getByText("Choose at least one owner.")).toBeVisible();
        await owners.fill("Mae");
        await page.getByRole("option", { name: "Mae Cruz" }).click();
        await page.keyboard.press("Escape");
        await expect(chips).toHaveText(["Mae Cruz"]);
        const summary = form.getByText("1-10 people team · This week launch · 1 owner");
        if (width === 1440) await expect(summary).toBeVisible();
        else await expect(summary).toBeHidden();
        await samples.click();
        await form.getByLabel("Setup Notes").fill("Only import closed tickets");
        const save = form.getByRole("button", { name: "Save Draft" });
        await save.click();
        await expect(form.getByRole("status")).toContainText("Draft saved");
        await company.fill("Discard me");
        await samples.click();
        await chips.locator('[data-slot="combobox-chip-remove"]').click();
        await form.getByRole("button", { name: "Restore Draft" }).click();
        await expect(chips).toHaveText(["Mae Cruz"]);
        await expect(company).toHaveValue("Studio Shore");
        await expect(samples).not.toBeChecked();
        await create.click();
        await expect(create).toBeDisabled();
        await expect(save).toBeDisabled();
        await expect(form.getByRole("status")).toContainText(
          "Studio Shore · Support · Help desk · No sample data",
        );
        await expect(create).toBeEnabled();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }

  test(
    "Customer onboarding " + primitive + " 320px supports wrapped multi-owner chips in dark mode",
    async ({ page }) => {
      await openEditor(page, primitive, 320, 10);
      const form = page.getByRole("form");
      await form.getByRole("combobox", { name: "Owners" }).fill("Sofia");
      await page.getByRole("option", { name: "Sofia Bell" }).click();
      await page.keyboard.press("Escape");
      await expect(form.locator('[data-slot="combobox-chip"]')).toHaveCount(3);
      await form.getByRole("button", { name: "Create Plan" }).click();
      await expect(form.getByRole("status")).toContainText("Briar Studio");
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    },
  );
}
