import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "blog-2 " +
        primitive +
        " " +
        width +
        "px whole-cover links, hover motion and keyboard return",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "blog", 2);
        const link = (name: string) => page.getByRole("link", { name, exact: true });
        const title = (name: string) => page.getByRole("heading", { name, level: 1, exact: true });

        const cards = page.getByRole("article");
        await expect(cards).toHaveCount(3);
        await expect(title("Insights & Field Notes.")).toBeVisible();
        await expect(page.getByRole("link")).toHaveCount(3);
        await expect(cards.locator('[data-slot="badge"]')).toHaveText([
          "Experience Signals",
          "Launch Systems",
          "Growth Loops",
        ]);
        await expect(cards.first()).toContainText("Clarity Layer");
        const size = await cards.first().boundingBox();
        expect(size!.height).toBe(width === 1440 ? 432 : 320);
        const cover = link("Read Interface Signals");
        const image = cards.first().locator("img");
        const target = await cover.boundingBox();
        expect(target).toEqual(size);
        const zoom = () =>
          image.evaluate(
            (element) =>
              element.getBoundingClientRect().width / (element as HTMLImageElement).offsetWidth,
          );
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await cover.hover();
        await expect.poll(zoom).toBeGreaterThan(1.03);
        await page.emulateMedia({ reducedMotion: "reduce" });
        await expect.poll(zoom).toBeCloseTo(1, 2);
        await cover.press("Enter");
        await expect(title("Interface Signals")).toBeFocused();
        await expect(page.locator("blockquote")).toContainText("receipt");
        await link("Blog").press("Enter");
        await expect(cover).toBeFocused();
        await link("Read Shipping Rituals").click();
        await expect(title("Shipping Rituals")).toBeFocused();
        await link("Blog").click();
        await link("Read No-Code Loops").press("Enter");
        await expect(title("No-Code Loops")).toBeFocused();

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
