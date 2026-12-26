import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

test.use({ actionTimeout: 5000 });

async function auditSheet(page: Page, primitive: string, width: number) {
  const style = width < 640 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: "light" }),
  });
  await page.setViewportSize({ width, height: width < 640 ? 844 : 980 });
  await page.goto(
    `${primitive === "base" ? "./base/" : "./"}#/preview/application/sheet/sheet-14?${preset}`,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const sheet = page.getByRole("dialog", { name: "Audit Event Detail", exact: true });
  const button = (name: string) => sheet.getByRole("button", { name, exact: true });
  const tab = (name: string) => sheet.getByRole("tab", { name, exact: true });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByText("1 of 65", { exact: true })).toBeVisible();
  await expect(button("Save changes")).toHaveCount(0);
  return { sheet, button, tab };
}

for (const primitive of ["base", "radix"]) {
  test(`Audit event ${primitive} 320px preserves keyboard navigation and a manual sharing path`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      // Browsers without Clipboard API support omit the property entirely.
      Reflect.deleteProperty(Navigator.prototype, "clipboard");
    });
    const { sheet, button } = await auditSheet(page, primitive, 320);
    expect(await page.evaluate(() => "clipboard" in navigator)).toBe(false);
    await button("Next event").click();
    await button("Previous event").click();
    await expect(button("Previous event")).toBeDisabled();
    await page.keyboard.press("j");
    await expect(sheet.getByText("2 of 65")).toBeVisible();
    await button("Copy link").click();
    const field = sheet.getByRole("textbox", { name: "Copy this event link manually" });
    await expect(field).toHaveValue(/audit-event=EVT-/);
    await field.focus();
    await page.keyboard.press("k");
    await expect(sheet.getByText("2 of 65")).toBeVisible();
    await button("Previous event").click();
    await expect(field).toHaveCount(0);
  });
  for (const width of [390, 1440]) {
    test(`Audit event ${primitive} ${width}px navigates the resource and can undo a review`, async ({
      page,
    }) => {
      const { sheet, button, tab } = await auditSheet(page, primitive, width);
      await expect(button("Previous event")).toBeDisabled();
      await button("Resource history").click();
      await expect(button("Resource history")).toHaveAttribute("aria-pressed", "true");
      await expect(sheet.getByText("1 of 5")).toBeVisible();
      await button("Next event").click();
      await expect(sheet.getByRole("alert")).toContainText("Access denied");
      await button("Mark reviewed").click();
      await expect(sheet.getByRole("status")).toHaveText("Reviewed by Alex Morgan");
      await button("Undo").click();
      await expect(button("Mark reviewed")).toBeVisible();
      await button("Mark reviewed").click();
      await page.keyboard.press("k");
      await expect(sheet.getByText("1 of 5")).toBeVisible();
      await expect(button("Mark reviewed")).toBeVisible();
      await page.keyboard.press("j");
      await expect(button("Mark unreviewed")).toBeVisible();
      await tab("Changes").click();
      // Base UI keeps the outgoing panel inert during the tab transition.
      const changes = sheet.getByRole("tabpanel", { name: "Changes", exact: true });
      await expect(tab("Changes")).toHaveAttribute("aria-selected", "true");
      await expect(changes).toBeVisible();
      await expect(changes).toContainText("No change was applied");
      await button("Previous event").click();
      await expect(changes).toContainText("canaryWeight");
      await tab("Related").click();
      await sheet.getByRole("button", { name: /^View EVT-.*deployment.create/ }).click();
      await expect(tab("Details")).toHaveAttribute("aria-selected", "true");
      // The outgoing timeline can still contain a level-three title for the same event.
      const title = sheet.getByRole("heading", {
        name: "deployment.create",
        level: 2,
        exact: true,
      });
      await expect(title).toBeFocused();
      await expect(sheet.getByRole("tabpanel", { name: "Related", exact: true })).toBeHidden();
      await expect(title).toBeFocused();
      await expect(button("Next event")).toBeDisabled();
      await button("Resource history").click();
      await button("Next event").click();
      await expect(sheet.getByRole("alert")).toContainText("Operation failed");
      await page.keyboard.press("Escape");
      await expect(sheet).toBeHidden();
      const open = page.getByRole("button", { name: "Open Audit Event Detail", exact: true });
      await expect(open).toBeFocused();
      await open.press("Enter");
      await expect(sheet).toBeVisible();
      await button("Close").click();
      await expect(open).toBeFocused();
    });
    test(`Audit event ${primitive} ${width}px shares the selected event and exports its reviewed JSON`, async ({
      page,
      context,
    }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      const { sheet, button, tab } = await auditSheet(page, primitive, width);
      await button("Next event").click();
      await button("Copy event ID").click();
      const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
      await expect.poll(clipboard).toMatch(/^EVT-/);
      const id = await clipboard();
      await button("Mark reviewed").click();
      await tab("Raw").click();
      await button("Copy JSON").click();
      await expect.poll(clipboard).toContain('"reviewedBy": "Alex Morgan"');
      const raw = await clipboard();
      expect(JSON.parse(raw)).toMatchObject({ id, outcome: "Denied" });
      const pending = page.waitForEvent("download");
      await button(`Download ${id}.json`).click();
      const file = await pending;
      expect(file.suggestedFilename()).toBe(id + ".json");
      expect(await readFile(await file.path(), "utf8")).toBe(raw);
      await button("Copy link").click();
      await expect.poll(clipboard).toContain("audit-event=" + id);
      const link = new URL(await clipboard());
      expect(link.origin).toEqual(new URL(page.url()).origin);
      await page.goto(link.href);
      await expect(sheet.getByText(id, { exact: true })).toBeVisible();
      await expect(sheet.getByRole("alert")).toContainText("Access denied");
      // Navigating to a shared link mounts a fresh sheet. A visible title can
      // precede the end of the slide-in on both desktop and mobile.
      await expect
        .poll(() =>
          sheet.evaluate((node) => ({
            moving: node
              .getAnimations()
              .some((animation) => animation.pending || animation.playState === "running"),
            transform: getComputedStyle(node).transform,
            translate: getComputedStyle(node).translate,
          })),
        )
        .toEqual({ moving: false, transform: "none", translate: "none" });
      const bounds = (await sheet.boundingBox())!;
      expect(bounds.x).toBeGreaterThan(0);
      expect(bounds.x + bounds.width).toBeLessThan(width);
      expect(await sheet.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
    });
  }
}
