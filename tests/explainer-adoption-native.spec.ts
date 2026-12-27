import { expect, test, type Locator, type Page } from "@playwright/test";
import { openMarketing, selectMarketingTab } from "./application-marketing-helpers";

async function checkColumns(steps: Locator, count: number, wide: boolean) {
  await expect(steps).toHaveCount(count);
  const positions = await steps.evaluateAll((elements) =>
    elements.map((element) => {
      const { top, left } = element.getBoundingClientRect();
      return [top, left];
    }),
  );
  expect(new Set(positions.map(([top]) => top)).size).toBe(wide ? 1 : count);
  expect(new Set(positions.map(([, left]) => left)).size).toBe(wide ? count : 1);
}

async function localRequest(page: Page) {
  const start = page.getByRole("button", { name: "Start building", exact: true });
  await start.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAccessibleName("Start your next chapter");
  await expect(dialog).toHaveAccessibleDescription(/No email will be sent/);
  await page.keyboard.press("Escape");
  await expect(start).toBeFocused();
  await start.click();
  await dialog.getByLabel("Your name").fill("Alex Example");
  const email = dialog.getByLabel("Work email");
  await email.fill("invalid");
  await dialog.getByRole("button", { name: "Continue" }).click();
  await expect(email).toBeFocused();
  await email.fill("alex@example.test");
  await email.press("Enter");
  await expect(dialog).toContainText("Your demo request is saved in this preview.");
  await dialog.getByRole("button", { name: "Keep exploring" }).click();
  await expect(start).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
}

async function resources(page: Page, docs = "View Docs", browse = "Browse Registry") {
  const registry = page.getByRole("button", { name: browse, exact: true });
  await registry.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAccessibleName("Bricklane registry");
  await selectMarketingTab(dialog, "Badge", "In review");
  await page.keyboard.press("Escape");
  await expect(registry).toBeFocused();
  const guide = page.getByRole("button", { name: docs, exact: true });
  await guide.press("Enter");
  await expect(dialog).toHaveAccessibleName("Bricklane quick start");
  await expect(dialog.getByRole("listitem")).toHaveCount(3);
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(guide).toBeFocused();
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320]) {
    test(
      "how-it-works-1 setup strip and source guide " + primitive + " " + width + "px",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "how-it-works", 1);
        const steps = page.getByRole("list", { name: "Setup steps" }).getByRole("listitem");
        await checkColumns(steps, 3, width === 1440);
        await resources(page);
        await localRequest(page);
      },
    );
    test(
      "how-it-works-2 onboarding actions and motion " + primitive + " " + width + "px",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "how-it-works", 2);
        const steps = page.getByRole("list", { name: "Onboarding steps" }).getByRole("listitem");
        await checkColumns(steps, 4, width === 1440);
        await expect(
          page.getByRole("list", { name: "Highlights" }).getByRole("listitem"),
        ).toHaveCount(2);
        await page.emulateMedia({ reducedMotion: "no-preference" });
        const scene = steps.first().locator(".explainer-tile").first();
        await expect(scene).toHaveCSS("animation-name", "explainer-drift");
        await page.emulateMedia({ reducedMotion: "reduce" });
        await expect(scene).toHaveCSS("animation-name", "none");
        await expect(steps.first().locator(".explainer-light")).toHaveCSS("animation-name", "none");
        const tile = await scene.locator(":scope > path").last().boundingBox();
        const mark = await scene.locator("svg > svg").boundingBox();
        if (!tile || !mark) throw new Error("Missing onboarding tile or brand mark");
        expect(mark.width).toBeGreaterThan(tile.width / 4);
        expect(mark.width).toBeLessThan(tile.width / 2);
        expect(Math.abs(mark.x + mark.width / 2 - (tile.x + tile.width / 2))).toBeLessThan(2);
        expect(Math.abs(mark.y + mark.height / 2 - (tile.y + tile.height / 2))).toBeLessThan(2);
        const closer = steps.first().getByRole("button", { name: "Take a closer look" });
        await closer.click();
        await expect(page.getByRole("dialog")).toHaveAccessibleName("Start your next chapter");
        await page.keyboard.press("Escape");
        await expect(closer).toBeFocused();
        await resources(page, "Read Documentation", "Explore Components");
        await resources(page);
        await localRequest(page);
      },
    );
    test(
      "how-it-works-3 five launch cards and shortcuts " + primitive + " " + width + "px",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "how-it-works", 3);
        const steps = page.getByRole("list", { name: "Launch steps" }).getByRole("listitem");
        await checkColumns(steps, 5, width === 1440);
        if (width === 1440) {
          await page.setViewportSize({ width: 840, height: 900 });
          const tops = await steps.evaluateAll((nodes) =>
            nodes.map((node) => node.getBoundingClientRect().top),
          );
          expect(tops[0]).toBe(tops[2]);
          expect(tops[3]).toBeGreaterThan(tops[2]);
          expect(tops[3]).toBe(tops[4]);
          await page.setViewportSize({ width, height: 1000 });
        }
        await resources(page);
        await localRequest(page);
      },
    );
  }
}
