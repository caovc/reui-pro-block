import { test, expect, type Locator, type Page } from "@playwright/test";
import { usageWorkbook } from "../src/blocks/data/meter-workbook";
import { openSolution } from "./application-solutions-helpers";
import { checkStockPage, chooseStock } from "./stock-helpers";
checkStockPage();

const button = (root: Locator, name: string) => root.getByRole("button", { name, exact: true });
const csv = (name: string, input: string) => ({
  name,
  mimeType: "text/csv",
  buffer: Buffer.from(input),
});
function wizard(page: Page) {
  const root = page.getByRole("form", { name: "CSV import wizard" });
  const next = button(root, "Next Step");
  const input = root.getByLabel("Source files", { exact: true });
  const selected = root.getByRole("list", { name: "Selected files" });
  const region = (name: string) => root.getByRole("region", { name, exact: true });
  return { root, next, input, selected, region };
}
for (const primitive of ["base", "radix"] as const)
  for (const width of [320, 390, 1440]) {
    const title = "solution-crm-6 " + primitive + " " + width + "px";
    test(title + " sample mapping, held rows and duplicate choices", async ({ page }) => {
      await openSolution(page, primitive, width, "crm", 6);
      const { root, next, selected, region } = wizard(page);
      await expect(selected.getByRole("listitem")).toHaveCount(2);
      await expect(selected).toContainText("1,248 rows");
      const progress = root.getByRole("tablist", { name: "Wizard progress" });
      await progress.getByRole("tab", { name: "Summary" }).press("Enter");
      const mapping = region("Map Columns");
      await expect(mapping.getByRole("alert")).toContainText("Owner needs a target field");
      await next.click();
      await expect(mapping.getByRole("heading")).toBeFocused();
      await chooseStock(mapping, "Map Owner", "Owner");
      await expect(mapping.getByRole("alert")).toHaveCount(0);
      await next.click();
      const preview = region("Preview Rows");
      await expect(
        preview.getByRole("table", { name: "Row preview" }).getByRole("row"),
      ).toHaveCount(6);
      for (const count of ["1,212 valid", "24 warnings", "12 errors"])
        await expect(preview.getByText(count, { exact: true })).toBeVisible();
      await next.click();
      const choices = region("Duplicate Handling");
      await expect(choices).toContainText("36 rows match an existing contact by email");
      await expect(choices.getByRole("radio", { name: /Skip existing/ })).toBeChecked();
      await next.click();
      const summary = region("Run Import");
      await expect(summary.getByRole("alert")).toContainText("1,176 contacts");
      await expect(summary.getByRole("alert")).toContainText("36 skipped, 12 errors held back");
      await button(root, "Back").click();
      const update = choices.getByRole("radio", { name: /Update existing/ });
      await update.click();
      await expect(update).toBeChecked();
      await next.click();
      await expect(summary.getByRole("alert")).toContainText("1,212 contacts");
      await button(root, "Import").click();
      const result = region("Import complete");
      await expect(result.getByRole("alert")).toContainText("1,176 created, 36 updated");
      await button(root, "Start another import").click();
      await expect(region("Upload Files")).toBeVisible();
      await expect(selected).toHaveCount(0);
      await next.click();
      await expect(root.getByRole("alert")).toContainText("Choose a CSV");
    });
    test(title + " file selection, malformed CSV and real duplicate keys", async ({ page }) => {
      await openSolution(page, primitive, width, "crm", 6);
      const { root, next, selected, input, region } = wizard(page);
      await button(root, "Remove account-logos.png").click();
      await expect(selected.getByRole("listitem")).toHaveCount(1);
      await input.setInputFiles(csv("bad.csv", "Name,Email\nonly-one"));
      await expect(selected.getByRole("alert")).toContainText("same number");
      await next.click();
      await expect(region("Upload Files")).toBeVisible();
      await button(root, "Remove bad.csv").click();
      const records =
        'Name,Email,Company,Owner,Phone\n"Morgan, Rose",rose@example.test,Cedar,Ana,14145550101\nSecond,ROSE@example.test,Juniper,Leo,14145550102';
      await input.setInputFiles(csv("local.csv", records));
      await expect(selected).toContainText("2 rows");
      const header = root.getByRole("switch", { name: "First row is a header" });
      await header.click();
      await expect(selected).toContainText("3 rows");
      await header.click();
      await expect(selected).toContainText("2 rows");
      await next.click();
      const map = region("Map Columns");
      await expect(map.getByRole("combobox", { name: "Map Owner" })).toContainText("Owner");
      await next.click();
      const preview = region("Preview Rows");
      await expect(preview.getByText("Morgan, Rose", { exact: true })).toBeVisible();
      await expect(preview.getByText("2 valid", { exact: true })).toBeVisible();
      await next.click();
      const duplicate = region("Duplicate Handling");
      await expect(duplicate).toContainText("1 row matches an existing contact by email");
      await button(root, "Back").click();
      await preview.getByRole("combobox", { name: "Unique key" }).click();
      await page.getByRole("option", { name: /^Phone/ }).click();
      await expect(preview.getByRole("combobox", { name: "Unique key" })).toContainText("Phone");
      await next.click();
      await expect(duplicate).toContainText("0 rows match an existing contact by phone");
      await next.click();
      await button(root, "Import").click();
      await expect(region("Import complete").getByRole("alert")).toContainText(
        "2 created, 0 updated",
      );
    });
    test(title + " import a local Excel deal and match it on a second pass", async ({ page }) => {
      await openSolution(page, primitive, width, "crm", 6);
      const { root, next, selected, input, region } = wizard(page);
      const blob = usageWorkbook([
        ["Name", "Company", "Owner", "Amount"],
        ["Expansion", "Local & Co", "Mira", 17200],
      ]);
      const file = {
        name: "local.xlsx",
        mimeType: blob.type,
        buffer: Buffer.from(await blob.arrayBuffer()),
      };
      await root.getByRole("combobox", { name: "Import into" }).click();
      await page.getByRole("option", { name: /^Deals/ }).click();
      for (let pass = 0; pass < 2; pass++) {
        await input.setInputFiles(file);
        await expect(selected).toContainText("1 row");
        await expect(root.getByRole("combobox", { name: "Import into" })).toContainText("Deals");
        await next.click();
        await expect(
          region("Map Columns").getByRole("combobox", { name: "Map Amount" }),
        ).toContainText("Deal value");
        await next.click();
        await expect(region("Preview Rows").getByText("Local & Co")).toBeVisible();
        await next.click();
        await expect(region("Duplicate Handling")).toContainText(
          pass ? "1 row matches" : "0 rows match",
        );
        await next.click();
        await button(root, "Import").click();
        await expect(region("Import complete").getByRole("alert")).toContainText(
          pass ? "0 created, 0 updated" : "1 created, 0 updated",
        );
        if (!pass) await button(root, "Start another import").click();
      }
      await expect(region("Import complete").getByText("Skipped", { exact: true })).toBeVisible();
    });
  }
