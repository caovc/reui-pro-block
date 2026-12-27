import { expect, test } from "@playwright/test";
import { openMetric } from "./application-metrics-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Stats Overview " + primitive + " " + width + "px keyboard settings and per-card alerts",
      async ({ page }) => {
        await openMetric(page, primitive, width, 1);
        const action = (name: string) => page.getByRole("button", { name, exact: true });
        const item = (name: string) => page.getByRole("menuitem", { name, exact: true });
        const tile = (name: string) => page.getByRole("article", { name, exact: true });
        await expect(page.getByRole("article")).toHaveCount(4);
        await expect(tile("All Orders")).toContainText("122,380");
        await expect(tile("Order Created")).toContainText("Vs last month: 2.0M");
        await expect(tile("Organic Sales")).toContainText("$98.1M");
        await expect(tile("Active Users")).toContainText("3.7%");
        const tops = await page
          .getByRole("article")
          .evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect().top));
        expect(new Set(tops).size).toBe(width === 1440 ? 1 : 4);
        await action("All Orders actions").press("Enter");
        await expect(page.getByRole("menuitem")).toHaveCount(5);
        await item("Settings").press("Enter");
        const cardName = page.getByRole("textbox", { name: "Card name" });
        await cardName.fill("Active Users");
        await expect(action("Save changes")).toBeDisabled();
        await cardName.fill("Orders shipped");
        await page.getByRole("switch", { name: "Show trends" }).click();
        await action("Save changes").click();
        await expect(tile("Orders shipped")).not.toContainText("15.1%");
        await expect(action("Orders shipped actions")).toBeFocused();
        await action("Orders shipped actions").click();
        await item("Add Alert").click();
        const threshold = page.getByLabel("Threshold", { exact: true });
        await threshold.fill("130000");
        await expect(page.getByText("Waiting for this threshold.", { exact: true })).toBeVisible();
        await page.getByRole("combobox", { name: "Condition" }).click();
        await page.getByRole("option", { name: "At most" }).click();
        await expect(page.getByText("Threshold reached.", { exact: true })).toBeVisible();
        await action("Save alert").click();
        await expect(
          tile("Orders shipped").getByRole("img", { name: "Threshold reached" }),
        ).toBeVisible();
        await action("Orders shipped actions").click();
        await item("Edit Alert").click();
        await action("Remove alert").click();
        await expect(
          tile("Orders shipped").getByRole("img", { name: "Threshold reached" }),
        ).toHaveCount(0);
        await expect(tile("Active Users")).toContainText("48,210");
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
