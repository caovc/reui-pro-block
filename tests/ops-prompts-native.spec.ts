import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "Prompt queue filter, cards, transitions and export " + primitive + " " + width + "px",
      async ({ page, context }) => {
        await context.grantPermissions(["clipboard-read", "clipboard-write"]);
        await openSolution(page, primitive, width, "ai-ops", 3);
        const button = (name: string) => page.getByRole("button", { name, exact: true });
        const tab = (name: string) => page.getByRole("tab", { name, exact: true });
        const name = "Retention Health Brief";
        await expect(page.getByRole("heading", { name: "Prompt Queue" })).toBeVisible();
        await expect(page.getByRole("row")).toHaveCount(11);
        await button("Go to next page").click();
        await expect(page.getByRole("row")).toHaveCount(5);
        await button("Go to previous page").click();
        await button("Clear all").click();
        await button("Add prompt filter").click();
        for (const value of ["Risk", "is", "Critical"]) {
          await page.getByRole("option", { name: value, exact: true }).click();
        }
        await expect(page.getByRole("row")).toHaveCount(5);
        await button("Filter").click();
        await expect(page.getByRole("toolbar", { name: "Filters" })).toHaveCount(0);
        await expect(page.getByRole("row")).toHaveCount(5);
        await button("Filter").click();
        await page.locator('[aria-label="Card view"]').click();
        const stages = page.getByRole("progressbar", { name: "Prompt stage progress" });
        await expect(stages).toHaveCount(4);
        await expect(stages.first()).toHaveAttribute("aria-valuenow", "42");
        await button("Display").click();
        await page.getByRole("switch", { name: "Owner", exact: true }).click();
        await page.keyboard.press("Escape");
        await expect(page.getByText("Nora Quinn", { exact: true })).toHaveCount(0);
        await button("Display").click();
        await button("Reset display").click();
        await page.keyboard.press("Escape");
        await expect(page.getByText("Nora Quinn", { exact: true }).first()).toBeVisible();
        await button("Open " + name).press("Enter");
        const detail = page.getByRole("dialog", { name, exact: true });
        await expect(detail).toContainText("SAFE-1730");
        await detail.getByRole("button", { name: "Mark ready", exact: true }).click();
        await expect(detail).toContainText("Review required → Ready");
        await page.keyboard.press("Escape");
        await expect(button("Open " + name)).toBeFocused();
        await expect(stages.first()).toHaveAttribute("aria-valuenow", "82");
        await page.locator('[aria-label="List view"]').click();
        const actions = button("More actions for " + name);
        await actions.click();
        await page.getByRole("menuitem", { name: "Copy ID" }).click();
        await expect
          .poll(() => page.evaluate(() => navigator.clipboard.readText()))
          .toBe("PRM-6210");
        await actions.click();
        await page.getByRole("menuitem", { name: "Flag stale" }).click();
        await tab("Stale").click();
        await expect(page.getByRole("row").filter({ hasText: name })).toContainText("Stale");
        await expect(page.getByRole("row")).toHaveCount(3);
        const pending = page.waitForEvent("download");
        await button("Export").click();
        const download = await pending;
        expect(download.suggestedFilename()).toBe("prompt-registry.csv");
        const csv = await readFile(await download.path(), "utf8");
        expect(csv.split("\r\n")).toHaveLength(3);
        expect(csv).toContain(name);
        expect(csv).not.toContain("Help Desk Assistant");
        await button("Clear all").click();
        await tab("Review").click();
        await expect(page.getByText(name, { exact: true })).toHaveCount(0);
        await tab("My queue").click();
        await expect(button("Open " + name)).toBeVisible();
        await tab("Activity").click();
        await expect(button("Open " + name)).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
