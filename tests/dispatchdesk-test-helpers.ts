import { readFile } from "node:fs/promises";
import { expect, type Page } from "@playwright/test";

export function inventoryControls(page: Page) {
  const button = (name: string) => page.getByRole("button", { name, exact: true }).last();
  const modal = (name: string) => page.getByRole("dialog", { name, exact: true });
  const spin = (name: string) => page.getByRole("spinbutton", { name, exact: true });
  const field = (name: string) => page.getByRole("textbox", { name, exact: true });
  const choose = async (name: string, value: string) => {
    await page.getByRole("combobox", { name, exact: true }).click();
    await page.getByRole("option", { name: value, exact: true }).click();
  };
  const fits = async (kind: "sheet" | "dialog" = "sheet") => {
    const body = page.locator("[data-dispatch-body]");
    await expect(body).toBeVisible();
    const panel = page.locator('[data-slot="sheet-content"]').filter({ has: body });
    if (kind === "sheet" && page.viewportSize()?.width === 390) {
      await expect(panel).toBeVisible();
      await expect
        .poll(() => panel.evaluate((el) => el.getBoundingClientRect().width))
        .toBeCloseTo(292.5, 1);
    }
    await expect.poll(() => body.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  };
  const labelFile = async (expected: string) => {
    const download = page.waitForEvent("download");
    await button("Download PDF").click();
    const pdf = await download;
    expect(pdf.suggestedFilename()).toBe("SO-OR-4362-label.pdf");
    const text = await readFile(await pdf.path(), "latin1");
    expect(text.startsWith("%PDF-")).toBe(true);
    expect(text).toContain("BL-OR-4362-17");
    expect(text).toContain("Forest Grove, OR 97116");
    expect(text).toContain(expected);
  };
  return { button, modal, spin, field, choose, fits, labelFile };
}
