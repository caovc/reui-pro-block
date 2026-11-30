import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { strFromU8, unzipSync } from "fflate";

for (const [foundation, root] of [
  ["base", "/base/"],
  ["radix", "/"],
] as const) {
  for (const width of [390, 1440]) {
    test(`Merchant ${foundation} ${width}px keeps the stock summary aligned with the reference`, async ({
      page,
    }, info) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      const preset = new URLSearchParams({
        preset: JSON.stringify({ primitive: foundation, style: "nova", mode: "light" }),
      });
      await page.goto(root + "#/template-preview/merchant?" + preset);
      const group = page.getByRole("group", { name: "Stock health", exact: true });
      await expect(group).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const box = await group.boundingBox();
      expect(box!.x).toBeCloseTo(width === 390 ? 18 : 274, 0);
      expect(box!.y).toBeCloseTo(66, 0);
      expect(box!.width).toBeCloseTo(width === 390 ? 354 : 1148, 0);
      const heights = await group
        .locator(':scope > [data-slot="frame"]')
        .evaluateAll((cards) => cards.map((c) => Math.round(c.getBoundingClientRect().height)));
      expect(heights).toEqual(width === 390 ? [175, 207, 207, 207] : [207, 207, 207, 207]);
      await page.screenshot({ path: info.outputPath("stock-summary.png") });
    });
  }
  test(`Merchant ${foundation} cycle count corrects stock at one location and restores focus`, async ({
    page,
  }) => {
    await page.goto(root + "#/templates/merchant");
    const more = page.getByRole("button", { name: "More inventory actions" });
    async function cycle() {
      await more.click();
      await page.getByRole("menuitem", { name: "Start cycle count" }).click();
      return page.getByRole("dialog", { name: "Cycle count" });
    }
    let dialog = await cycle();
    const first = dialog.getByRole("listitem").first();
    const stock = first.getByRole("textbox");
    const amount = Number((await stock.inputValue()).replaceAll(",", ""));
    await first.getByRole("button", { name: /increment|increase/i }).click();
    await expect(stock).toHaveValue(String(amount + 1));
    await dialog.getByRole("button", { name: "Save count" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(more).toBeFocused();
    dialog = await cycle();
    await expect(dialog.getByRole("listitem").first().getByRole("textbox")).toHaveValue(
      String(amount + 1),
    );
    await dialog
      .getByRole(foundation === "radix" ? "radio" : "button", { name: "East DC" })
      .click();
    const east = dialog.getByRole("listitem").first().getByRole("textbox");
    const eastBefore = await east.inputValue();
    await dialog
      .getByRole("listitem")
      .first()
      .getByRole("button", { name: /increment|increase/i })
      .click();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    dialog = await cycle();
    await dialog
      .getByRole(foundation === "radix" ? "radio" : "button", { name: "East DC" })
      .click();
    await expect(dialog.getByRole("listitem").first().getByRole("textbox")).toHaveValue(eastBefore);
  });
  test(`Merchant ${foundation} edits an open forecast month and preserves the closed trading period`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(root + "#/templates/merchant");
    const planning = page.getByRole("navigation", { name: "Planning", exact: true });
    await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
    const group = planning.getByRole("button", { name: "Plan", exact: true });
    await group.click();
    await expect(page).toHaveURL(/templates\/merchant$/);
    await expect(group).toHaveAttribute("aria-expanded", "true");
    await planning.getByRole("link", { name: "Forecast", exact: true }).click();
    const september = page.getByRole("button", { name: "Inspect Connected audio, Sep 2026" });
    await september.click();
    await expect(page.getByText("This month is closed.")).toBeVisible();
    await expect(page.getByRole("spinbutton", { name: "Forecast (USD)" })).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(september).toBeFocused();
    const october = page.getByRole("button", { name: "Inspect Connected audio, Oct 2026" });
    await october.click();
    await page.getByRole("spinbutton", { name: "Forecast (USD)" }).fill("43210.15");
    await page.getByRole("button", { name: "Save forecast" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await planning.getByRole("link", { name: "Home", exact: true }).click();
    await planning.getByRole("link", { name: /Connected audio/ }).click();
    await expect(page).toHaveURL(/line=forecast-line-1/);
    await expect(page.getByRole("textbox", { name: "Search product lines" })).toHaveValue(
      "Connected audio",
    );
    await october.click();
    await expect(page.getByRole("spinbutton", { name: "Forecast (USD)" })).toHaveValue("43210.15");
  });

  test(`Merchant ${foundation} submits the current forecast and keeps its receipt across navigation`, async ({
    page,
  }) => {
    await page.goto(root + "#/template-preview/merchant/plan/forecast");
    const trigger = page.getByRole("button", { name: "Submit Forecast", exact: true });
    await trigger.click();
    const prompt = page.getByRole("alertdialog", { name: "Submit FY26 Forecast?" });
    await expect(prompt).toContainText(/outlook of \$[\d,.]+ across \d+ lines/);
    await prompt.getByRole("button", { name: "Cancel" }).click();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await prompt.getByRole("button", { name: "Submit Forecast" }).click();
    const receipt = page.getByRole("button", { name: "Forecast submitted" });
    await expect(receipt).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Planning" });
    await nav.getByRole("link", { name: "Home", exact: true }).click();
    await nav.getByRole("link", { name: "Forecast", exact: true }).click();
    await receipt.click();
    await expect(page.getByRole("alertdialog", { name: "Submitted FY26 forecast" })).toContainText(
      "recorded in the current workspace",
    );
  });

  test(`Merchant ${foundation} mobile navigation preserves the preset and opens the actual workspace`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: 390, height: 844 });
    const preset = JSON.stringify({ primitive: foundation, style: "sera", mode: "light" });
    await page.goto(root + "#/template-preview/merchant?" + new URLSearchParams({ preset }));
    await expect(page.getByRole("group", { name: "Stock health" })).toBeVisible();
    await page.getByRole("button", { name: "Toggle Sidebar" }).click();
    const sidebar = page.getByRole("dialog", { name: "Merchant navigation" });
    await sidebar.getByRole("button", { name: "Buying", exact: true }).click();
    await sidebar.getByRole("link", { name: "Orders", exact: true }).click();
    await expect(sidebar).toHaveCount(0);
    const hash = new URL(page.url()).hash;
    expect(hash.split("?")[0]).toBe("#/template-preview/merchant/buying/orders");
    expect(JSON.parse(new URLSearchParams(hash.split("?")[1]).get("preset")!)).toMatchObject({
      primitive: foundation,
      style: "sera",
    });
    await page.getByRole("button", { name: "New PO", exact: true }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    expect(errors).toEqual([]);
  });

  test(`Merchant ${foundation} source preview and ZIP begin with the actual standalone workspace`, async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(root + "#/templates/merchant");
    await page.getByRole("button", { name: "View template source" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator(".template-source-code")).toContainText(
      "export default function Merchant",
    );
    const downloading = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "Download project", exact: true }).click();
    const download = await downloading;
    const files = unzipSync(await readFile((await download.path())!));
    for (const name of [
      "merchant",
      "merchant-overview",
      "merchant-inventory",
      "merchant-buying",
      "merchant-assortment",
      "merchant-settings",
      "merchant-promo",
    ]) {
      expect(files[`src/templates/business/${name}.tsx`]).toBeDefined();
    }
    expect(strFromU8(files["src/Example.tsx"])).toContain("@/templates/business/merchant");
    expect(files["src/templates/business/index.tsx"]).toBeUndefined();
    const sourcePath = "src/templates/business/merchant-auth.tsx";
    await dialog.getByRole("combobox", { name: "Template source file" }).click();
    await page.getByRole("option", { name: sourcePath, exact: true }).click();
    const expected = await readFile(sourcePath, "utf8");
    await expect.poll(() => dialog.locator(".template-source-code").textContent()).toBe(expected);
    await dialog.getByRole("button", { name: "Copy", exact: true }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(expected);
    expect(strFromU8(files[sourcePath])).toBe(expected);
  });
}
