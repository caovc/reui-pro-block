import { expect, test, type Locator } from "@playwright/test";

async function box(control: Locator) {
  const bounds = await control.boundingBox();
  expect(bounds).not.toBeNull();
  return bounds!;
}

function near(value: number, target: number, label: string) {
  expect.soft(Math.abs(value - target), label).toBeLessThanOrEqual(1);
}

for (const [primitive, mount] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  for (const [width, height] of [
    [1440, 1000],
    [390, 844],
    [320, 640],
  ] as const) {
    test(`Miro ${primitive} ${width} keeps booking times aligned and the footer clear`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const preset = new URLSearchParams({
        preset: JSON.stringify({ primitive, style: "nova", mode: "light" }),
      });
      await page.goto(`${mount}#/template-preview/miro?${preset}`);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await expect(page.locator("html")).toHaveAttribute("data-ui-style", "nova");
      if (width < 768) {
        await page.getByRole("button", { name: "Toggle Sidebar", exact: true }).click();
      }
      const panel = page.locator(".miro-dashboard-sidebar:visible");
      for (const name of ["Chairs that ran", "Never opened"]) {
        const group = panel.getByRole("button", { name, exact: true });
        await expect(group).toBeVisible();
        near((await box(group)).height, 32, name);
      }
      const slots = panel.locator(".miro-open-slot");
      await expect(slots).toHaveCount(5);
      const last = await box(slots.last());
      const more = await box(panel.getByRole("button", { name: "Show all 18" }));
      near(more.y - last.y - last.height, 4, "Space before Show all");
      await slots.filter({ hasText: "8:45 AM" }).click();
      const sheet = page.getByRole("dialog", { name: "New Booking", exact: true });
      const start = sheet.getByRole("combobox", { name: "Start", exact: true });
      const end = sheet.getByRole("combobox", { name: "End", exact: true });
      await expect(start).toHaveText("08:45 AM");
      await expect(end).toHaveText("09:15 AM");
      await sheet.evaluate(async (element) => {
        await document.fonts.ready;
        await Promise.all(element.getAnimations().map((animation) => animation.finished));
      });
      const bounds = await box(sheet);
      const first = await box(start);
      const second = await box(end);
      near(width - bounds.x - bounds.width, 16, "Sheet right inset");
      near(bounds.y, 16, "Sheet top inset");
      near(height - bounds.y - bounds.height, 16, "Sheet bottom inset");
      near(bounds.width, Math.min(480, width - 32), "Sheet width");
      near(second.y, first.y, "Both times share a row");
      near(second.x - first.x - first.width, 12, "Time column gap");
      near(second.width, first.width, "Equal time columns");
      near(first.x - bounds.x, 21, "Start inset");
      near(bounds.x + bounds.width - second.x - second.width, 20, "End inset");
      if (width >= 390) {
        near(first.y, 411, "Time row position");
        const note = await box(sheet.locator("textarea"));
        const footer = await box(sheet.locator('[data-slot="sheet-footer"]'));
        expect.soft(note.y + note.height).toBeLessThanOrEqual(footer.y);
      }
      const overflow = await sheet.evaluate((root) => {
        const elements = [
          document.documentElement,
          root,
          ...root.querySelectorAll(".bt-form, label, [role=combobox]"),
        ];
        return elements
          .filter((element) => element.scrollWidth > element.clientWidth + 1)
          .map((element) => element.getAttribute("aria-label") ?? element.tagName);
      });
      expect(overflow).toEqual([]);
      const note = sheet.locator("textarea");
      await note.scrollIntoViewIfNeeded();
      await expect(note).toBeInViewport({ ratio: 1 });
      await expect(sheet.getByRole("button", { name: "Save" })).toBeInViewport({ ratio: 1 });
      await sheet.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(sheet).toBeHidden();
    });
  }
}
