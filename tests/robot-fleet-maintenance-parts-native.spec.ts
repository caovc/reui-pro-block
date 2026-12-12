import { expect, test } from "@playwright/test";

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test(`Robot Fleet ${primitive} ${width}px adds a stock part and uses it in a work order`, async ({
      page,
      baseURL,
    }) => {
      const style = width === 390 ? "sera" : "nova";
      const root = new URL("./", baseURL);
      if (root.pathname.endsWith("/base/")) root.pathname = root.pathname.slice(0, -5);
      const url = new URL(primitive === "base" ? "base/" : "./", root);
      const query = new URLSearchParams({
        preset: JSON.stringify({ primitive, style, mode: "light" }),
      });
      url.hash = `/template-preview/robot-fleet/maintenance?${query}`;
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.goto(url.href);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);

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
  }
}
