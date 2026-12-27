import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { browseBlocks, checkDocumentation } from "./callout-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "cta-4 " + primitive + " " + width + "px proof grid keeps all claims and local actions",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "cta", 4);
        const root = page.locator('[data-marketing="cta-4"]');
        await expect(root.getByRole("heading", { name: "Ship Finished Interfaces" })).toBeVisible();
        const panels = root.locator('[data-slot="frame-panel"]');
        await expect(panels).toHaveCount(3);
        await expect(panels.locator('[data-slot="item-title"]')).toHaveText([
          "600+ Blocks",
          "shadcn Compatible",
          "Theme-Aware",
        ]);
        await expect(panels.locator('[data-slot="icon-tile"]')).toHaveCount(3);
        const starts = await panels.evaluateAll((elements) =>
          elements.map((el) => Math.round(el.getBoundingClientRect().top)),
        );
        expect(new Set(starts).size).toBe(width < 768 ? 3 : 1);
        await checkDocumentation(root, "View Documentation");
        await browseBlocks(root);
      },
    );
  }
}
