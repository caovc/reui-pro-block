import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { checkSignup } from "./callout-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "cta-3 " +
        primitive +
        " " +
        width +
        "px release brief has a motion-aware grid and validates email",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "cta", 3);
        const root = page.locator('[data-marketing="cta-3"]');
        const panel = root.locator('[data-slot="frame-panel"]');
        await expect(panel.getByRole("heading", { name: "Close The Launch Gap" })).toBeVisible();
        const squares = panel.locator('svg rect[width="40"]');
        await expect(squares).toHaveCount(30);
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await expect(squares.first()).toHaveCSS("animation-name", "pulse");
        await page.emulateMedia({ reducedMotion: "reduce" });
        await expect(squares.first()).toHaveCSS("animation-name", "none");
        await expect(panel.getByText(/One focused reply/)).toBeVisible();
        await checkSignup(panel, width, true);
      },
    );
  }
}
