import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "Routing failover, activity windows, filters and selected rules " +
        primitive +
        " " +
        width +
        "px",
      async ({ page, context }) => {
        await context.grantPermissions(["clipboard-read", "clipboard-write"]);
        await openSolution(page, primitive, width, "ai-ops", 1);
        const button = (name: string) => page.getByRole("button", { name, exact: true });
        const menu = (name: string) => page.getByRole("menuitem", { name, exact: true });
        const rules = page.getByRole("region", { name: "Routing Rules" });
        const period = page.getByRole("combobox", { name: "Token activity period" });
        const action = button("Routing rule actions for ROUTE-510");
        await expect(page.getByRole("heading", { name: "AI Operations" })).toBeVisible();
        await expect(rules).toContainText("7 rules, 1 at risk");
        await expect(rules.getByRole("row")).toHaveCount(6);
        await button("Refresh").click();
        await expect(rules).toContainText("refreshed 09:46");
        await button("Last 30 Days").click();
        await menu("Last 7 Days").click();
        await expect(period).toContainText("Last 7 Days");
        await expect(page.getByText("12.8M Tokens", { exact: true })).toBeVisible();
        await period.click();
        await page.getByRole("option", { name: "Last 90 Days", exact: true }).click();
        await expect(period).toContainText("Last 90 Days");
        await expect(button("Last 7 Days")).toBeVisible();
        const fallback = button("Toggle Fallback Routing details");
        await expect(fallback).toHaveAttribute("aria-expanded", "true");
        await fallback.press("Enter");
        await expect(fallback).toHaveAttribute("aria-expanded", "false");
        await button("Toggle Primary Provider details").press("Space");
        await expect(page.getByText("Primary route serving 76 percent")).toBeVisible();
        await action.click();
        await menu("Open Rule").click();
        const detail = page.getByRole("dialog", { name: "Retention health brief" });
        await expect(detail).toContainText("Beacon Reasoning");
        await expect(detail).toContainText("Long context");
        await page.keyboard.press("Escape");
        await expect(action).toBeFocused();
        await action.click();
        await menu("Copy ID").click();
        await expect
          .poll(() => page.evaluate(() => navigator.clipboard.readText()))
          .toBe("ROUTE-510");
        await button("Clear").click();
        await button("Ledger filters").click();
        for (const value of ["Status", "is", "Blocked"]) {
          await page.getByRole("option", { name: value, exact: true }).click();
        }
        await expect(rules.getByRole("row")).toHaveCount(2);
        await expect(rules).toContainText("ROUTE-509");
        await button("Clear").click();
        const first = rules.getByRole("row").filter({ hasText: "ROUTE-510" });
        await first.getByRole("checkbox").click();
        await expect(rules).toContainText("1 selected");
        const pending = page.waitForEvent("download");
        await rules.getByRole("button", { name: "Export", exact: true }).click();
        const download = await pending;
        expect(download.suggestedFilename()).toBe("routing-rules.csv");
        const csv = await readFile(await download.path(), "utf8");
        expect(csv).toContain("ROUTE-510");
        expect(csv).not.toContain("ROUTE-509");
        await button("Manage run queue").press("Enter");
        await expect(
          page.getByRole("heading", { name: "Agent run queue", exact: true }),
        ).toBeVisible();
        await button("Manage run queue").press("Space");
        await expect(button("Manage run queue")).toHaveAttribute("aria-expanded", "false");
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
