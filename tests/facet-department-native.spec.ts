import { expect, test } from "@playwright/test";
import { openFacet } from "./application-facet-helpers";
import {
  panel,
  button,
  checkInitial,
  chip,
  check,
  article,
  apply,
  edit,
  resetFilters,
  selectOlive,
  stock,
} from "./facet-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320]) {
    test(
      "filter-sidebar-3 " +
        primitive +
        " " +
        width +
        "px department, empty results, switches and rating",
      async ({ page }) => {
        await openFacet(page, primitive, width, 3);

        const scope = panel(page);
        await checkInitial(scope, "card", 9);
        await expect(button(scope, "Women")).toHaveAttribute("aria-pressed", "true");
        await expect(check(scope, "Cotton")).toBeChecked();
        await expect(check(scope, "Dresses")).toHaveCount(1);
        await expect(check(scope, "Footwear")).toHaveCount(1);
        await expect(stock(scope)).toBeChecked();
        await chip(scope, "In stock").press("Enter");
        await expect(stock(scope)).not.toBeChecked();
        await button(scope, "Men").click();
        await expect(chip(scope, "Women")).toHaveCount(0);
        await expect(check(scope, "Outerwear")).toHaveAccessibleName("Outerwear 0");
        const empty = await apply(scope, 0);
        await expect(empty.getByText(/No products match these filters/)).toBeVisible();
        await edit(empty);
        await resetFilters(scope);
        await expect(button(scope, "All")).toHaveAttribute("aria-pressed", "true");
        await selectOlive(scope, true);
        const results = await apply(scope, 2);
        await expect(article(results, "Studio Coat · Olive")).toBeVisible();
        await expect(article(results, "Weekend Shorts · Olive")).toBeVisible();
        await edit(results);
        await check(scope, "Northline").click();
        await check(scope, "Cotton").click();
        await expect(scope.getByRole("status")).toHaveText("1 matching product");
        await expect(chip(scope, "Cotton")).toBeVisible();
      },
    );
  }
}
