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
      "filter-sidebar-1 " + primitive + " " + width + "px core range, size, wishlist, bag and edit",
      async ({ page }) => {
        await openFacet(page, primitive, width, 1);

        const scope = panel(page);
        await checkInitial(scope, "card", 5);
        await expect(check(scope, "Shoes")).toHaveCount(1);
        await expect(check(scope, "Bags")).toHaveCount(1);
        await expect(scope.getByRole("switch")).toHaveCount(0);
        await checkRange(scope);
        await button(scope, "M").click();
        await expect(chip(scope, "Size M")).toBeVisible();
        await expect(check(scope, "Outerwear")).toHaveAccessibleName("Outerwear 1");
        const list = await apply(scope, 1);
        const coat = article(list, "Studio Coat · Black");
        await expect(coat).toBeVisible();
        await button(coat, "Add Studio Coat · Black to wishlist").press("Enter");
        await expect(button(coat, "Remove Studio Coat · Black from wishlist")).toHaveAttribute(
          "aria-pressed",
          "true",
        );
        await button(coat, "Add to cart").click();
        const bag = page.getByRole("dialog", { name: "Added to your bag" });
        await expect(bag.getByText("Black · Size M", { exact: true })).toBeVisible();
        await button(bag, "Continue shopping").click();
        await expect(bag).toBeHidden();
        await expect(button(coat, "Added to Bag")).toBeVisible();
        await edit(list);
        await chip(scope, "Size M").press("Enter");
        await expect(button(scope, "M")).toHaveAttribute("aria-pressed", "false");
        await expect(check(scope, "Outerwear")).toHaveAccessibleName("Outerwear 2");
        await resetFilters(scope);
      },
    );
  }
}
