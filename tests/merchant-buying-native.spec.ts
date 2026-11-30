import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5000);
});

async function navigate(page: Page, width: number, label: string) {
  if (width === 390)
    await page.getByRole("button", { name: "Toggle Sidebar", exact: true }).click();
  const planning = page.getByRole("navigation", { name: "Planning", exact: true });
  if (label !== "Home") {
    const buying = planning.getByRole("button", { name: "Buying", exact: true });
    if ((await buying.getAttribute("aria-expanded")) === "false") await buying.click();
  }
  await planning.getByRole("link", { name: label, exact: true }).click();
}

for (const [foundation, root] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  for (const width of [1440, 390]) {
    test(`Merchant Buying ${foundation} ${width} saves, sends, exports and cancels a real local PO`, async ({
      page,
    }, testInfo) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.goto(root + "#/template-preview/merchant/buying/orders");
      const buying = page.getByRole("region", { name: "Purchase orders", exact: true });
      await expect(buying.getByRole("table")).toBeVisible();
      const paging = buying.locator('[data-slot="data-grid-pagination"]');
      await expect(paging).not.toContainText(/NaN|Infinity/);
      await expect(paging.getByRole("combobox", { name: "Rows per page", exact: true })).toHaveText(
        "20",
      );
      const schedule = buying.locator(".finance-schedule").first();
      await expect(schedule).toBeVisible();
      expect((await schedule.boundingBox())!.height).toBeGreaterThan(8);
      if (width === 390) {
        const cards = await page
          .locator(".merchant-order-summary")
          .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()));
        expect(cards).toHaveLength(3);
        expect(cards[1].top).toBeGreaterThanOrEqual(cards[0].bottom);
        expect(cards[2].top).toBeGreaterThanOrEqual(cards[1].bottom);
      }
      await testInfo.attach("orders-before", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      const trigger = buying.getByRole("button", { name: "New PO", exact: true });
      if (width === 1440) {
        const frameHeader = buying.locator(
          ':scope > [data-slot="frame"] > [data-slot="frame-panel-header"]',
        );
        const headerBox = (await frameHeader.boundingBox())!;
        const buttonBox = (await trigger.boundingBox())!;
        expect(buttonBox.x).toBeGreaterThan(headerBox.x + headerBox.width / 2);
      }
      await trigger.click();
      const sheet = page.getByRole("dialog", { name: "New PO", exact: true });
      await expect(sheet).toBeVisible();
      await sheet.getByRole("combobox", { name: "Supplier", exact: true }).click();
      await page.getByRole("option", { name: "Harborline Wholesale", exact: true }).click();
      const description = `Native buying ${foundation} ${width}`;
      await sheet.getByRole("textbox", { name: "Description", exact: true }).fill(description);
      await sheet.getByRole("textbox", { name: "Amount", exact: true }).fill("1450.25");
      await testInfo.attach("cash-order", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      await sheet.getByRole("button", { name: "Save Draft", exact: true }).click();
      await expect(sheet).toHaveCount(0);
      await expect(trigger).toBeFocused();
      if (width === 390)
        await buying.getByRole("button", { name: "Search orders", exact: true }).click();
      await page.getByRole("searchbox", { name: "Search orders", exact: true }).fill(description);
      if (width === 390) await page.keyboard.press("Escape");
      const row = buying.getByRole("row").filter({ hasText: description });
      await expect(row).toHaveCount(1);
      await expect(row).toContainText("Draft");
      const downloading = page.waitForEvent("download");
      await buying.getByRole("button", { name: "Export orders", exact: true }).click();
      const download = await downloading;
      const csv = await readFile((await download.path())!, "utf8");
      expect(csv).toContain(description);
      expect(csv).toContain('"145025"');
      expect(csv).toContain('"Draft"');
      await row.getByRole("button", { name: "Send order", exact: true }).click();
      await expect(row).toContainText("Sent");
      await row.getByRole("button", { name: /^Actions for PO-/ }).click();
      await page.getByRole("menuitem", { name: "Cancel remaining order", exact: true }).click();
      await page
        .getByRole("alertdialog")
        .getByRole("button", { name: "Cancel remaining order", exact: true })
        .click();
      await expect(row).toContainText("Cancelled");
      await navigate(page, width, "Home");
      await expect(page.getByRole("group", { name: "Stock health", exact: true })).toBeVisible();
      await navigate(page, width, "Orders");
      await expect(page.getByRole("row").filter({ hasText: description })).toContainText(
        "Cancelled",
      );
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect(errors).toEqual([]);
    });

    test(`Merchant Buying ${foundation} ${width} preserves dialog focus and supports the OTB controls`, async ({
      page,
    }, testInfo) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.goto(root + "#/template-preview/merchant");
      const newOrder = page.getByRole("button", { name: "New PO", exact: true });
      await newOrder.click();
      const dialog = page.getByRole("dialog", { name: "New PO", exact: true });
      await expect(dialog.getByRole("button", { name: "Create PO", exact: true })).toBeVisible();
      await dialog.getByRole("button", { name: "East DC", exact: true }).click();
      await dialog.getByRole("button", { name: "14 days", exact: true }).click();
      await expect(dialog).toContainText("Dec 8");
      await dialog
        .getByRole("textbox", { name: "Notes to supplier", exact: true })
        .fill("Use East DC receiving dock.");
      const box = await dialog.boundingBox();
      expect(box!.height).toBeGreaterThan(500);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
      expect(box!.y).toBeGreaterThanOrEqual(0);
      expect(box!.y + box!.height).toBeLessThanOrEqual(width === 390 ? 844 : 1000);
      await expect(dialog.getByRole("heading", { name: "New PO", exact: true })).toBeInViewport({
        ratio: 1,
      });
      await expect(dialog.getByRole("button", { name: "Create PO", exact: true })).toBeInViewport({
        ratio: 1,
      });
      expect(await dialog.evaluate((node) => node.scrollTop)).toBe(0);
      await testInfo.attach("sku-order", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(newOrder).toBeFocused();
      await navigate(page, width, "Open-to-Buy");
      const plan = page.getByRole("region", { name: "Open-to-Buy", exact: true });
      await expect(plan.getByRole("table")).toBeVisible();
      await expect(plan.getByRole("heading", { name: "Total Budget", exact: true })).toBeVisible();
      await testInfo.attach("otb-before", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      const addLine = plan.getByRole("button", { name: "Add Line", exact: true });
      await addLine.click();
      await expect(page.getByRole("dialog", { name: "New PO", exact: true })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(addLine).toBeFocused();
      await addLine.click();
      let editor = page.getByRole("dialog", { name: "New PO", exact: true });
      await editor.getByRole("combobox", { name: "Supplier", exact: true }).click();
      await page.getByRole("option", { name: "Harborline Wholesale", exact: true }).click();
      const revisedLine = `Budget revision ${foundation} ${width}`;
      await editor.getByRole("textbox", { name: "Description", exact: true }).fill(revisedLine);
      await editor.getByRole("textbox", { name: "Amount", exact: true }).fill("100");
      await editor.getByRole("button", { name: "Save Draft", exact: true }).click();
      const revisedRow = plan.getByRole("row").filter({ hasText: revisedLine });
      await revisedRow.getByRole("button", { name: /^Edit forecast for PO-/ }).click();
      editor = page.getByRole("dialog", { name: /^Edit PO-/ });
      await editor.getByRole("textbox", { name: "Amount", exact: true }).fill("150");
      await editor.getByRole("button", { name: "Save changes", exact: true }).click();
      const risk = plan
        .locator(".merchant-buying-tile")
        .filter({ has: page.getByRole("heading", { name: "At Risk", exact: true }) });
      await expect(risk.locator("strong")).toHaveText("$50");
      await revisedRow.getByRole("button", { name: /^Actions for PO-/ }).click();
      await page.getByRole("menuitem", { name: "Cover Overrun", exact: true }).click();
      const cover = page.getByRole("alertdialog", { name: "Cover overrun", exact: true });
      await expect(cover).toContainText("$100 → $150");
      await cover.getByRole("button", { name: "Cover Overrun", exact: true }).click();
      await expect(cover).toHaveCount(0);
      await expect(risk.locator("strong")).toHaveText("$0");
      await revisedRow.getByRole("button", { name: /^Edit forecast for PO-/ }).click();
      editor = page.getByRole("dialog", { name: /^Edit PO-/ });
      await editor.getByRole("textbox", { name: "Amount", exact: true }).fill("9999999");
      await editor.getByRole("button", { name: "Save changes", exact: true }).click();
      await expect(plan.locator(".merchant-buying-total strong")).toContainText(
        "Remaining capacity -$",
      );
      await revisedRow.getByRole("button", { name: /^Actions for PO-/ }).click();
      await page.getByRole("menuitem", { name: "Cover Overrun", exact: true }).click();
      await expect(cover).toContainText("Not enough season reserve");
      await expect(
        cover.getByRole("button", { name: "Cover Overrun", exact: true }),
      ).toBeDisabled();
      await cover.getByRole("button", { name: "Cancel", exact: true }).click();
      await plan.getByRole("button", { name: "Columns", exact: true }).click();
      await page.getByRole("menuitemcheckbox", { name: "Basis", exact: true }).click();
      await page.keyboard.press("Escape");
      await expect(plan.getByRole("columnheader", { name: "Basis", exact: true })).toHaveCount(0);
      await plan.getByRole("button", { name: "Columns", exact: true }).click();
      await page.getByRole("menuitemcheckbox", { name: "Basis", exact: true }).click();
      await page.keyboard.press("Escape");
      await expect(plan.getByRole("columnheader", { name: "Basis", exact: true })).toBeVisible();
      if (width === 390) {
        const viewport = plan.locator(
          '[data-slot="data-grid-scroll-area"] [data-slot="scroll-area-viewport"]',
        );
        await viewport.hover();
        await page.mouse.wheel(-2000, 0);
        await expect.poll(() => viewport.evaluate((node) => node.scrollLeft)).toBe(0);
        await page.mouse.wheel(650, 0);
        await expect.poll(() => viewport.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect(errors).toEqual([]);
    });
  }
}
