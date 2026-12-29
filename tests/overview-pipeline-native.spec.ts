import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";
import { button, record, dialog } from "./members-helpers";
import { checkStockPage as checkLocal, closeSheet, sheet, exportStock } from "./stock-helpers";

checkLocal();
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "solution-crm-1 " +
        primitive +
        " " +
        width +
        "px opportunity lifecycle, pipeline charts and stage filters",
      async ({ page }) => {
        await openSolution(page, primitive, width, "crm", 1);
        const root = page.getByRole("main", { name: "CRM Sales Dashboard" });
        await expect(root).toContainText("$1.94M");
        await expect(root).toContainText("42 open deals");
        await expect(root.locator('[data-slot="card"]')).toHaveCount(3);
        await root.getByRole("group", { name: /Open Pipeline. Arrow keys/ }).press("End");
        const rows = root.locator("tbody tr[data-row-id]");
        await expect(rows).toHaveCount(10);
        await expect(rows.first()).toContainText("22-day close window");
        await expect(rows.first().locator('[data-slot="progress-circle"]')).toContainText("34%");
        await button(root, "Go to next page").click();
        await expect(rows).toHaveCount(5);
        const search = root.getByRole("textbox", { name: "Search deals" });
        await search.fill("Sana");
        await expect(rows).toHaveCount(2);
        await button(root, "Filters").press("Enter");
        await page.getByRole("menuitemcheckbox", { name: "Discovery" }).click();
        await expect(rows).toHaveCount(1);
        await expect(rows.first()).toContainText("Arc Education");
        await page.keyboard.press("Escape");
        await button(root, "Favorite Arc Education").press("Enter");
        await expect(button(root, "Unfavorite Arc Education")).toHaveAttribute(
          "aria-pressed",
          "true",
        );
        const open = button(root, "Open Arc Education");
        await open.click();
        const details = await sheet(page, "Arc Education");
        await expect(details).toContainText("$36,000");
        await closeSheet(details, open);
        const action = async (label: string, trigger = "More options") => {
          await button(root, trigger).press("Enter");
          await page.getByRole("menuitem", { name: label, exact: true }).click();
        };
        if (width === 320) {
          await action("Clone", "More actions for Arc Education");
          await expect(rows.first()).toContainText("Arc Education (copy)");
          await expect(root).toContainText("43 open deals");
          await action("Archive", "More actions for Arc Education (copy)");
          await button(page.getByRole("alertdialog", { name: "Archive deal?" }), "Archive").click();
          await expect(root).toContainText("42 open deals");
          await action("Settings");
          const settings = await dialog(page, "Pipeline settings");
          await settings.getByRole("switch", { name: "Show archived deals" }).click();
          await button(settings, "Apply").click();
          await expect(rows).toHaveCount(1);
          await expect(rows.first()).toContainText("Arc Education (copy)");
        } else if (width === 390) {
          await button(root, "Invite sales teammate").click();
          const form = await dialog(page, "Invite teammate");
          await expect(button(form, "Send invite")).toBeDisabled();
          await form.getByLabel("Teammate email").fill("avia@bricklane.example");
          await button(form, "Send invite").click();
          await expect(form).toBeHidden();
          await expect(root.getByText("+7", { exact: true })).toBeVisible();
          await button(root, "More options").click();
          const csv = await exportStock(
            page.getByRole("menuitem", { name: "Export", exact: true }),
            "pipeline.csv",
          );
          expect(csv.join("\n")).toContain("Arc Education");
          expect(csv.join("\n")).not.toContain("Cedar Logistics");
        } else {
          await button(root, "Add Deal").last().press("Enter");
          const form = await dialog(page, "Add Deal");
          await button(form, "Create deal").click();
          await expect(form.getByRole("alert")).toContainText("account");
          await form.getByLabel("Account name").fill("Birch Station");
          await button(form, "Create deal").click();
          await expect(root).toContainText("43 open deals");
          await expect(record(root, "Birch Station")).toContainText("25% probability");
          await button(root, "Open Birch Station").click();
          await button(await sheet(page, "Birch Station"), "Edit deal").click();
          const edit = await dialog(page, "Edit deal");
          await edit.getByLabel("Probability (%)").fill("88");
          await button(edit, "Save changes").click();
          await expect(record(root, "Birch Station")).toContainText("88% probability");
        }
      },
    );
  }
}
