import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { completeRequest } from "./callout-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "cta-6 " +
        primitive +
        " " +
        width +
        "px streams honor motion preference without hiding the action",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "cta", 6);
        const root = page.locator('[data-marketing="cta-6"]');
        const band = root.locator('[data-slot="card"]');
        await expect(
          band.getByRole("heading", { name: "Ship Interfaces Worth Showing" }),
        ).toBeVisible();
        await expect(band).toHaveCSS("background-color", "rgb(8, 7, 16)");
        const streams = band.locator(".callout-streams svg");
        await expect(streams.locator("path")).toHaveCount(30);
        await expect(streams.locator("use")).toHaveAttribute("x", "1400");
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await expect(streams).toHaveCSS("animation-duration", "22s");
        await expect(streams).toHaveCSS("animation-iteration-count", "infinite");
        await page.emulateMedia({ reducedMotion: "reduce" });
        await expect(streams).toHaveCSS("animation-name", "none");
        await expect(streams).toBeVisible();
        await completeRequest(band.getByRole("button", { name: "Start Building" }));
      },
    );
  }
}
