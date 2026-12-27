import { expect, test } from "@playwright/test";
import { completeRequest } from "./callout-helpers";
import { openMarketing } from "./application-marketing-helpers";
import { readRatings, useRegistry, verifyTour } from "./spotlight-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "hero-9 " +
        primitive +
        " " +
        width +
        "px six registry views, final Docs pause, design preview and reviews",
      async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await openMarketing(page, primitive, width, "hero", 9);
        const root = page.locator('[data-marketing="hero-9"]');

        await expect(root.getByRole("heading", { level: 1 }).locator("mark")).toHaveText(
          "Next.js apps",
        );
        const overview = root.getByRole("img", { name: "Registry overview" });
        await expect(overview).toContainText("Popular blocks");
        await expect(overview).toContainText("Recent activity");
        await expect(overview).toContainText("Installs 3,294");
        await expect(overview).toContainText("Target 3,043");
        await expect(overview).toContainText("Gap +251");
        await expect(overview.locator(".recharts-bar-rectangle")).toHaveCount(42);
        const tabs = root.getByRole("tablist", { name: "Registry tour" }).getByRole("tab");
        const rows = await tabs.evaluateAll(
          (items) => new Set(items.map((item) => item.getBoundingClientRect().top)).size,
        );
        expect(rows).toBe(width === 1440 ? 1 : 2);
        await readRatings(root);
        await useRegistry(root, "Browse Bricklane Blocks");
        await completeRequest(root.getByRole("button", { name: "Open in Cursor" }));
        await useRegistry(root, "View in Figma");
        await verifyTour(root, [
          ["Overview", "Registry overview", "CLI and MCP installs over time"],
          ["Components", "Component categories", "Authentication"],
          ["Workflows", "Agent workflows", "bricklane publish"],
          ["Integrations", "Sample integrations", "Huddle"],
          ["Templates", "Template gallery", "Next.js · 16 pages"],
          ["Docs", "Documentation preview", "Coming soon"],
        ]);
      },
    );
  }
}
