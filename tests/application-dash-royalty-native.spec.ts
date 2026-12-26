import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { button, openDashboard, fitsPage } from "./dash-shared-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(
      "Royalty desk " +
        primitive +
        " " +
        width +
        "px preserves reserves while the selected day updates pace and ledger",
      async ({ page }) => {
        await openDashboard(page, primitive, width, 8);
        const account = page.getByRole("region", { name: "Royalty balances" });
        const room = page.getByRole("region", { name: "Release Room" });
        const grid = page.getByRole("region", { name: "Recent Moves" });
        const ledger = grid.getByRole("button", { name: /^View royalty / });
        await expect(ledger).toHaveCount(8);
        await expect(account).toContainText("$507,530");
        await expect(room.getByRole("progressbar", { name: "Buffer drawn" })).toHaveAttribute(
          "aria-valuenow",
          "50",
        );
        const lanes = await room.innerText();
        await button(page, "Split").click();
        await expect(account.getByRole("status")).toContainText("Split preview for $507,530");
        await button(page, "Sync").click();
        await expect(account.getByRole("status")).toContainText("up to date");
        await button(page, "Tune Buffer").click();
        await expect(account.getByRole("status")).toHaveText("Buffer policy opened.");
        await button(page, "Go to next page").click();
        await expect(ledger.first()).toHaveAccessibleName("View royalty ROY-5120");
        await button(page, "Go to previous page").click();
        await button(page, "Amount").click();
        await expect(ledger.first()).toHaveAccessibleName("View royalty ROY-5119");
        await button(page, "Actions for royalty ROY-5119").click();
        await page.getByRole("menuitem", { name: "View details" }).click();
        await expect(account.getByRole("status")).toContainText("$15,390 after fees");
        await page.getByRole("combobox", { name: "Filter royalties by channel" }).click();
        await page.getByRole("option", { name: "Streaming", exact: true }).click();
        await expect(ledger).toHaveCount(4);
        await page.getByRole("button", { name: /^Royalty range,/ }).click();
        await button(page, "Today").click();
        await button(page, "Apply").click();
        await expect(ledger).toHaveCount(1);
        await expect(ledger.first()).toHaveAccessibleName("View royalty ROY-5127");
        const pace = page.getByRole("group", { name: /^Royalty pace for Jun 25, 2026/ });
        await pace.press("End");
        await expect(pace.getByRole("status")).toContainText("11AM");
        await pace.press("Escape");
        expect(await room.innerText()).toBe(lanes);
        await expect(account).toContainText("$507,530");
        const pending = page.waitForEvent("download");
        await button(page, "Export royalty report").click();
        const file = await pending;
        expect(file.suggestedFilename()).toBe("royalty-report.csv");
        const csv = await readFile((await file.path())!, "utf8");
        expect(csv.split("\r\n")).toHaveLength(2);
        expect(csv).toContain("ROY-5127");
        expect(csv).not.toContain("ROY-5128");
        await fitsPage(page);
      },
    );
  }

  test(
    "Royalty desk " + primitive + " 320px searches local records and restores a canceled date",
    async ({ page }) => {
      await openDashboard(page, primitive, 320, 8);
      await expect(page.locator("html")).toHaveClass(/dark/);
      const search = page.getByRole("textbox", { name: "Search royalties" });
      await search.fill("missing studio");
      await expect(page.getByText("No matching royalties.")).toBeVisible();
      await expect(button(page, "Export royalty report")).toBeDisabled();
      await search.fill("ink brush");
      await button(page, "View royalty ROY-5121").click();
      await expect(page.getByRole("region", { name: "Royalty balances" })).toContainText(
        "ROY-5121",
      );
      const range = page.getByRole("button", { name: /^Royalty range,/ });
      await range.press("Enter");
      await button(page, "Today").click();
      await button(page, "Cancel").click();
      await expect(button(page, "View royalty ROY-5121")).toBeVisible();
      await fitsPage(page);
    },
  );
}
