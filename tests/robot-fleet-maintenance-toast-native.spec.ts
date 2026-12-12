import { expect, test } from "@playwright/test";

test.use({ actionTimeout: 5000 });

const part = "Wheel bearing";
const sku = "BL-FL-001";
const garden = "Garden Depot";
const harbor = "Harbor Exchange";
const title = "Check dock pressure";

for (const [primitive, mount] of [
  ["base", "/base/"],
  ["radix", "/"],
] as const) {
  for (const width of [390, 1440]) {
    test(`Robot Fleet maintenance toast ${primitive} ${width} keeps Reorder part and Undo clickable`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      const query = new URLSearchParams({
        tab: "parts",
        preset: JSON.stringify({ primitive, style: "nova", mode: "light" }),
      });
      await page.goto(`${mount}#/template-preview/robot-fleet/maintenance?${query}`);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await expect(page.locator("html")).toHaveAttribute("data-ui-style", "nova");
      const grid = page.getByRole("region", { name: "Maintenance parts", exact: true });
      const row = (hub: string) =>
        grid
          .getByRole("row")
          .filter({ has: page.getByRole("cell", { name: sku, exact: true }) })
          .filter({ has: page.getByRole("cell", { name: hub, exact: true }) });
      const original = row(harbor);
      const purchase = page.getByRole("dialog", { name: `Reorder ${part}`, exact: true });
      const quantity = purchase.getByRole("spinbutton", { name: "Quantity", exact: true });
      const place = purchase.getByRole("button", { name: "Place order", exact: true });
      await expect(original).toContainText("Out of stock");
      for (const count of [6, 1]) {
        await original.getByRole("button", { name: "Reorder", exact: true }).click();
        await quantity.fill(String(count));
        await place.click();
        await original.getByRole("button", { name: `Receive ${count}`, exact: true }).click();
        await expect(original).toContainText(count === 6 ? "6 / 6 min" : "7 / 6 min");
      }

      await page.getByRole("button", { name: "Add part", exact: true }).click();
      const form = page.getByRole("dialog", { name: "Add part", exact: true });
      for (const [name, value] of [
        ["Name", part],
        ["SKU", sku],
        ["Stock", "0"],
        ["Minimum", "2"],
        ["Lead time", "3"],
        ["Unit cost", "2.25"],
      ]) {
        await form.getByRole("textbox", { name, exact: true }).fill(value);
      }
      await form.getByRole("combobox", { name: "Hub", exact: true }).click();
      await page.getByRole("option", { name: garden, exact: true }).click();
      await form.getByRole("button", { name: "Add part", exact: true }).click();
      await expect(row(garden)).toContainText("0 / 2 min");
      await page.getByRole("tab", { name: "Work orders", exact: true }).click();
      await page.getByRole("button", { name: "New work order", exact: true }).click();
      const order = page.getByRole("dialog", { name: "New work order", exact: true });
      await order.getByRole("textbox", { name: "Title", exact: true }).fill(title);
      await order.getByRole("combobox", { name: "Part needed", exact: true }).click();
      await page
        .getByRole("option", {
          name: `${part} · ${sku} · ${garden} · 0 in stock`,
          exact: true,
        })
        .click();
      await order.getByRole("button", { name: "Create work order", exact: true }).click();
      const work = page.getByRole("article").filter({
        has: page.getByRole("heading", { name: title, exact: true }),
      });
      await work.getByRole("button", { name: /^Show actions for / }).click();
      const location = `Stock location · ${garden} · ${sku}`;
      await expect(work.getByText(location, { exact: true })).toBeVisible();
      await expect(work.getByText(harbor, { exact: true })).toBeVisible();
      const success = (message: string) =>
        page
          .locator('[data-sonner-toast][data-type="success"]')
          .filter({ has: page.getByText(message, { exact: true }) });
      const created = success(`Create ${title}`);
      await expect(created).toHaveCSS("opacity", "1");
      const reorder = work.getByRole("button", { name: "Reorder part", exact: true });
      await reorder.click();
      await expect(purchase.getByText(location, { exact: true })).toBeVisible();
      await expect(created).toBeVisible();
      await expect(created).toHaveAttribute("data-y-position", width === 390 ? "top" : "bottom");
      await quantity.fill("3");
      await expect(purchase).toContainText("$6.75");
      await place.click();
      await expect(reorder).toBeFocused();

      const ordered = success(`Order 3 ${part}`);
      await page.getByRole("tab", { name: "Parts", exact: true }).click();
      await expect(
        row(garden).getByRole("button", { name: "Receive 3", exact: true }),
      ).toBeVisible();
      await ordered.getByRole("button", { name: "Undo", exact: true }).click();
      await expect(success(`Undid Order 3 ${part}`)).toBeVisible();
      await expect(row(garden)).toContainText("0 / 2 min");
      await expect(row(garden).getByRole("button", { name: /^Receive / })).toHaveCount(0);
      await expect(original).toContainText("7 / 6 min");
    });
  }
}
