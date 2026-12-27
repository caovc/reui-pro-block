import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { checkPlanet } from "./invite-helpers";
import { checkSignup } from "./callout-helpers";
test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "cta-14 " +
        primitive +
        " " +
        width +
        "px email validation and local Thursday update confirmation",
      async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await openMarketing(page, primitive, width, "cta", 14);
        const root = page.locator('[data-marketing="cta-14"]');

        await expect(root.getByRole("heading", { name: "Stay Updated" })).toBeVisible();
        await expect(root.locator(".invite-glow")).toHaveCSS("animation-duration", "12s");
        await expect(root.locator('[data-slot="input-group-addon"]')).toHaveText("@");
        await checkPlanet(root, width, "earth", "Join");
        await expect(root.locator(".invite-glow")).toHaveCSS("animation-name", "none");
        const writes: string[] = [];
        page.on("request", (request) => {
          if (request.method() !== "GET") writes.push(request.url());
        });
        await checkSignup(root, width, false, true);
        await expect(root.getByRole("status")).toContainText("Thursday");
        expect(writes).toEqual([]);

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
