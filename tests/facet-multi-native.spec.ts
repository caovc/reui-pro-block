import { expect, test } from "@playwright/test";
import { openFacet } from "./application-facet-helpers";
import {
  panel,
  button,
  checkInitial,
  expandGroups,
  resetFilters,
  chip,
  check,
  stock,
  apply,
  article,
  edit,
} from "./facet-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320]) {
    test(
      "filter-sidebar-7 " +
        primitive +
        " " +
        width +
        "px multi-open tray, subtle badges, reset and department",
      async ({ page }) => {
        await openFacet(page, primitive, width, 7);

        const scope = panel(page);
        await checkInitial(scope, "frame", 9);
        await expandGroups(scope, "secondary");
        await resetFilters(scope, "Clear all");
        await expect(
          scope.locator('[data-slot="accordion-trigger"] [data-slot="badge"]'),
        ).toHaveCount(0);
        await expect(scope.getByRole("button", { expanded: true })).toHaveCount(9);
        await button(scope, "Kids").press("Enter");
        await check(scope, "Bottoms").click();
        await check(scope, "Recycled fibers").press("Space");
        await button(scope, "Olive").click();
        await button(scope, "M").press("Space");
        await expect(button(scope, "Department 1")).toBeVisible();
        await expect(button(scope, "Material 1")).toBeVisible();
        await expect(button(scope, "Category 1")).toBeVisible();
        await stock(scope).press("Space");
        await expect(scope.getByRole("status")).toHaveText("0 matching products");
        await chip(scope, "In stock").click();
        await expect(button(scope, "Quick filters")).toBeVisible();
        const results = await apply(scope, 1);
        await expect(
          button(article(results, "Park Joggers · Olive"), "Out of stock"),
        ).toBeDisabled();
        await edit(results);
        await button(scope, "Category 1").click();
        await chip(scope, "Bottoms").click();
        await expect(button(scope, "Category")).toHaveAttribute("aria-expanded", "false");
        await expect(button(scope, "Material 1")).toHaveAttribute("aria-expanded", "true");
      },
    );
  }
}
