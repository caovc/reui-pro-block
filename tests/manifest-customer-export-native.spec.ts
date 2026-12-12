import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

for (const [foundation, mount] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  for (const width of [390, 1440]) {
    test(`Manifest customer directory export ${foundation} ${width} downloads the current sorted customer records`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.goto(mount + "#/template-preview/manifest/customers");
      await page.locator(".bt-auth").getByRole("button", { name: "Log in", exact: true }).click();
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
      await page.getByRole("button", { name: "Add customer", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: "Add customer", exact: true });
      await dialog.getByRole("textbox", { name: "Customer name" }).fill('Riley "RJ", Chen');
      await dialog.getByRole("textbox", { name: "Email address" }).fill("riley@example.com");
      await dialog.getByRole("button", { name: "Save", exact: true }).click();
      const grid = page.getByRole("table");
      const rows = grid.locator("tbody tr");
      await expect(rows).toHaveCount(5);
      await grid.getByRole("button", { name: "Customer", exact: true }).click();
      await expect(rows.first().getByRole("cell").first()).toHaveText("Alexander Reed");
      await expect(rows.last().getByRole("cell").first()).toHaveText("Sofia Bennett");

      const pending = page.waitForEvent("download");
      await page.getByRole("button", { name: "Export", exact: true }).click();
      const file = await pending;
      const csv = await readFile((await file.path())!, "utf8");
      expect(csv.split(/\r?\n/)).toEqual([
        '"Customer","Email","Orders","Total spent"',
        '"Alexander Reed","alex@example.com","5","$889"',
        '"Lucas Chen","lucas@example.com","12","$2,140"',
        '"Maya Thompson","maya@example.com","8","$1,240"',
        '"Riley ""RJ"", Chen","riley@example.com","0","$0"',
        '"Sofia Bennett","sofia@example.com","3","$428"',
      ]);
      expect(file.suggestedFilename()).toBe("customers.csv");
    });
  }
}
