import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { closeAndRestore, openDemo, useRegistry } from "./spotlight-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "hero-12 " +
        primitive +
        " " +
        width +
        "px brand cloud, coverage detail, plan selection and undo",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "hero", 12);
        const root = page.locator('[data-marketing="hero-12"]');

        await expect(root.getByRole("heading", { level: 1 })).toHaveText(
          "Modern shadcn/ui made for MCP",
        );
        const marks = root.getByRole("list", { name: "Example platforms" }).getByRole("listitem");
        await expect(marks).toHaveText([
          "Vercel",
          "n8n",
          "Supabase",
          "stripe",
          "GitHub",
          "OpenAI",
          "bolt",
          "PayPal",
        ]);
        const rowCount = await marks.evaluateAll(
          (items) =>
            new Set(
              items.map(
                (item) =>
                  item.getBoundingClientRect().top + item.getBoundingClientRect().height / 2,
              ),
            ).size,
        );
        if (width === 1440) expect(rowCount).toBe(1);
        else expect(rowCount).toBeGreaterThan(1);
        const figure = root.getByRole("img", { name: "Crew coverage and demand" });
        for (const section of ["Coverage review", "Action queue", "Demand mix"]) {
          await expect(figure).toContainText(section);
        }
        await expect(figure.locator(".recharts-bar-rectangle")).toHaveCount(42);
        await useRegistry(root, "Meet 600+ Blocks in Bricklane");
        await useRegistry(root, "Explore Blocks");
        const choose = root.getByRole("button", { name: "Choose Plan" });
        await choose.click();
        const dialog = page.getByRole("dialog", { name: "Compare plans" });
        await expect(dialog.getByRole("radio", { name: /Starter/ })).toBeChecked();
        const studio = dialog.getByRole("radio", { name: /Studio/ });
        await studio.click();
        await expect(studio).toBeChecked();
        await dialog.getByRole("button", { name: "Select plan" }).click();
        await expect(dialog.getByRole("status")).toHaveText("Studio selected for this preview.");
        await dialog.getByRole("button", { name: "Undo selection" }).click();
        await expect(dialog.getByRole("status")).toHaveCount(0);
        await closeAndRestore(choose, "Compare plans");
        await openDemo(root, true);
      },
    );
  }
}
