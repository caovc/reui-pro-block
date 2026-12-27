import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { launch, checkPlanet } from "./invite-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "cta-9 " +
        primitive +
        " " +
        width +
        "px glass blurs the sun and globe behind the launch panel",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "cta", 9);
        const root = page.locator('[data-marketing="cta-9"]');

        await expect(
          root.getByRole("heading", { name: "Build Modern Apps Faster With Bricklane Blocks" }),
        ).toBeVisible();
        const panel = root.locator('[data-slot="card"]');
        const blur = await panel.evaluate((el) => getComputedStyle(el).backdropFilter);
        expect(blur).toContain("blur(");
        const card = await panel.boundingBox();
        const sun = await root.locator(".invite-sun").boundingBox();
        if (!card || !sun) throw new Error("Missing launch layers");
        if (width === 1440) {
          expect(sun.y).toBeLessThan(card.y);
          expect(sun.y + sun.height).toBeGreaterThan(card.y);
        } else expect(sun.y).toBeGreaterThan(card.y + card.height / 2);
        await checkPlanet(root, width, "earth", "Get Started");
        await launch(root, "Get Started");

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
