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
  sortProducts,
} from "./facet-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320]) {
    test(
      "filter-sidebar-2 " +
        primitive +
        " " +
        width +
        "px tray choices, live counts, color, size and sorting",
      async ({ page }) => {
        await openFacet(page, primitive, width, 2);

        const scope = panel(page);
        await checkInitial(scope, "frame", 5);
        await expect(
          button(scope.locator('[data-slot="frame-panel-footer"]'), "Apply filters"),
        ).toBeVisible();
        await chip(scope, "Outerwear").press("Enter");
        await expect(chip(scope, "Northline")).toBeFocused();
        await expect(check(scope, "Outerwear")).not.toBeChecked();
        await check(scope, "Knitwear").press("Space");
        await expect(chip(scope, "Knitwear")).toBeVisible();
        const knitwear = await apply(scope, 1);
        await expect(article(knitwear, "Everyday Knit · Black")).toBeVisible();
        await edit(knitwear);
        await resetFilters(scope, "Clear all");
        await expect(scope.getByRole("heading", { name: "Filters" })).toBeFocused();
        await selectOlive(scope);
        const results = await apply(scope, 4);
        await expect(
          button(article(results, "Park Joggers · Olive"), "Out of stock"),
        ).toBeDisabled();
        await sortProducts(results, "Price low to high", "Park Joggers · Olive");
        await sortProducts(results, "Price high to low", "Studio Coat · Olive");
        await edit(results);
        await chip(scope, "Olive").click();
        await expect(button(scope, "Olive")).toHaveAttribute("aria-pressed", "false");
        await expect(chip(scope, "Size M")).toBeVisible();
      },
    );
  }
}
