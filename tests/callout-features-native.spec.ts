import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { browseBlocks, checkDocumentation } from "./callout-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "cta-2 " +
        primitive +
        " " +
        width +
        "px feature strip adapts its art and opens local examples",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "cta", 2);
        const root = page.locator('[data-marketing="cta-2"]');
        await expect(
          root.getByRole("heading", { name: "Bricklane Blocks. Ship Faster." }),
        ).toBeVisible();
        const art = root.locator('[data-slot="item"][role="img"]');
        await expect(art).toHaveCount(1);
        await expect(art).toBeVisible({ visible: width >= 768 });
        await expect(root.getByRole("listitem")).toHaveText([
          "Copy & paste ready",
          "Theme-aware tokens",
          "TypeScript first",
        ]);
        await browseBlocks(root);
        await checkDocumentation(root, "Read The Docs");
      },
    );
  }
}
