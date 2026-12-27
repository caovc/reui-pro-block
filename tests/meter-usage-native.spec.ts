import { readFile } from "node:fs/promises";
import { strFromU8, unzipSync } from "fflate";
import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "Usage meter tree, date range, inspector and real exports " + primitive + " " + width + "px",
      async ({ page, context }) => {
        await context.grantPermissions(["clipboard-read", "clipboard-write"]);
        await openSolution(page, primitive, width, "billing", 7);
        const button = (name: string) => page.getByRole("button", { name, exact: true });
        const tree = (name: string) => page.getByRole("treeitem", { name, exact: true });
        const rows = page.getByRole("row");
        await expect(page.getByRole("heading", { name: "Usage Ledger" })).toBeVisible();
        await expect(page.getByText("40 Events", { exact: true })).toBeVisible();
        await tree("Usage Volume").click();
        await expect(tree("Storage")).toHaveCount(0);
        await tree("Usage Volume").press("ArrowRight");
        await expect(tree("Storage")).toBeVisible();
        await tree("Storage").press("Enter");
        await expect(tree("Storage")).toHaveAttribute("aria-selected", "true");
        await expect(page.getByText("10 Events", { exact: true })).toBeVisible();
        await expect(rows.nth(1)).toContainText("230 GB");
        await button("Select usage period").click();
        const calendar = page.getByRole("grid");
        await calendar.getByText("11", { exact: true }).click();
        await calendar.getByText("12", { exact: true }).click();
        await expect(button("Select usage period")).toHaveText("Jun 11 to Jun 12");
        await expect(rows).toHaveCount(7);
        const id = "UEV-73510";
        const menu = button("Usage event actions for " + id);
        await menu.click();
        await page.getByRole("menuitem", { name: "View Event" }).click();
        const details = page.getByRole("dialog", { name: id, exact: true });
        await expect(details).toContainText("Storage · MTR-STORAGE");
        await expect(details).toContainText("$115.00");
        await page.keyboard.press("Escape");
        await expect(menu).toBeFocused();
        await menu.click();
        await page.getByRole("menuitem", { name: "Copy ID" }).click();
        await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(id);
        await page.getByRole("checkbox", { name: "Select " + id, exact: true }).click();
        for (const [format, extension] of [
          ["CSV", "csv"],
          ["Excel", "xlsx"],
          ["PDF", "pdf"],
        ]) {
          await button("Export").click();
          const dialog = page.getByRole("dialog", { name: "Export usage events" });
          await expect(dialog).toContainText("Storage");
          await dialog.getByRole("radio", { name: format, exact: true }).click();
          const pending = page.waitForEvent("download");
          await dialog.getByRole("button", { name: "Export " + format }).click();
          const download = await pending;
          expect(download.suggestedFilename()).toBe("usage-events." + extension);
          const bytes = await readFile(await download.path());
          const content =
            extension === "xlsx"
              ? strFromU8(unzipSync(bytes)["xl/worksheets/sheet1.xml"])
              : bytes.toString("utf8");
          expect(content).toContain(id);
          expect(content).not.toContain("UEV-73509");
          if (extension === "pdf") expect(content.startsWith("%PDF-")).toBe(true);
          await expect(button("Export")).toBeFocused();
        }
        await tree("GPU Minutes").click();
        await expect(page.getByText("No usage events", { exact: true })).toBeVisible();
        await expect(button("Export")).toBeDisabled();
        await button("Reset filters").click();
        await expect(tree("All Meters")).toHaveAttribute("aria-selected", "true");
        await expect(page.getByText("40 Events", { exact: true })).toBeVisible();
        await button("View settings").click();
        await page.getByRole("menuitemcheckbox", { name: "Subscription", exact: true }).click();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("columnheader", { name: "Subscription" })).toHaveCount(0);
        await button("Go to next page").click();
        await expect(rows.nth(1)).toContainText("Storage");
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
