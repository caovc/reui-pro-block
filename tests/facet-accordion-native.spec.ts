import { expect, test } from "@playwright/test";
import { openFacet } from "./application-facet-helpers";
import {
  panel,
  button,
  checkInitial,
  checkRange,
  chip,
  article,
  apply,
  edit,
  expandGroups,
  sale,
  stock,
} from "./facet-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320]) {
    test(
      "filter-sidebar-6 " +
        primitive +
        " " +
        width +
        "px multiple panels, solid badges, slider and combined sizing",
      async ({ page }) => {
        await openFacet(page, primitive, width, 6);

        const scope = panel(page);
        await checkInitial(scope, "card", 9);
        await expandGroups(scope, "default");
        await checkRange(scope, " − ");
        await sale(scope).press("Space");
        await expect(button(scope, "Quick filters 2")).toBeVisible();
        await chip(scope, "In stock").click();
        await expect(stock(scope)).not.toBeChecked();
        await expect(button(scope, "Quick filters 1")).toBeVisible();
        await button(scope, "Olive").click();
        await expect(button(scope, "Color 2")).toBeVisible();
        await button(scope, "M").press("Space");
        await expect(button(scope, "Size 1")).toBeVisible();
        await button(scope, "Category 1").press("Enter");
        await expect(button(scope, "Category 1")).toHaveAttribute("aria-expanded", "false");
        await expect(button(scope, "Price 1")).toHaveAttribute("aria-expanded", "true");
        await chip(scope, "Black").press("Enter");
        const results = await apply(scope, 1);
        await expect(article(results, "Studio Coat · Olive")).toBeVisible();
        await edit(results);
        await expect(button(scope, "Category 1")).toHaveAttribute("aria-expanded", "false");
        await expect(button(scope, "Color 1")).toHaveAttribute("aria-expanded", "true");
        await expect(button(scope, "Olive")).toHaveAttribute("aria-pressed", "true");
      },
    );
  }
}
