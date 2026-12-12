import { expect, test, type Page } from "@playwright/test";

async function openMaintenance(
  page: Page,
  baseURL: string | undefined,
  primitive: "radix" | "base",
  width: number,
  tab?: "parts",
) {
  const style = width === 390 ? "sera" : "nova";
  const root = new URL("./", baseURL);
  if (root.pathname.endsWith("/base/")) root.pathname = root.pathname.slice(0, -5);
  const url = new URL(primitive === "base" ? "base/" : "./", root);
  const query = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: "light" }),
  });
  if (tab) query.set("tab", tab);
  url.hash = `/template-preview/robot-fleet/maintenance?${query}`;
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  await page.goto(url.href);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test(`Robot Fleet ${primitive} ${width}px adds a stock part and uses it in a work order`, async ({
      page,
      baseURL,
    }) => {
      await openMaintenance(page, baseURL, primitive, width);

      const partsTab = page.getByRole("tab", { name: "Parts", exact: true });
      await partsTab.click();
      const stock = page.getByRole("region", { name: /^Parts · \d+$/ });
      await expect(stock.getByRole("heading", { name: "Parts · 9" })).toBeVisible();
      const addPart = stock.getByRole("button", { name: "Add part", exact: true });
      await expect(addPart).toBeVisible();
      await addPart.click();

      const form = page.getByRole("dialog", { name: "Add part", exact: true });
      const name = form.getByRole("textbox", { name: "Name", exact: true });
      const save = form.getByRole("button", { name: "Add part", exact: true });
      await expect(save).toBeDisabled();
      await name.fill("Discarded draft");
      await form.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(form).toBeHidden();
      await expect(addPart).toBeFocused();
      await addPart.press("Enter");
      await expect(name).toHaveValue("");
      const partName = "Dock pressure sensor";
      const sku = "BL-DOCK-41";
      await name.fill(partName);
      await form.getByRole("textbox", { name: "SKU", exact: true }).fill(sku);
      await form.getByRole("combobox", { name: "Hub", exact: true }).click();
      await page.getByRole("option", { name: "Garden Depot", exact: true }).click();
      for (const [label, value] of [
        ["Stock", "0"],
        ["Minimum", "2"],
        ["Lead time", "3"],
        ["Unit cost", "2.25"],
      ]) {
        await form.getByRole("textbox", { name: label, exact: true }).fill(value);
      }
      await save.click();
      await expect(form).toBeHidden();
      await expect(addPart).toBeFocused();
      await expect(stock.getByRole("heading", { name: "Parts · 10" })).toBeVisible();
      const row = stock.getByRole("row").filter({ hasText: partName });
      for (const value of [sku, "Garden Depot", "0 / 2 min", "3 days", "$0"]) {
        await expect(row).toContainText(value);
      }

      await page.getByRole("tab", { name: "Work orders", exact: true }).click();
      await page.getByRole("button", { name: "New work order", exact: true }).click();
      const workForm = page.getByRole("dialog", { name: "New work order", exact: true });
      const title = "Check dock pressure";
      await workForm.getByRole("textbox", { name: "Title", exact: true }).fill(title);
      await workForm.getByRole("combobox", { name: "Part needed", exact: true }).click();
      await page
        .getByRole("option", {
          name: `${partName} · ${sku} · Garden Depot · 0 in stock`,
          exact: true,
        })
        .click();
      await workForm.getByRole("button", { name: "Create work order", exact: true }).click();
      const waiting = page.getByRole("region", { name: "Waiting on parts", exact: true });
      await expect(waiting.getByRole("heading", { name: title, exact: true })).toBeVisible();
      await partsTab.click();
      await row.getByRole("button", { name: "Reorder", exact: true }).click();
      const reorder = page.getByRole("dialog", { name: `Reorder ${partName}`, exact: true });
      await expect(reorder.getByRole("spinbutton", { name: "Quantity", exact: true })).toHaveValue(
        "3",
      );
      await expect(reorder).toContainText("Order value: $6.75");
      await reorder.getByRole("button", { name: "Place order", exact: true }).click();
      await row.getByRole("button", { name: "Receive 3", exact: true }).click();
      await expect(row).toContainText("3 / 2 min");
      await expect(row.getByRole("cell", { name: "$6.75", exact: true })).toHaveCount(1);
      await page.getByRole("tab", { name: "Work orders", exact: true }).click();
      const queued = page.getByRole("region", { name: "Queued", exact: true });
      await expect(queued.getByRole("heading", { name: title, exact: true })).toBeVisible();
      await expect(waiting.getByRole("heading", { name: title, exact: true })).toHaveCount(0);
    });

    test(`Robot Fleet ${primitive} ${width}px shows stock thresholds on direct entry and after receiving parts`, async ({
      page,
      baseURL,
    }) => {
      await openMaintenance(page, baseURL, primitive, width, "parts");
      const grid = page.getByRole("region", { name: "Maintenance parts", exact: true });
      const partRow = (name: string) =>
        grid.getByRole("row").filter({ has: page.getByRole("cell", { name, exact: true }) });
      const stockCell = (name: string) =>
        partRow(name).getByRole("cell", { name: /\d+ \/ \d+ min/ });
      const wheel = partRow("Wheel bearing");
      const wheelStock = stockCell("Wheel bearing");
      async function expectInitialStock() {
        await expect(wheelStock).toContainText("0 / 6 min");
        await expect(wheelStock.getByText("Out of stock", { exact: true })).toBeVisible();
        const lens = stockCell("Sensor lens");
        await expect(lens).toContainText("3 / 4 min");
        await expect(lens.getByText("Reorder", { exact: true })).toBeVisible();
        await expect(stockCell("Battery module")).toHaveText("7 / 4 min");
      }
      await expectInitialStock();

      if (width === 390)
        await page.getByRole("button", { name: "Open sections", exact: true }).click();
      await page.getByRole("link", { name: "Robots", exact: true }).click();
      await expect(page.getByRole("tab", { name: "Fleet", exact: true })).toBeVisible();
      await page.goBack();
      await expectInitialStock();

      async function receive(quantity: number) {
        await wheel.getByRole("button", { name: "Reorder", exact: true }).click();
        const dialog = page.getByRole("dialog", { name: "Reorder Wheel bearing", exact: true });
        await dialog
          .getByRole("spinbutton", { name: "Quantity", exact: true })
          .fill(String(quantity));
        await dialog.getByRole("button", { name: "Place order", exact: true }).click();
        await wheel.getByRole("button", { name: `Receive ${quantity}`, exact: true }).click();
      }
      await receive(6);
      await expect(wheelStock).toContainText("6 / 6 min");
      await expect(wheelStock.getByText("Reorder", { exact: true })).toBeVisible();
      await expect(wheelStock.getByText("Out of stock", { exact: true })).toHaveCount(0);
      await receive(1);
      await expect(wheelStock).toHaveText("7 / 6 min");
    });
  }
}
