import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { checkSignup } from "./callout-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "cta-1 " + primitive + " " + width + "px newsletter handles local signup and stacked readers",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "cta", 1);
        const root = page.locator('[data-marketing="cta-1"]');
        await expect(
          root.getByRole("heading", { name: "Field Notes For People Who Ship" }),
        ).toBeVisible();
        await expect(root.getByText("Joined by 1,247 builders this week.")).toBeVisible();
        const faces = root.locator('[data-slot="avatar-group"] img');
        await expect(faces).toHaveCount(5);
        await expect
          .poll(() =>
            faces.evaluateAll((items) =>
              items.every(
                (item) =>
                  item instanceof HTMLImageElement &&
                  item.naturalWidth > 0 &&
                  item.src.startsWith("data:image/"),
              ),
            ),
          )
          .toBe(true);
        await expect(root.locator('[data-slot="input-group-addon"] svg')).toBeVisible();
        await checkSignup(root, width);
      },
    );
  }
}
