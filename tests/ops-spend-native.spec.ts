import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "Token ledger inspection, alerts, creation and CSV " + primitive + " " + width + "px",
      async ({ page, context }) => {
        await context.grantPermissions(["clipboard-read", "clipboard-write"]);
        await openSolution(page, primitive, width, "ai-ops", 8);
        const button = (name: string) => page.getByRole("button", { name, exact: true });
        const usage = "TOK-6208-1350";
        const row = page.getByRole("row").filter({ hasText: usage });
        await expect(page.getByRole("heading", { name: "Token Ledger" })).toBeVisible();
        await expect(page.getByRole("row")).toHaveCount(6);
        await button("Usage row actions for " + usage).click();
        await page.getByRole("menuitem", { name: "Inspect Usage" }).click();
        const details = page.getByRole("dialog", { name: usage });
        await expect(details).toContainText("Beacon Reasoning");
        await expect(details).toContainText("$16,589.10");
        await page.keyboard.press("Escape");
        await expect(button("Usage row actions for " + usage)).toBeFocused();
        await button("Usage row actions for " + usage).click();
        await page.getByRole("menuitem", { name: "Copy ID" }).click();
        await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(usage);
        await button("View settings").click();
        await expect(page.getByRole("menu")).toHaveAccessibleName("View settings");
        await page.getByRole("menuitemcheckbox", { name: "Output", exact: true }).click();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("columnheader", { name: "Output" })).toHaveCount(0);
        await button("Clear").click();
        await button("Ledger filters").click();
        for (const value of ["Budget", "is", "Pending Invoice"]) {
          await page.getByRole("option", { name: value, exact: true }).click();
        }
        await expect(page.getByRole("row")).toHaveCount(3);
        await row.getByRole("checkbox").click();
        const pending = page.waitForEvent("download");
        await button("Export CSV").click();
        const report = await pending;
        expect(report.suggestedFilename()).toBe("token-ledger.csv");
        const csv = await readFile(await report.path(), "utf8");
        expect(csv.split("\r\n")).toHaveLength(2);
        expect(csv).toContain("11420000");
        expect(csv).not.toContain("TOK-6208-1351");
        await button("Clear").click();
        await button("Add Entry").press("Enter");
        const editor = page.getByRole("dialog", { name: "Add Usage Entry" });
        const input = editor.getByRole("textbox", { name: "Input Tokens" });
        await input.fill("-2");
        await editor.getByRole("button", { name: "Add Entry" }).click();
        await expect(editor.getByRole("alert")).toContainText("whole token counts");
        await editor.getByRole("button", { name: "Reset" }).click();
        await expect(input).toHaveValue("1200000");
        await input.fill("1000");
        await editor.getByRole("textbox", { name: "Output Tokens" }).fill("1000");
        await editor.getByRole("button", { name: "Add Entry" }).click();
        await expect(editor).toHaveCount(0);
        await expect(button("Add Entry")).toBeFocused();
        await expect(page.getByRole("row").filter({ hasText: "TOK-6208-1358" })).toContainText(
          "$7.40",
        );
        await button("Cost").click();
        await expect(page.getByRole("row").nth(1)).toContainText("$7.40");
        await button("Cost").click();
        await expect(page.getByRole("row").nth(1)).toContainText("$16,589.10");
        const watch = page.getByRole("switch", { name: "Cap Watch" });
        await watch.press("Space");
        await expect(watch).not.toBeChecked();
        await button("Review").click();
        await expect(page.getByRole("dialog", { name: "TOK-6208-1351" })).toContainText(
          "Review Path",
        );
        await page.keyboard.press("Escape");
        await button("Send").click();
        await button("Queue handoff").click();
        await expect(button("View")).toBeVisible();
        await button("View").click();
        await button("Undo handoff").click();
        await expect(button("Send")).toBeVisible();
        await expect(watch).not.toBeChecked();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
