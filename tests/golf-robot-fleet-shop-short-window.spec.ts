import { expect, test } from "@playwright/test";

for (const [primitive, root] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  for (const [width, height] of [
    [1024, 600],
    [1280, 480],
  ] as const) {
    test(`Golf shop ${primitive} ${width}x${height} reaches low stock and Beacon with the keyboard`, async ({
      page,
    }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: "reduce" });
      const preset = encodeURIComponent(
        JSON.stringify({ primitive, style: "nova", mode: "light" }),
      );
      await page.goto(`${root}#/template-preview/golf-robot-fleet/shop?preset=${preset}`);
      const main = page.locator('[data-golf-club-page="shop"]');
      await expect(main.getByRole("heading", { name: "Pro shop", exact: true })).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await page.evaluate(() => document.fonts.ready);
      const highlights = main.getByRole("complementary", { name: "Highlights", exact: true });
      const list = highlights.getByRole("list", { name: "Low stock items", exact: true });
      await expect(list).toBeVisible();
      const initial = await list.boundingBox();
      expect(initial?.height).toBeGreaterThanOrEqual(56);
      let tabs = 0;
      for (; tabs < 230; tabs++) {
        await page.keyboard.press("Tab");
        if (await list.evaluate((element) => element === document.activeElement)) break;
      }
      expect(tabs).toBeLessThan(230);
      await expect(list).toBeFocused();
      await page.keyboard.press("End");
      await expect(list.locator("li").last()).toBeInViewport({ ratio: 0.95 });
      await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
      await info.attach(`${width}x${height}-stock-keyboard-end`, {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      const beacon = highlights.getByRole("button", { name: /^Beacon Ask about/ });
      await page.keyboard.press("Tab");
      await expect(beacon).toBeFocused();
      await expect(beacon).toBeInViewport({ ratio: 0.95 });
      const bounds = await beacon.boundingBox();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
      await page.keyboard.press("Enter");
      await expect(page.getByRole("dialog")).toBeVisible();
      await info.attach(`${width}x${height}-beacon-keyboard-open`, {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      expect(errors).toEqual([]);
    });
  }
}
