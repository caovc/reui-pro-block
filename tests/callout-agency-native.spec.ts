import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { completeRequest } from "./callout-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "cta-7 " +
        primitive +
        " " +
        width +
        "px agency booking opens both actions and scales the order console",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "cta", 7);
        const root = page.locator('[data-marketing="cta-7"]');
        await expect(
          root.getByRole("heading", { name: "Build Something People Love" }),
        ).toBeVisible();
        const marks = root.getByRole("list", { name: "Illustrative team marks" });
        await expect(marks.getByRole("listitem")).toHaveCount(6);
        const mesh = root.locator(".callout-mesh");
        const preview = mesh.getByRole("img", { name: "Sales analytics and orders" });
        for (const metric of ["Net revenue", "Units moved", "New buyers", "Cart recovery"]) {
          await expect(preview.getByText(metric, { exact: true })).toBeVisible();
        }
        for (const title of ["Revenue pace", "Channel mix"]) {
          const panel = preview.locator('[data-slot="card"]').filter({ hasText: title });
          await expect(panel.locator(".recharts-surface")).toBeVisible();
        }
        const queue = preview.locator('[data-slot="card"]').filter({ hasText: "Order queue" });
        await expect(queue.locator("tbody tr")).toHaveCount(4);
        await expect(queue.locator("tbody tr td:first-child")).toHaveText([
          "BL-2408",
          "BL-2407",
          "BL-2406",
          "BL-2405",
        ]);
        await expect(queue.locator("tbody [data-slot='progress']")).toHaveCount(4);
        await expect(preview.locator('button, input, [tabindex="0"]')).toHaveCount(0);
        const shape = await mesh.boundingBox();
        const thumbnail = await preview.boundingBox();
        const title = await root
          .getByRole("heading", { name: "Build Something People Love" })
          .boundingBox();
        if (!shape || !thumbnail || !title) throw new Error("Missing dashboard geometry");
        expect(Math.abs(thumbnail.width / shape.width - 0.875)).toBeLessThan(0.01);
        if (width < 1024) expect(shape.y).toBeGreaterThan(title.y + title.height);
        else expect(shape.x).toBeGreaterThan(title.x + title.width);
        const track = root.locator(".callout-marks-track");
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await expect(track).toHaveCSS("animation-duration", "32s");
        await page.emulateMedia({ reducedMotion: "reduce" });
        await expect(track).toHaveCSS("animation-name", "none");
        expect(
          await mesh
            .locator(".callout-plots")
            .evaluate((el) => getComputedStyle(el, "::after").animationName),
        ).toBe("none");
        for (const prompt of ["Book a Call", "Contact Us"]) {
          await completeRequest(root.getByRole("button", { name: prompt }), prompt);
        }

        const launch = mesh.getByRole("button", { name: "Open interactive console" });
        await launch.focus();
        await launch.press("Enter");
        const consoleView = page.getByRole("dialog", { name: "Interactive console" });
        await expect(consoleView.getByText("$24,800")).toBeVisible();
        await consoleView.getByText("Month", { exact: true }).click();
        await expect(consoleView.getByText("$98,450")).toBeVisible();
        await consoleView.getByRole("button", { name: "Period 1, 28 events" }).click();
        await expect(consoleView.getByRole("status")).toContainText("28 events recorded");
        await consoleView.getByRole("button", { name: "Dismiss console message" }).click();
        await expect(consoleView.getByRole("status")).toHaveCount(0);
        if (width >= 640) {
          await consoleView.getByRole("button", { name: "Security" }).click();
          await expect(consoleView.getByText("Protected")).toBeVisible();
        }
        expect(await consoleView.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
        await page.keyboard.press("Escape");
        await expect(launch).toBeFocused();
      },
    );
  }
}
