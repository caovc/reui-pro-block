import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { completeRequest } from "./callout-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "cta-5 " +
        primitive +
        " " +
        width +
        "px fixed aurora has one accessible high-contrast action",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "cta", 5);
        const root = page.locator('[data-marketing="cta-5"]');
        const band = root.locator('[data-slot="card"]');
        await expect(
          band.getByRole("heading", { name: "Build Your Interface In An Afternoon." }),
        ).toBeVisible();
        await expect(band.getByRole("button")).toHaveCount(1);
        expect(await band.evaluate((node) => getComputedStyle(node).backgroundImage)).toContain(
          "radial-gradient",
        );
        await expect(band).toHaveCSS("color", "rgb(243, 248, 255)");
        await expect(band.getByRole("heading").locator("span")).toHaveCount(2);
        await completeRequest(band.getByRole("button", { name: "Start Building" }));
      },
    );
  }
}
