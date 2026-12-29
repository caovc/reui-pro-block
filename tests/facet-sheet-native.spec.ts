import { expect, test } from "@playwright/test";
import { openFacet } from "./application-facet-helpers";
import {
  button,
  checkInitial,
  checkRange,
  resetFilters,
  selectOlive,
  apply,
  article,
  checkWidth,
} from "./facet-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320]) {
    test(
      "filter-sidebar-5 " +
        primitive +
        " " +
        width +
        "px sheet scroll, trigger counts, apply and cancel",
      async ({ page }) => {
        await openFacet(page, primitive, width, 5);

        const scope = page.getByRole("dialog", { name: "Filters", exact: true });
        await checkInitial(scope, "sheet", 9);
        const scroll = scope.locator('[data-slot="scroll-area-viewport"]');
        await expect
          .poll(() => scroll.evaluate((el) => el.scrollHeight - el.clientHeight))
          .toBeGreaterThan(0);
        await checkWidth(scroll);
        await page.keyboard.press("Escape");
        await expect(scope).toBeHidden();
        const trigger = page.getByRole("button", { name: /^Filters \d+$/ });
        await expect(trigger).toHaveAccessibleName("Filters 8");
        await expect(trigger).toBeFocused();
        await trigger.press("Enter");
        await expect(scope).toBeVisible();
        await checkRange(scope, " − ");
        await resetFilters(scope);
        await selectOlive(scope, true);
        await expect.poll(() => scroll.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
        await expect(button(scope, "Close filters")).toBeInViewport();
        await expect(button(scope, "Apply filters")).toBeInViewport();
        const list = await apply(scope, 2, true);
        await expect(trigger).toHaveAccessibleName("Filters 4");
        await expect(trigger).toBeFocused();
        await expect(article(list, "Studio Coat · Olive")).toBeVisible();
        await expect(article(list, "Weekend Shorts · Olive")).toBeVisible();
        await trigger.click();
        await resetFilters(scope, "Clear all");
        await button(scope, "Close filters").click();
        await expect(scope).toBeHidden();
        await expect(trigger).toHaveAccessibleName("Filters 4");
        await expect(trigger).toBeFocused();
        await expect(list.getByRole("article")).toHaveCount(2);
        await trigger.click();
        await expect(button(scope, "M")).toHaveAttribute("aria-pressed", "true");
        await expect(scope.getByRole("switch", { name: "On sale" })).toBeChecked();
      },
    );
  }
}
