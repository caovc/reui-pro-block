import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "Run queue, assignment, actions and a reopenable local view " +
        primitive +
        " " +
        width +
        "px",
      async ({ page, context }) => {
        await context.grantPermissions(["clipboard-read", "clipboard-write"]);
        await openSolution(page, primitive, width, "agents", 1);
        const button = (name: string) => page.getByRole("button", { name, exact: true });
        const menu = (name: string) => page.getByRole("menuitem", { name, exact: true });
        async function choose(label: string, option: string) {
          await page.getByRole("combobox", { name: label, exact: true }).click();
          await page.getByRole("option", { name: option, exact: true }).click();
        }
        const runs = page.getByRole("region", { name: "Run Queue", exact: true });
        const throughput = page.getByRole("region", { name: "Run Throughput", exact: true });
        const search = page.getByRole("textbox", { name: "Search runs", exact: true });
        const actions = button("Actions for Risk Screener");
        const more = button("More options");
        await expect(
          page.getByRole("heading", { name: "Agent Operations", exact: true }),
        ).toBeVisible();
        await expect(runs).toContainText("8 runs in view");
        await expect(throughput).toContainText("1,263");
        await choose("Dashboard period", "Last 7 Days");
        await expect(throughput).toContainText("Total (Last 7 days)");
        await choose("Throughput period", "Last 12 hours");
        await expect(throughput).toContainText("772");
        await button("New Agent").press("Enter");
        const draft = page.getByRole("dialog", { name: "New Agent" });
        const name = draft.getByLabel("Agent name", { exact: true });
        await name.fill("risk screener");
        await button("Create Agent").click();
        await expect(name).toBeFocused();
        await expect(draft.getByRole("alert")).toHaveText("Agent name already in use.");
        await name.fill("Staging reviewer");
        await name.press("Enter");
        await expect(button("New Agent")).toBeFocused();
        await expect(runs).toContainText("Staging reviewer");
        await expect(runs).toContainText("RUN-6822 queued locally");
        await search.fill("risk");
        await actions.click();
        await menu("Assign Owner").click();
        await choose("Run owner", "Robin Ash");
        await button("Save owner").click();
        await expect(actions).toBeFocused();
        await actions.click();
        await menu("Pause").click();
        await expect(runs.getByRole("row").filter({ hasText: "Risk Screener" })).toContainText(
          "Paused",
        );
        await actions.click();
        await menu("Resume").click();
        await expect(runs.getByRole("row").filter({ hasText: "Risk Screener" })).toContainText(
          "Running",
        );
        await actions.click();
        await menu("Retry").click();
        await actions.click();
        await menu("Inspect Run").click();
        const detail = page.getByRole("dialog", { name: "Risk Screener" });
        await expect(detail).toContainText("Robin Ash");
        await expect(detail.locator("dd").filter({ hasText: /^2$/ })).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(actions).toBeFocused();
        await button("Refresh").click();
        await expect(runs).toContainText("Updated 09:46");
        const pending = page.waitForEvent("download");
        await button("Export").click();
        const saved = await pending;
        expect(saved.suggestedFilename()).toBe("agent-runs.csv");
        const csv = await readFile(await saved.path(), "utf8");
        expect(csv).toContain("Robin Ash");
        expect(csv).not.toContain("RUN-6822");
        await search.fill("Lead");
        await choose("Run status", "Failed");
        await expect(runs).toContainText("1 run in view");
        await more.click();
        await menu("Duplicate View").click();
        await search.fill("No match");
        await expect(runs).toContainText("No runs match this view.");
        await button("Restore view").click();
        await expect(search).toHaveValue("Lead");
        await more.click();
        await menu("Workspace Settings").click();
        await page.getByRole("switch", { name: "Show incident activity" }).press("Space");
        await button("Save settings").click();
        await expect(page.getByRole("region", { name: "Incident Activity" })).toHaveCount(0);
        await more.click();
        await menu("Share Dashboard").click();
        const link = await page.getByLabel("View link", { exact: true }).inputValue();
        expect(new URL(link).hash).toBe(new URL(page.url()).hash);
        await button("Copy link").click();
        await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(link);
        await page.goto(link);
        await expect(search).toHaveValue("Lead");
        await expect(runs).toContainText("RUN-6817");
        await expect(throughput).toContainText("Total (Last 12 hours)");
        await expect(page.getByRole("combobox", { name: "Run status" })).toContainText("Failed");
        await expect(page.getByRole("region", { name: "Incident Activity" })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
