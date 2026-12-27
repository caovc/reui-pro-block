import { expect, test } from "@playwright/test";
import { openEditor } from "./application-editor-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Invoice creator " +
        primitive +
        " " +
        width +
        "px calculates taxes and saves a separate local snapshot",
      async ({ page }) => {
        await openEditor(page, primitive, width, 3);
        const button = (name: string) => page.getByRole("button", { name, exact: true });
        const field = (name: string) => page.getByRole("textbox", { name, exact: true });
        const choose = async (name: string, value: string) => {
          await page.getByRole("combobox", { name, exact: true }).click();
          await page.getByRole("option", { name: value, exact: true }).click();
        };
        const send = button("Send invoice");
        const total = page.getByRole("definition").last();
        await expect(total).toHaveText("$6,895.00");
        await button("Clear customer").click();
        await send.click();
        const customer = page.getByRole("combobox", { name: "Customer", exact: true });
        await expect(customer).toHaveAttribute("aria-invalid", "true");
        await customer.fill("Dock");
        await page.getByRole("option", { name: "Dockline Logistics" }).click();
        await expect(field("Tax ID")).toHaveValue("DEMO-DOCK");
        await expect(field("Billing Address")).toHaveValue("8 Harbor Road, Newport, RI");
        await choose("Payment Terms", "Net 30");
        await expect(button("Choose due date")).toContainText("May 24, 2026");
        await button("Add item").click();
        await expect(total).toHaveText("$7,303.00");
        await choose("Item for line-3", "Design review");
        await expect(field("Rate for Design review")).toHaveValue("175");
        await button("Remove Design review").click();
        const discount = field("Invoice discount percentage");
        await discount.fill("101");
        await send.click();
        await expect(discount).toHaveAttribute("aria-invalid", "true");
        await discount.fill("10");
        await expect(total).toHaveText("$6,426.00");
        if (width === 1440) await button("Save draft").click();
        else {
          await button("Invoice actions").click();
          await page.getByRole("menuitem", { name: "Save draft" }).click();
        }
        await field("Invoice Number").fill("CHANGED");
        await button("Close invoice editor").click();
        await button("Open saved draft").click();
        await expect(field("Invoice Number")).toHaveValue("INV-2048");
        await expect(discount).toHaveValue("10");
        await send.click();
        const review = page.getByRole("dialog", { name: "Review invoice" });
        await expect(review).toContainText("Dockline Logistics");
        await expect(review).toContainText("$6,426.00");
        await button("Cancel").click();
        await expect(send).toBeFocused();
        await send.click();
        await button("Simulate send").click();
        const file = page.waitForEvent("download");
        await button("Download preview").click();
        expect((await file).suggestedFilename()).toBe("invoice-preview.txt");
        await button("Back to editor").click();
        await expect(send).toBeInViewport();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
