import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "Invoice recovery, assignment, void, customer handoff and creation " +
        primitive +
        " " +
        width +
        "px",
      async ({ page }) => {
        await openSolution(page, primitive, width, "billing", 1);
        const button = (name: string) => page.getByRole("button", { name, exact: true });
        const dialog = (name: string) => page.getByRole("dialog", { name, exact: true });
        const action = (name: string) => page.getByRole("menuitem", { name, exact: true });
        const rows = page.getByRole("row");
        const first = "INV-45610";
        const menu = button("Invoice actions for " + first);

        await expect(
          page.getByRole("heading", { name: "Invoice Ledger", exact: true }),
        ).toBeVisible();
        await expect(rows).toHaveCount(7);
        await expect(page.getByText("$29,130 outstanding", { exact: true })).toBeVisible();
        await button("View statement").press("Enter");
        await expect(dialog("June 2026 statement")).toContainText("$49,460");
        await page.keyboard.press("Escape");
        await expect(button("View statement")).toBeFocused();

        await button("View past due").click();
        await expect(rows).toHaveCount(3);
        await expect(rows.nth(1)).toContainText("18d overdue");
        await button("Manage customers").press("Enter");
        await expect(button("Back to invoices")).toBeFocused();
        await expect(button("Add customer")).toBeVisible();
        await button("Back to invoices").press("Enter");
        await expect(button("Manage customers")).toBeFocused();
        await expect(rows).toHaveCount(3);
        await button("Start recovery").click();
        await page.getByRole("alertdialog").getByRole("button", { name: "Start recovery" }).click();
        await expect(button("Recovery active")).toBeDisabled();
        await page.getByRole("checkbox", { name: "Select all visible records" }).click();
        await button("Update selected").click();
        const bulk = dialog("Update selected invoices");
        await bulk.getByRole("combobox", { name: "Collector" }).click();
        await page.getByRole("option", { name: "Ren Alvarez", exact: true }).click();
        await bulk.getByRole("checkbox", { name: "Queue payment reminders" }).click();
        await bulk.getByRole("button", { name: "Apply selected" }).click();
        await expect(rows.nth(1)).toContainText("Ren Alvarez");
        await expect(rows.nth(2)).toContainText("Ren Alvarez");
        await menu.click();
        await action("View invoice").click();
        const details = dialog("Birchway Fitness");
        await expect(details).toContainText("Recovery started in this preview.");
        await expect(details).toContainText("Local reminder queued for Ren Alvarez.");
        await details.getByRole("button", { name: "Send reminder" }).click();
        await expect(
          details.getByText("Local reminder queued for Ren Alvarez.", { exact: true }),
        ).toHaveCount(2);
        await page.keyboard.press("Escape");
        await expect(menu).toBeFocused();
        await menu.click();
        await action("Void invoice").click();
        await page.getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();
        await expect(rows).toHaveCount(3);
        await expect(menu).toBeFocused();
        await menu.click();
        await action("Void invoice").click();
        await page.getByRole("alertdialog").getByRole("button", { name: "Void invoice" }).click();
        await expect(rows).toHaveCount(2);
        await expect(page.getByText("$28,270 outstanding", { exact: true })).toBeVisible();
        const pending = page.waitForEvent("download");
        await button("Export").click();
        const download = await pending;
        expect(download.suggestedFilename()).toBe("invoice-ledger.csv");
        const csv = await readFile(await download.path(), "utf8");
        expect(csv).toContain("INV-45611");
        expect(csv).not.toContain(first);
        await button("Clear").click();
        await button("New invoice").click();
        const editor = dialog("New invoice");
        await editor.getByRole("button", { name: "Create invoice" }).click();
        await expect(editor.getByRole("alert")).toContainText("Enter an amount");
        await editor.getByLabel("Amount (USD)", { exact: true }).fill("249.95");
        await editor.getByLabel("Memo", { exact: true }).fill("Sample renewal");
        await editor.getByRole("button", { name: "Create invoice" }).click();
        await expect(editor).toHaveCount(0);
        await expect(rows.nth(1)).toContainText("Sample renewal");
        await expect(rows.nth(1)).toContainText("$249.95");
        await expect(page.getByText("$28,519.95 outstanding", { exact: true })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
