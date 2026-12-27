import { expect, test, type Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });

async function openPanel(page: Page, primitive: string, notifications: boolean) {
  const style = notifications ? "sera" : "nova";
  const id = notifications ? "sheet-7" : "sheet-15";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: notifications ? "dark" : "light" }),
  });
  await page.setViewportSize(
    notifications ? { width: 320, height: 680 } : { width: 1440, height: 1000 },
  );
  await page.goto(
    (primitive === "base" ? "./base/" : "./") + "#/preview/application/sheet/" + id + "?" + preset,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const sheet = page.getByRole("dialog", {
    name: notifications ? "Notifications Feed" : "Canary Rollout",
    exact: true,
  });
  await expect(sheet).toBeVisible();
  return sheet;
}

for (const primitive of ["base", "radix"]) {
  test(
    primitive + " keeps both attachment buttons in the notification row with wider fallback text",
    async ({ page }) => {
      const sheet = await openPanel(page, primitive, true);
      // Model a font substitution with wider text, after the real theme loads.
      await page.addStyleTag({
        content: ".tempo-notification-item * { font-family: 'DejaVu Sans', monospace !important; }",
      });
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const viewport = sheet.locator('[data-slot="scroll-area-viewport"]').first();
      const preview = sheet.getByRole("button", { name: /^timeline\.txt/ });
      const download = sheet.getByRole("button", { name: "Download timeline.txt", exact: true });
      await expect(preview).toBeVisible();
      await expect(download).toBeVisible();
      expect(await viewport.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
      for (const button of [preview, download]) {
        expect(
          await button.evaluate((node) => {
            const rect = node.getBoundingClientRect();
            const parent = node.parentElement!.getBoundingClientRect();
            return (
              rect.left >= parent.left &&
              rect.right <= parent.right &&
              node.scrollWidth <= node.clientWidth
            );
          }),
        ).toBe(true);
      }
      await preview.press("Enter");
      const file = page.getByRole("dialog", { name: "timeline.txt", exact: true });
      await expect(file).toContainText("Bricklane project timeline");
      await page.keyboard.press("Escape");
      await expect(file).toBeHidden();
      await expect(sheet).toBeVisible();
    },
  );
  test(
    primitive + " dismisses the deployment confirmation and sheet on separate Escape presses",
    async ({ page }) => {
      const sheet = await openPanel(page, primitive, false);
      const rollback = sheet.getByRole("button", { name: "Roll back", exact: true });
      await sheet.getByRole("button", { name: "Pause", exact: true }).click();
      await rollback.press("Enter");
      const alert = page.getByRole("alertdialog", {
        name: "Roll back this deployment?",
        exact: true,
      });
      await expect(alert.getByRole("button", { name: "Cancel", exact: true })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(alert).toBeHidden();
      await expect(rollback).toBeFocused();
      await expect(sheet.getByRole("button", { name: "Resume", exact: true })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(sheet).toBeHidden();
      await expect(
        page.getByRole("button", { name: "Open Canary Rollout", exact: true }),
      ).toBeFocused();
    },
  );
}
