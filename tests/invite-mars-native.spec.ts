import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { launch, checkPlanet } from "./invite-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "cta-12 " + primitive + " " + width + "px checks alternate above the rotating Mars banner",
      async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await openMarketing(page, primitive, width, "cta", 12);
        const root = page.locator('[data-marketing="cta-12"]');

        const proof = root.getByRole("list", { name: "Included capabilities" });
        await expect(proof.getByRole("listitem")).toHaveText([
          "Live integrations",
          "Agent ready",
          "Open standards",
        ]);
        const rings = proof.locator(".invite-pulse");
        await expect(rings).toHaveCount(3);
        const timing = await rings.evaluateAll((nodes) =>
          nodes.map((node) => [
            getComputedStyle(node).animationDelay,
            getComputedStyle(node).animationDuration,
          ]),
        );
        expect(timing).toEqual([
          ["0s", "5.4s"],
          ["1.8s", "5.4s"],
          ["3.6s", "5.4s"],
        ]);
        await checkPlanet(root, width, "mars", "Start Building");
        await expect(rings.first()).toHaveCSS("animation-name", "none");
        await launch(root);

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
