import { expect, test } from "@playwright/test";
import { openFacet } from "./application-facet-helpers";
import {
  panel,
  button,
  checkInitial,
  checkRange,
  chip,
  check,
  article,
  apply,
  edit,
  resetFilters,
} from "./facet-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320]) {
    test(
      "filter-sidebar-4 " +
        primitive +
        " " +
        width +
        "px full tray, material and brand intersections",
      async ({ page }) => {
        await openFacet(page, primitive, width, 4);

        const scope = panel(page);
        await checkInitial(scope, "frame", 9);
        await checkRange(scope, "-");
        await chip(scope, "$45-$175").press("Enter");
        await expect(scope.getByRole("slider", { name: "Maximum price" })).toHaveAttribute(
          "aria-valuenow",
          "240",
        );
        await chip(scope, "Cotton").click();
        await check(scope, "Cashmere").press("Space");
        await check(scope, "Knitwear").press("Space");
        await chip(scope, "Outerwear").click();
        await check(scope, "Aster Goods").click();
        await chip(scope, "Northline").click();
        await expect(check(scope, "Aster Goods")).toHaveAccessibleName("Aster Goods 1");
        await expect(chip(scope, "Cashmere")).toBeVisible();
        const results = await apply(scope, 1);
        await expect(article(results, "Sunday Cardigan · Black")).toBeVisible();
        await edit(results);
        await chip(scope, "4★ & up").click();
        await expect(scope.getByRole("radio", { checked: true })).toHaveCount(0);
        await scope.getByRole("radio", { name: "2 & up" }).press("Space");
        await expect(chip(scope, "2★ & up")).toBeVisible();
        await resetFilters(scope, "Clear all");
        await expect(button(scope, "All")).toHaveAttribute("aria-pressed", "true");
      },
    );
  }
}
