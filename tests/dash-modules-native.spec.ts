import { expect, test } from "@playwright/test";
import { button, dialog, fitsPage, openDashboard } from "./dash-shared-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440] as const) {
    test(
      "Module metrics, local invitations and grid export " + primitive + " " + width + "px",
      async ({ page }) => {
        await openDashboard(page, primitive, width, 2);
        const metrics = page.getByRole("region", { name: "Workspace metrics" });
        await expect(metrics).toContainText("$62.4K");
        await expect(metrics).toContainText("4,238");
        await expect(metrics).toContainText("3,297");
        const revenue = metrics.getByRole("group", { name: /Revenue over 28 days/ });
        await revenue.press("End");
        await expect(revenue.getByRole("status")).toContainText("Day 28");
        await revenue.press("Escape");
        const invite = button(page, "Invite team member");
        await invite.click();
        const email = dialog(page, "Invite team member").getByLabel("Email address");
        await email.fill("bad");
        await expect(button(page, "Save invitation")).toBeDisabled();
        await email.fill("colleague@example.org");
        await button(page, "Save invitation").click();
        await expect(invite).toBeFocused();
        await invite.click();
        await expect(page.getByRole("region", { name: "Saved invitations" })).toContainText(
          "colleague@example.org",
        );
        await email.fill("COLLEAGUE@example.org");
        await expect(page.getByRole("alert")).toHaveText("Duplicate email");
        await page.keyboard.press("Escape");
        await button(page, "Go to page 2").click();
        await expect(button(page, "Open Workspace Setup")).toBeVisible();
        await page.getByRole("textbox", { name: "Search modules" }).fill("admin nora");
        await expect(button(page, "Open Access Matrix")).toBeVisible();
        await expect(page.getByText("1 of 17 modules", { exact: true })).toBeVisible();
        const more = button(page, "More options");
        await more.click();
        await page.getByRole("menuitem", { name: "Share", exact: true }).click();
        await expect(
          dialog(page, "Share modules").getByRole("textbox", { name: "Preview link", exact: true }),
        ).toHaveValue(page.url());
        await page.keyboard.press("Escape");
        await expect(more).toBeFocused();
        await more.click();
        const saving = page.waitForEvent("download");
        await page.getByRole("menuitem", { name: "Export CSV" }).click();
        expect((await saving).suggestedFilename()).toBe("bricklane-modules.csv");
        await fitsPage(page);
      },
    );

    test(
      "Module drafts, sort, facets and archive undo " + primitive + " " + width + "px",
      async ({ page }) => {
        await openDashboard(page, primitive, width, 2);
        await button(page, "Name").click();
        await page.getByRole("menuitem", { name: "Progress", exact: true }).click();
        await expect(
          page
            .getByRole("row")
            .filter({ has: page.getByRole("cell") })
            .first(),
        ).toContainText("Team Directory");
        await button(page, "Filters").click();
        await page.getByRole("button", { name: /^Backlog/ }).click();
        await page.keyboard.press("Escape");
        await expect(page.getByText("4 of 17 modules", { exact: true })).toBeVisible();
        await expect(button(page, "Open Access Matrix")).toHaveCount(0);
        await button(page, "Reset filters").click();
        await button(page, "Unfavorite Access Matrix").click();
        await expect(button(page, "Favorite Access Matrix")).toHaveAttribute(
          "aria-pressed",
          "false",
        );
        await button(page, "Add Module").click();
        const draft = button(page, "Open Untitled module 18");
        await draft.press("Enter");
        const name = dialog(page, "Untitled module 18").getByLabel("Module name");
        await name.fill("API Console");
        await expect(button(page, "Save changes")).toBeDisabled();
        await name.fill("Storefront");
        await button(page, "Save changes").click();
        await expect(dialog(page, "Untitled module 18")).toBeHidden();
        await expect(button(page, "Open Storefront")).toBeFocused();
        await button(page, "More actions for Storefront").click();
        await page.getByRole("menuitem", { name: "Duplicate" }).click();
        const copy = button(page, "Open Storefront copy 19");
        await expect(copy).toBeVisible();
        await expect(copy).toBeFocused();
        const menu = button(page, "More actions for Storefront copy 19");
        await menu.click();
        await page.getByRole("menuitem", { name: "Archive" }).click();
        await expect(page.getByRole("alertdialog")).toContainText("Archive Storefront copy 19?");
        await button(page, "Cancel").click();
        await expect(menu).toBeFocused();
        await menu.click();
        await page.getByRole("menuitem", { name: "Archive" }).click();
        await button(page, "Archive module").click();
        await expect(copy).toHaveCount(0);
        await expect(button(page, "Undo")).toBeFocused();
        await button(page, "Undo").press("Enter");
        await expect(copy).toBeVisible();
        await fitsPage(page);
      },
    );
  }

  test("Modules keeps a filtered result when sharing " + primitive + " 320px", async ({ page }) => {
    await openDashboard(page, primitive, 320, 2);
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    const search = page.getByRole("textbox", { name: "Search modules" });
    await search.fill("admin nora");
    await expect(button(page, "Open Access Matrix")).toBeVisible();
    await button(page, "More options").click();
    await page.getByRole("menuitem", { name: "Share", exact: true }).click();
    await expect(
      dialog(page, "Share modules").getByRole("textbox", { name: "Preview link", exact: true }),
    ).toHaveValue(page.url());
    await fitsPage(page);
    await page.keyboard.press("Escape");
    await expect(page.getByText("1 of 17 modules", { exact: true })).toBeVisible();
    await fitsPage(page);
  });
}
