import { expect, test } from "@playwright/test";

const part = "Wheel bearing";
const sku = "BL-FL-001";
const harbor = "Harbor Exchange";
const garden = "Garden Depot";

for (const [foundation, mount] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  for (const [width, style] of [
    [390, "sera"],
    [1440, "nova"],
  ] as const) {
    test(`Robot Fleet part location ${foundation} ${width} identifies and reorders the correct bin for a work order`, async ({
      page,
    }) => {
      const query = new URLSearchParams({
        tab: "parts",
        preset: JSON.stringify({ primitive: foundation, style, mode: "light" }),
      });
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.goto(mount + "#/template-preview/robot-fleet/maintenance?" + query);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
      const stock = page.getByRole("region", { name: "Maintenance parts", exact: true });
      const rowAt = (hub: string) =>
        stock
          .getByRole("row")
          .filter({ has: page.getByRole("cell", { name: sku, exact: true }) })
          .filter({ has: page.getByRole("cell", { name: hub, exact: true }) });
      await expect(rowAt(harbor)).toContainText(part);
      await page.getByRole("button", { name: "Add part", exact: true }).click();
      const form = page.getByRole("dialog", { name: "Add part", exact: true });
      for (const [label, value] of [
        ["Name", part],
        ["SKU", sku],
        ["Stock", "0"],
        ["Minimum", "6"],
        ["Lead time", "2"],
        ["Unit cost", "2.25"],
      ]) {
        await form.getByRole("textbox", { name: label, exact: true }).fill(value);
      }
      await form.getByRole("combobox", { name: "Hub", exact: true }).click();
      await page.getByRole("option", { name: garden, exact: true }).click();
      await form.getByRole("button", { name: "Add part", exact: true }).click();
      await expect(form).toBeHidden();
      await expect(rowAt(garden)).toContainText(part);

      const workTab = page.getByRole("tab", { name: "Work orders", exact: true });
      await workTab.click();
      await page.getByRole("button", { name: "New work order", exact: true }).click();
      const work = page.getByRole("dialog", { name: "New work order", exact: true });
      const title = "Repair with Garden stock";
      await expect(work.getByRole("combobox", { name: "Robot", exact: true })).toContainText(
        "Cairn 01",
      );
      await work.getByRole("textbox", { name: "Title", exact: true }).fill(title);
      await work.getByRole("combobox", { name: "Part needed", exact: true }).click();
      await expect(
        page.getByRole("option", {
          name: `${part} · ${sku} · ${harbor} · 0 in stock`,
          exact: true,
        }),
      ).toBeVisible();
      await page
        .getByRole("option", { name: `${part} · ${sku} · ${garden} · 0 in stock`, exact: true })
        .click();
      await work.getByRole("button", { name: "Create work order", exact: true }).click();
      const order = page
        .getByRole("article")
        .filter({ has: page.getByRole("heading", { name: title, exact: true }) });
      await order.getByRole("button", { name: /^Show actions for / }).click();
      const location = (hub: string) => `Stock location · ${hub} · ${sku}`;
      await expect(order.getByText(location(garden), { exact: true })).toBeVisible();
      await expect(order.getByText(harbor, { exact: true })).toBeVisible();
      await expect(order.getByText(`${part} · 0 in stock`, { exact: true })).toBeVisible();
      const reorder = order.getByRole("button", { name: "Reorder part", exact: true });
      await reorder.click();
      const purchase = page.getByRole("dialog", { name: `Reorder ${part}`, exact: true });
      await expect(purchase.getByText(location(garden), { exact: true })).toBeVisible();
      await purchase.getByRole("spinbutton", { name: "Quantity", exact: true }).fill("3");
      await expect(purchase).toContainText("$6.75");
      await purchase.getByRole("button", { name: "Place order", exact: true }).click();
      await expect(reorder).toBeFocused();

      await page.getByRole("tab", { name: "Parts", exact: true }).click();
      await expect(rowAt(harbor).getByRole("button", { name: /^Receive / })).toHaveCount(0);
      await rowAt(harbor).getByRole("button", { name: "Reorder", exact: true }).click();
      await expect(purchase.getByText(location(harbor), { exact: true })).toBeVisible();
      await purchase.getByRole("button", { name: "Cancel", exact: true }).click();
      await rowAt(garden).getByRole("button", { name: "Receive 3", exact: true }).click();
      await expect(rowAt(garden)).toContainText("3 / 6 min");
      await expect(rowAt(harbor)).toContainText("0 / 6 min");
      await workTab.click();
      const queued = page.getByRole("region", { name: "Queued", exact: true });
      await expect(queued.getByRole("heading", { name: title, exact: true })).toBeVisible();
      await expect(order.getByText(`${part} · 3 in stock`, { exact: true })).toBeVisible();
    });
  }
}
