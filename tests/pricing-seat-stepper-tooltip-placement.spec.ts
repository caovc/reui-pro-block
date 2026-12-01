import { expect, test, type Locator } from "@playwright/test";

test.use({ colorScheme: "light", deviceScaleFactor: 1 });

async function settledBounds(element: Locator) {
  return element.evaluate(async (node) => {
    await Promise.allSettled(
      node
        .getAnimations()
        .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime))
        .map((animation) => animation.finished),
    );
    const bounds = node.getBoundingClientRect();
    return { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height };
  });
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [1440, 390]) {
    test(`Pricing1 ${primitive} ${width} hint matches its public foundation placement`, async ({
      page,
    }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1100 });
      const preset = new URLSearchParams({
        preset: JSON.stringify({ primitive, style: "nova", mode: "light" }),
      });
      await page.goto(
        `${primitive === "base" ? "/base/" : "/"}#/preview/marketing/pricing/pricing-1?${preset}`,
      );
      await expect(page).toHaveTitle("Seat Stepper Pricing — Preview");
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      const section = page.locator(".seat-stepper-pricing");
      await expect(section.getByRole("heading", { name: "Pricing", exact: true })).toBeVisible();
      await page.evaluate(() => document.fonts.ready);

      const trigger = section.getByRole("button", { name: "170 open primitives", exact: true });
      const popup = page.locator('.ssp-tooltip[data-slot="tooltip-content"]');
      const checkPlacement = async () => {
        await expect(popup).toBeVisible();
        await expect(popup).toHaveText("Buttons, forms, overlays and data display.");
        const bounds = await settledBounds(popup);
        const anchor = await settledBounds(trigger);
        // Captured from the visible public popup, not Radix's 1px accessible wrapper:
        // /preview/radix/pricing-1 has a 10px gap; /preview/base/pricing-1 has 4px.
        expect(anchor.y - (bounds.y + bounds.height)).toBeCloseTo(primitive === "base" ? 4 : 10);
        expect(bounds.height).toBe(28);
        if (width === 390) {
          expect(bounds.x).toBe(primitive === "base" ? 5 : 0);
        } else {
          // Floating UI snaps to physical pixels. At DPR 1 an exact half-pixel
          // centre has two equally near integer positions; CSS width serialization
          // can make either one the runtime's rounded result.
          expect(await page.evaluate(() => devicePixelRatio)).toBe(1);
          const centeredX = anchor.x + (anchor.width - bounds.width) / 2;
          const nearestDistance = Math.min(
            centeredX - Math.floor(centeredX),
            Math.ceil(centeredX) - centeredX,
          );
          expect(Number.isInteger(bounds.x)).toBe(true);
          expect(Math.abs(bounds.x - centeredX)).toBe(nearestDistance);
        }
      };

      await trigger.hover();
      await checkPlacement();
      await page.screenshot({ path: info.outputPath("hover-hint.png"), fullPage: false });
      await page.keyboard.press("Escape");
      await expect(popup).toBeHidden();
      await page.mouse.move(0, 0);

      await page.keyboard.press("Tab");
      await expect(
        section.getByRole("tab", { name: "Yearly Save 20%", exact: true }),
      ).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(trigger).toBeFocused();
      await checkPlacement();
      await page.screenshot({ path: info.outputPath("keyboard-hint.png"), fullPage: false });
      await page.keyboard.press("Escape");
      await expect(popup).toBeHidden();
      await expect(trigger).toBeFocused();
      expect(errors).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    });
  }
}
