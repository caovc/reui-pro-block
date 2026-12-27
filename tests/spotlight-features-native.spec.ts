import { expect, test } from "@playwright/test";
import { completeRequest } from "./callout-helpers";
import { openMarketing } from "./application-marketing-helpers";
import { quickStart, useRegistry, verifyTour } from "./spotlight-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "hero-11 " +
        primitive +
        " " +
        width +
        "px three keyboard-selectable features and local actions",
      async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await openMarketing(page, primitive, width, "hero", 11);
        const root = page.locator('[data-marketing="hero-11"]');

        await expect(root.getByRole("heading", { level: 1 })).toHaveText(
          "Design-ready shadcn MCP native",
        );
        const figure = root.getByRole("img", { name: "Sales analytics and orders" });
        await expect(figure).toContainText("Channel mix");
        await expect(figure.locator("tbody tr")).toHaveCount(4);
        const list = await root.getByRole("tablist").boundingBox();
        const panel = await root.getByRole("tabpanel").boundingBox();
        if (!list || !panel) throw new Error("Missing feature list or active console");
        if (width === 1440) expect(panel.x).toBeGreaterThanOrEqual(list.x + list.width - 1);
        else expect(panel.y).toBeGreaterThanOrEqual(list.y + list.height - 1);
        await useRegistry(root, "Meet 600+ Bricklane Blocks");
        await quickStart(root, "Read Docs");
        await completeRequest(root.getByRole("button", { name: "Start with Cursor" }));
        await verifyTour(
          root,
          [
            ["Design with ready-made blocks", "Sales analytics and orders", "Order queue"],
            ["Build with MCP workflows", "Crew coverage and demand", "Coverage review"],
            ["Ship with Agent Skills", "People dashboard and calendar", "Team sync"],
          ],
          true,
        );
      },
    );
  }
}
