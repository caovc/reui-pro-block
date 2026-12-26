import { test, expect, type Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });

async function openHelp(page: Page, primitive: string, width: number, id: "sheet-2" | "sheet-3") {
  const style = width < 640 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: "light" }),
  });
  await page.setViewportSize({ width, height: width === 320 ? 670 : width === 390 ? 844 : 980 });
  await page.goto(
    `${primitive === "base" ? "./base/" : "./"}#/preview/application/sheet/${id}?${preset}`,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const name = id === "sheet-2" ? "Help Center" : "Keyboard Shortcuts";
  const panel = page.getByRole("dialog", { name, exact: true });
  await expect(panel).toBeVisible();
  const button = (name: string) => panel.getByRole("button", { name, exact: true });
  const field = panel.getByRole("textbox");
  await expect(field).toBeFocused();
  expect(await panel.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
  const trigger = page.getByRole("button", { name: "Open " + name, exact: true });
  return { panel, button, field, trigger };
}

for (const primitive of ["base", "radix"]) {
  for (const width of [390, 1440]) {
    test(`Help Center ${primitive} ${width}px searches inside guides and restores the selected row on return`, async ({
      page,
    }) => {
      const { panel, button, field, trigger } = await openHelp(page, primitive, width, "sheet-2");
      await button("Search scope").click();
      await expect(
        panel.getByText("Search guide titles, sections, descriptions and steps."),
      ).toBeVisible();
      await field.fill("no such page");
      await expect(panel.getByText("No matching guides")).toBeVisible();
      await button("Clear search").click();
      await expect(field).toBeFocused();
      await field.fill("unique CSV");
      await expect(button("Data model")).toHaveCount(0);
      await button("Import data").press("Enter");
      const back = button("Back to guides");
      await expect(back).toBeFocused();
      await expect(panel.getByRole("listitem")).toHaveCount(3);
      await back.press("Enter");
      await expect(button("Import data")).toBeFocused();
      await expect(field).toHaveValue("unique CSV");
      await button("Clear search").click();
      await button("Launch checklist").click();
      await expect(panel.getByRole("listitem")).toHaveCount(6);
      await back.click();
      for (const title of ["Help center", "Contact support", "Terms and privacy"]) {
        await button(title).click();
        await expect(panel.getByRole("heading", { name: title, exact: true })).toBeVisible();
        await back.click();
        await expect(button(title)).toBeFocused();
      }
      await button("Shortcuts").click();
      await field.fill("alt down");
      await expect(panel.getByText("Move card down")).toBeVisible();
      await back.click();
      await expect(button("Shortcuts")).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
    });

    test(`Keyboard Shortcuts ${primitive} ${width}px filters a case-insensitive command, group and two-part sequence`, async ({
      page,
    }) => {
      const { panel, button, field, trigger } = await openHelp(page, primitive, width, "sheet-3");
      await expect(panel.getByRole("region")).toHaveCount(5);
      await field.fill("tRIage");
      await expect(panel.getByRole("region")).toHaveCount(1);
      await expect(panel.getByText("Change priority")).toBeVisible();
      await field.fill("G then P");
      await expect(panel.getByText("Go to projects")).toBeVisible();
      await expect(panel.locator('kbd[data-slot="kbd-group"]')).toHaveCount(2);
      await expect(panel.locator('kbd[data-slot="kbd"]')).toHaveText(["G", "P"]);
      await expect(panel.getByText("then", { exact: true })).toBeVisible();
      await field.fill("⌘K");
      await expect(panel.locator('kbd[data-slot="kbd-group"]')).toHaveCount(1);
      await expect(panel.locator('kbd[data-slot="kbd"]')).toHaveText(["Cmd", "K"]);
      await expect(panel.getByText("then", { exact: true })).toHaveCount(0);
      await field.fill("xxx none");
      await expect(panel.getByText("No matching shortcuts")).toBeVisible();
      await button("Clear search").click();
      await expect(panel.getByRole("region")).toHaveCount(5);
      await button("Close").click();
      await expect(trigger).toBeFocused();
    });
  }
  test(`Help Center ${primitive} 320px keeps support and keyboard references accessible`, async ({
    page,
  }) => {
    const { panel, button, field } = await openHelp(page, primitive, 320, "sheet-2");
    await expect(button("Terms and privacy")).toBeInViewport();
    await button("Shortcuts").click();
    await field.fill("shift backspace");
    await expect(panel.getByText("Clear read messages")).toBeInViewport();
    await expect(panel.locator('kbd[data-slot="kbd-group"]')).toBeInViewport({ ratio: 1 });
    await expect(panel.locator('kbd[data-slot="kbd"]')).toHaveText(["Shift", "Backspace"]);
  });
}
