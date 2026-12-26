import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

test.use({ actionTimeout: 5000 });
async function openDeploy(
  page: Page,
  primitive: string,
  width: number,
  id: "sheet-15" | "sheet-16",
) {
  const style = width === 390 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: "light" }),
  });
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  await page.clock.install({ time: new Date("2026-10-22T14:00:00Z") });
  await page.goto(
    `${primitive === "base" ? "./base/" : "./"}#/preview/application/sheet/${id}?${preset}`,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const sheet = page.getByRole("dialog", {
    name: id === "sheet-15" ? "Canary Rollout" : "Failed Deploy",
    exact: true,
  });
  await expect(sheet).toBeVisible();
  const button = (name: string) => sheet.getByRole("button", { name, exact: true });
  const tab = (name: RegExp) => sheet.getByRole("tab", { name });
  const content = sheet.getByRole("tabpanel").and(sheet.locator(":not([inert])"));
  return { sheet, button, tab, content };
}

for (const primitive of ["base", "radix"]) {
  for (const width of [390, 1440]) {
    test(`Canary Rollout ${primitive} ${width}px holds traffic until promotion and restores both decisions`, async ({
      page,
    }) => {
      const { sheet, button, tab, content } = await openDeploy(page, primitive, width, "sheet-15");
      await expect(tab(/^Pipeline/)).toHaveAttribute("aria-selected", "true");
      await expect(sheet.getByText("1 of 23")).toBeVisible();
      await expect(content).toContainText("4 of 6 stages passed");
      await expect(button("Promote")).toHaveCount(0);
      await button("Pause").click();
      await expect(button("Resume")).toBeVisible();
      const progress = content.getByRole("progressbar", { name: "Canary 50%" });
      const before = await progress.getAttribute("aria-valuenow");
      expect(Number(before)).toBeGreaterThan(0);
      await page.clock.runFor(15000);
      await expect(progress).toHaveAttribute("aria-valuenow", before!);
      await button("Roll back").click();
      const confirm = page.getByRole("alertdialog");
      await expect(confirm).toHaveAccessibleName("Roll back this deployment?");
      await expect(confirm).toContainText("v1.13.2");
      await expect(confirm.getByRole("button", { name: "Cancel", exact: true })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(confirm).toBeHidden();
      await expect(sheet).toBeVisible();
      await expect(button("Roll back")).toBeFocused();
      await expect(progress).toHaveAttribute("aria-valuenow", before!);
      await button("Roll back").click();
      await confirm.getByRole("button", { name: "Roll back", exact: true }).click();
      await expect(sheet.getByRole("status")).toHaveText("Restored v1.13.2");
      await expect(content).toContainText("0% traffic");
      await button("Next deploy").click();
      await expect(button("Undo")).toHaveCount(0);
      await page.keyboard.press("k");
      await button("Undo").click();
      await expect(progress).toHaveAttribute("aria-valuenow", before!);
      await button("Resume").click();
      await page.clock.runFor(16000);
      await expect(content).toContainText("50% traffic");
      await button("Promote").click();
      await expect(confirm).toHaveAccessibleName("Promote to 100%?");
      await confirm.getByRole("button", { name: "Promote", exact: true }).click();
      await expect(content).toContainText("100% traffic");
      await expect(sheet.getByRole("status")).toHaveText("Full rollout approved");
      await button("Undo").click();
      await expect(content).toContainText("50% traffic");
      await expect(button("Promote")).toBeVisible();
      await tab(/^Logs/).click();
      await expect(content).toContainText("Awaiting manual promotion");
      await expect(content).not.toContainText("Approved full rollout");
      await tab(/^Health/).click();
      const chart = content.getByRole("group", { name: /Error rate\. Arrow keys/ });
      await expect(chart).toBeVisible();
      await chart.press("End");
      await expect(content.getByRole("group", { name: /Latency\. Arrow keys/ })).toBeVisible();
      await expect(content).toContainText("Within limits");
      expect(await sheet.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
    });

    test(`Failed Deploy ${primitive} ${width}px exports the actual failure and retries with a fresh log`, async ({
      page,
      context,
    }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      const { sheet, button, tab, content } = await openDeploy(page, primitive, width, "sheet-16");
      await expect(sheet.getByText("5 of 23")).toBeVisible();
      await expect(tab(/^Logs/)).toHaveAttribute("aria-selected", "true");
      await expect(content).toContainText("OOMKilled");
      await button("Wrap lines").click();
      await button("Copy log").click();
      const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
      await expect.poll(clipboard).toContain("exit code 137");
      const log = await clipboard();
      const pending = page.waitForEvent("download");
      await button("Download DEP-2288.log").click();
      const file = await pending;
      expect(file.suggestedFilename()).toBe("DEP-2288.log");
      expect(await readFile(await file.path(), "utf8")).toBe(log);
      await tab(/^Pipeline/).click();
      await expect(sheet.getByRole("alert")).toContainText("Failed at Wave 1");
      await expect(content.getByText("Skipped", { exact: true })).toHaveCount(2);
      await tab(/^Health/).click();
      await expect(content.getByText("No Traffic Served")).toBeVisible();
      await tab(/^Changes/).click();
      await expect(button("Copy commit SHA")).toHaveCount(2);
      await button("Copy diff").click();
      await expect.poll(clipboard).toContain("ledger-worker");
      await button("Retry").click();
      await expect(tab(/^Pipeline/)).toHaveAttribute("aria-selected", "true");
      await expect(content).toContainText("0 of 6 stages passed");
      await expect(button("Retry")).toHaveCount(0);
      await tab(/^Logs/).click();
      await expect(content).toContainText("attempt 2");
      await expect(content).not.toContainText("OOMKilled");
      await button("Follow log").click();
      await expect(button("Follow log")).toHaveAttribute("aria-pressed", "false");
      await page.clock.runFor(11000);
      await expect(content).toContainText("Starting unit and contract suites");
      await button("Pause").click();
      await button("Next deploy").click();
      await button("Previous deploy").click();
      await expect(button("Resume")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(sheet).toBeHidden();
      await expect(page.getByRole("button", { name: "Open Failed Deploy" })).toBeFocused();
    });
  }
}
