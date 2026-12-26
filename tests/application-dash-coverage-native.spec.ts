import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { button, fitsPage, openDashboard } from "./dash-shared-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(
      "Staffing coverage " +
        primitive +
        " " +
        width +
        "px filters demand alone, exports the week and reverses queue decisions",
      async ({ page }) => {
        await openDashboard(page, primitive, width, 6);
        const metrics = page.getByRole("region", { name: "Staffing metrics" });
        const table = page.getByRole("table", { name: "Crew coverage by district" });
        const queue = page.getByRole("region", { name: "Action Queue" });
        const demand = page.getByRole("region", { name: "Demand Mix" });
        const picker = page.getByRole("button", { name: /^Demand range,/ });
        await expect(page.getByRole("progressbar", { name: "Alex Dunn coverage" })).toHaveAttribute(
          "aria-valuenow",
          "95",
        );
        await expect(table.getByRole("row")).toHaveCount(7);
        const fixed = await Promise.all([
          metrics.innerText(),
          table.innerText(),
          queue.innerText(),
        ]);
        await picker.click();
        await button(page, "Week of Jul 6").click();
        await button(page, "Cancel").click();
        await expect(demand).toContainText("21 day view");
        await picker.click();
        await button(page, "Week of Jun 29").click();
        await button(page, "Apply").click();
        await expect(picker).toHaveAccessibleName("Demand range, Jun 29 - Jul 5, 2026");
        await expect(demand).toContainText("7 day view");
        expect(
          await Promise.all([metrics.innerText(), table.innerText(), queue.innerText()]),
        ).toEqual(fixed);
        const downloading = page.waitForEvent("download");
        await button(page, "Export").click();
        const file = await downloading;
        expect(file.suggestedFilename()).toBe("workforce-demand.csv");
        const csv = await readFile((await file.path())!, "utf8");
        expect(csv.split("\r\n")).toHaveLength(8);
        expect(csv).toContain('"Jul 5","104","14","124","-6"');
        expect(csv).not.toContain("Jul 6");
        await button(page, "Approve").click();
        await expect(queue).toContainText("5 open before cutoff");
        await button(page, "Undo").click();
        await expect(queue).toContainText("6 open before cutoff");
        await button(page, "Action queue options").click();
        await page.getByRole("menuitem", { name: "Resolve All" }).click();
        await expect(queue).toContainText("0 open before cutoff");
        await button(page, "Action queue options").click();
        await page.getByRole("menuitemcheckbox", { name: "Hide Done" }).click();
        await expect(queue).toContainText("Queue clear");
        await button(page, "Reopen All").click();
        await expect(queue).toContainText("6 open before cutoff");
        await button(page, "Fill").click();
        await expect(button(page, "Check")).toBeFocused();
        await expect(button(page, "Fill")).toHaveCount(0);
        await fitsPage(page);
      },
    );
  }

  test(
    "Staffing coverage " +
      primitive +
      " 320px scrolls the crew table and restores the full forecast",
    async ({ page }) => {
      await openDashboard(page, primitive, 320, 6);
      await expect(page.locator("html")).toHaveClass(/dark/);
      const region = page.getByRole("region", { name: "Coverage Review" });
      const scroll = region.locator('[data-slot="table-container"]');
      expect(await scroll.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
      const picker = page.getByRole("button", { name: /^Demand range,/ });
      await picker.press("Enter");
      await button(page, "First 2 weeks").click();
      await button(page, "Apply").click();
      await expect(page.getByText("14 day view")).toBeVisible();
      await picker.click();
      await button(page, "Reset").click();
      await button(page, "Apply").click();
      await expect(page.getByText("21 day view")).toBeVisible();
      await fitsPage(page);
    },
  );
}
