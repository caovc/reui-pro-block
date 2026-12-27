import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { launch, button } from "./invite-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "cta-11 " +
        primitive +
        " " +
        width +
        "px tower crop and keyboard, hover and reduced-motion logo states",
      async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await openMarketing(page, primitive, width, "cta", 11);
        const root = page.locator('[data-marketing="cta-11"]');

        const tower = root.locator("img.invite-towers");
        await expect
          .poll(() => tower.evaluate((node) => (node as HTMLImageElement).naturalWidth))
          .toBe(1000);
        expect(await tower.evaluate((node) => getComputedStyle(node).clipPath)).toContain(
          "polygon",
        );
        const examples = root.getByRole("list", { name: "Example tools" });
        await expect(examples.getByRole("listitem")).toHaveCount(8);
        const track = root.locator(".invite-track");
        await expect(track).toHaveCSS("animation-duration", "28s");
        const pause = button(root, "Pause logo animation");
        await pause.press("Enter");
        await expect(track).toHaveCSS("animation-play-state", "paused");
        await button(root, "Resume logo animation").press("Space");
        await expect(track).toHaveCSS("animation-play-state", "running");
        await root.locator(".invite-window").hover();
        await expect(track).toHaveCSS("animation-play-state", "paused");
        await root.getByRole("heading").hover();
        await expect(track).toHaveCSS("animation-play-state", "running");
        await page.emulateMedia({ reducedMotion: "reduce" });
        await expect(track).toHaveCSS("animation-name", "none");
        await expect(pause).toBeHidden();
        const bounds = await examples.evaluate((el) => ({
          width: el.clientWidth,
          content: el.scrollWidth,
        }));
        expect(bounds.content).toBeLessThanOrEqual(bounds.width);
        await launch(root);

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
