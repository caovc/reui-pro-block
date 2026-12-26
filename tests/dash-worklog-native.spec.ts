import { expect, test, type Page } from "@playwright/test";
import { button, dialog, fitsPage, openDashboard } from "./dash-shared-helpers";

async function boardTab(page: Page, width: number, name: string) {
  if (width < 640) {
    await button(page, "Open menu").click();
    await page.getByRole("menuitemradio", { name, exact: true }).click();
  } else {
    await page.getByRole("tab", { name, exact: true }).click();
  }
}

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440] as const) {
    test(
      "Worklog entries, filters and weekly isolation " + primitive + " " + width + "px",
      async ({ page }) => {
        await openDashboard(page, primitive, width, 3);
        const lead = page.getByRole("row").filter({ hasText: "Amara Ortiz" });
        await expect(lead).toContainText("29h 30m");
        await button(page, "Go to page 2").click();
        await expect(page.getByRole("row").filter({ hasText: "Owen Hart" })).toContainText("37h");
        const select = async (label: string, name: string) => {
          await page.getByRole("combobox", { name: label, exact: true }).click();
          await page.getByRole("option", { name, exact: true }).click();
        };
        await select("People", "Support");
        await select("Tracked time", "Over target");
        await select("Billable status", "Mostly billable");
        await expect(page.getByText("1 of 9 people", { exact: true })).toBeVisible();
        await expect(page.getByRole("row").filter({ hasText: "Samir Vale" })).toContainText("103%");
        await button(page, "Reset filters").click();
        const add = button(page, "New Log");
        await add.click();
        const log = dialog(page, "New Log");
        await expect(log.getByRole("combobox", { name: "Day" })).toContainText("Sat, Mar 28");
        const hours = log.locator("[data-slot=number-field-input]");
        await hours.fill("25");
        await hours.press("Tab");
        await expect(button(page, "Add Log")).toBeDisabled();
        await hours.fill("2.5");
        await hours.press("Tab");
        await select("Type", "Support");
        await log.getByLabel("Note").fill("Saturday shift");
        await button(page, "Add Log").click();
        await expect(add).toBeFocused();
        await expect(lead).toContainText("32h");
        const sat = lead.getByRole("button", { name: /Saturday, Mar 28.*Saturday shift/ });
        await sat.press("Enter");
        await expect(dialog(page, "Edit Log").getByLabel("Note")).toHaveValue("Saturday shift");
        await page.keyboard.press("Escape");
        await expect(sat).toBeFocused();
        await button(page, "Mar 23 - 29").click();
        await page.locator('button[data-day="3/31/2026"]').click();
        await expect(button(page, "Mar 30 - Apr 5")).toBeVisible();
        await expect(lead.getByRole("button", { name: /No (weekend )?hours/ })).toHaveCount(7);
        await button(page, "Previous week").click();
        await expect(sat).toBeVisible();
        await button(page, "Next week").click();
        await expect(button(page, "Mar 30 - Apr 5")).toBeVisible();
        await fitsPage(page);
      },
    );

    test(
      "Delivery board navigation, local files and reports " + primitive + " " + width + "px",
      async ({ page }) => {
        await openDashboard(page, primitive, width, 3);
        const star = button(page, "Star board");
        await star.click();
        await expect(star).toHaveAttribute("aria-pressed", "true");
        await button(page, "Connect Zoom").click();
        await expect(button(page, "Disconnect Zoom")).toBeVisible();
        await button(page, "Add Data Audit workflow").click();
        await expect(button(page, "Remove Data Audit workflow")).toBeVisible();
        await button(page, "View Tasks").click();
        await page.getByRole("checkbox", { name: "Complete QA Handoff" }).click();
        await button(page, "Show less").click();
        await expect(page.getByText("Done", { exact: true })).toBeVisible();
        await button(page, "Search worklogs").click();
        const search = page.getByRole("textbox", { name: "Search people by name or role" });
        await expect(search).toBeFocused();
        await expect(page.getByText("1 - 9 of 9", { exact: true })).toBeVisible();
        await search.fill("brand editor");
        await expect(page.getByRole("row").filter({ hasText: "Cleo Warner" })).toContainText("21h");
        await button(page, "Reset filters").click();
        await boardTab(page, width, "Files");
        await expect(page.getByText("No Files", { exact: true })).toBeVisible();
        await button(page, "Connect Drive").click();
        await expect(button(page, "Disconnect Drive")).toBeVisible();
        const chooser = page.waitForEvent("filechooser");
        await button(page, "Upload Files").click();
        await (
          await chooser
        ).setFiles({
          name: "plan.txt",
          mimeType: "text/plain",
          buffer: Buffer.from("Launch dates"),
        });
        await expect(button(page, "Download plan.txt")).toBeVisible();
        await button(page, "New Brief").click();
        await dialog(page, "New Brief").getByLabel("Brief title").fill("Sprint");
        await dialog(page, "New Brief").getByLabel("Summary").fill("Launch week notes");
        await button(page, "Save brief").click();
        await expect(button(page, "Download Sprint.txt")).toBeVisible();
        await boardTab(page, width, "Reports");
        await expect(page.getByText("No Reports", { exact: true })).toBeVisible();
        await button(page, "Build Report").click();
        const saving = page.waitForEvent("download");
        await button(page, "Export CSV").click();
        expect((await saving).suggestedFilename()).toBe("worklogs-2026-03-23.csv");
        await button(page, "Back").click();
        await button(page, "Use Template").click();
        await expect(page.getByText("Billable hours report", { exact: true })).toBeVisible();
        await boardTab(page, width, "Overview");
        await expect(button(page, "Disconnect Zoom")).toBeVisible();
        await expect(star).toHaveAttribute("aria-pressed", "true");
        await fitsPage(page);
      },
    );
  }

  test(
    "Worklog cancels a draft and restores the week " + primitive + " 320px",
    async ({ page }) => {
      await openDashboard(page, primitive, 320, 3);
      await expect(page.locator("html")).toHaveClass(/\bdark\b/);
      const add = button(page, "New Log");
      await add.press("Enter");
      await dialog(page, "New Log").getByLabel("Note").fill("Canceled log");
      await fitsPage(page);
      await page.keyboard.press("Escape");
      await expect(add).toBeFocused();
      await button(page, "Next week").click();
      await expect(button(page, "Mar 30 - Apr 5")).toBeVisible();
      await button(page, "Previous week").click();
      await expect(page.getByRole("row").filter({ hasText: "Amara Ortiz" })).toContainText(
        "29h 30m",
      );
      await fitsPage(page);
    },
  );
}
