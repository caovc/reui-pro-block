import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { launch, button } from "./invite-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "cta-15 " +
        primitive +
        " " +
        width +
        "px amber CTA keeps the four outcomes visible across the split",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "cta", 15);
        const root = page.locator('[data-marketing="cta-15"]');

        const list = root.getByRole("list", { name: "What you can build" });
        await expect(list.getByRole("listitem")).toHaveText([
          "Ship polished pages without rebuilding",
          "Connect AI agents with MCP tools",
          "Keep keyboard access consistent across screens and workflows",
          "Reuse design tokens as your product grows",
        ]);
        const action = button(root, "Start Building");
        const [primary, results] = await Promise.all([action.boundingBox(), list.boundingBox()]);
        if (!primary || !results) throw new Error("Missing CTA or checklist");
        if (width === 1440) expect(results.x).toBeGreaterThan(primary.x + primary.width);
        else expect(results.y).toBeGreaterThan(primary.y + primary.height);
        await page.setViewportSize({ width: 943, height: 960 });
        const top = () => list.evaluate((el) => el.getBoundingClientRect().top);
        const start = () => action.evaluate((el) => el.getBoundingClientRect().bottom);
        expect(await top()).toBeGreaterThan(await start());
        await page.setViewportSize({ width: 944, height: 960 });
        expect(await top()).toBeLessThan(await start());
        await page.setViewportSize({
          width,
          height: width === 320 ? 680 : width === 390 ? 844 : 1000,
        });
        await launch(root);

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
