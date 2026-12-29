import { expect, test, type Page } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";

function builder(page: Page) {
  const form = page.getByRole("form", { name: "Invoice builder wizard" });
  const panel = form.getByRole("group", { name: "Invoice builder wizard", exact: true });
  const progress = form.getByRole("navigation", { name: "Invoice progress" });
  const button = (name: string) => form.getByRole("button", { name, exact: true });
  const field = (name: string) => form.getByRole("textbox", { name, exact: true });
  const number = (name: string) => form.getByRole("spinbutton", { name, exact: true });
  const combo = (name: string) => form.getByRole("combobox", { name, exact: true });
  const table = form.getByRole("table", { name: "Invoice line items" });
  const choose = async (name: string, value: string) => {
    await combo(name).click();
    await page.getByRole("option", { name: value, exact: true }).click();
    await expect(combo(name)).toContainText(value);
  };
  const fits = async (step: string) => {
    await expect(progress.getByRole("button", { name: step, exact: true })).toHaveAttribute(
      "aria-current",
      "step",
    );
    for (const area of [form, panel, progress]) {
      await expect(area).toBeVisible();
      expect(await area.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  };
  return { form, button, field, combo, number, choose, fits, table, progress, panel };
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    const screen = primitive + " " + width + "px";
    test(
      "Invoice builder navigation, line controls and default totals " + screen,
      async ({ page }) => {
        await openSolution(page, primitive, width, "billing", 5);
        const { form, button, combo, number, choose, fits, table, progress, panel } = builder(page);
        await fits("Customer");
        await expect(progress.getByRole("button")).toHaveCount(4);
        await expect(combo("Customer")).toHaveValue("Birchway Fitness");
        await expect(button("Choose issue date")).toContainText("Jun 16, 2026");
        await expect(button("Choose due date")).toContainText("Jun 30, 2026");
        await expect(button("Save draft")).toHaveCount(width === 1440 ? 1 : 0);
        const customer = progress.getByRole("button", { name: "Customer", exact: true });
        await customer.press("ArrowRight");
        await expect(button("Line Items")).toBeFocused();
        await button("Line Items").press("Enter");
        await fits("Line Items");
        await expect(table.getByRole("row")).toHaveCount(5);
        await expect(number("Quantity for Scale plan seats")).toHaveValue("28");
        await expect(number("Rate for Scale plan seats")).toHaveValue("49");
        await expect(table).toContainText("$1,372.00");
        await button("Add item").click();
        await expect(combo("Item for line-5")).toBeFocused();
        await expect(combo("Item for line-5")).toContainText("Scale plan seats");
        await expect(table.getByRole("row").last()).toContainText("$49.00");
        await expect(panel).toContainText("Subtotal $2,417.00");
        await choose("Item for line-5", "Priority support");
        const extra = table
          .getByRole("row")
          .filter({ has: page.getByRole("combobox", { name: "Item for line-5" }) });
        await expect(
          extra.getByRole("spinbutton", { name: "Rate for Priority support" }),
        ).toHaveValue("320");
        await expect(
          extra.getByRole("combobox", { name: "Tax rate for Priority support" }),
        ).toContainText("No tax");
        await extra.getByRole("button", { name: "Remove Priority support" }).click();
        await expect(combo("Item for line-4")).toBeFocused();
        await expect(panel).toContainText("Subtotal $2,368.00");
        await button("Next step").click();
        await fits("Tax And Discount");
        await expect(form.getByRole("definition")).toHaveText([
          "$2,368.00",
          "-$118.40",
          "$168.96",
          "$2,418.56",
        ]);
        await button("Next step").click();
        await fits("Review And Send");
        await expect(form.getByRole("article")).toHaveCount(4);
        await expect(form.getByRole("article").first()).toContainText("28 × $49.00 · 8.25% tax");
        await expect(form.getByRole("definition").last()).toHaveText("$2,418.56");
        await button("Previous").click();
        await fits("Tax And Discount");
      },
    );

    test(
      "Invoice builder customer, validation, discount and local receipt " + screen,
      async ({ page }) => {
        await openSolution(page, primitive, width, "billing", 5);
        const { form, button, field, combo, number, choose, fits } = builder(page);
        const next = button("Next step");
        await button("Clear customer").click();
        await expect(field("Tax ID")).toHaveValue("");
        await expect(field("Billing Address")).toHaveValue("");
        await combo("Customer").fill("Dock");
        await page.getByRole("option", { name: "Dockline Logistics ACC-3088 · Growth" }).click();
        await expect(field("Tax ID")).toHaveValue("DEMO-DOCK");
        await expect(field("Billing Address")).toHaveValue("8 Harbor Road, Newport, RI");
        const reference = field("Invoice Number");
        await reference.fill(" ");
        await button("Review And Send").click();
        await expect(reference).toBeFocused();
        await expect(reference).toHaveAttribute("aria-invalid", "true");
        await reference.fill("INV-4012");
        await choose("Payment Terms", "Net 30");
        await expect(button("Choose due date")).toContainText("Jul 16, 2026");
        await button("Choose issue date").click();
        await expect(page.getByRole("grid")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(button("Choose issue date")).toBeFocused();
        await choose("Currency", "EUR");
        await choose("Collection", "Wire transfer");
        if (width === 1440) {
          await button("Save draft").click();
          await expect(form.getByRole("status")).toHaveText("Draft saved in this preview.");
          await reference.fill("CHANGED");
          await button("Restore saved draft").click();
          await expect(reference).toHaveValue("INV-4012");
        }
        await next.click();
        const quantity = number("Quantity for Scale plan seats");
        await quantity.fill("0");
        await next.click();
        await expect(quantity).toBeFocused();
        await expect(quantity).toHaveAttribute("aria-invalid", "true");
        await quantity.fill("3");
        await quantity.press("Tab");
        await number("Rate for Scale plan seats").fill("24.99");
        await choose("Tax rate for Scale plan seats", "5%");
        await next.click();
        const discount = number("Invoice discount percentage");
        await discount.fill("101");
        await next.click();
        await expect(discount).toBeFocused();
        await expect(discount).toHaveAttribute("aria-invalid", "true");
        await discount.fill("12.50");
        await expect(form.getByRole("definition")).toHaveText([
          "€1,070.97",
          "-€133.87",
          "€59.52",
          "€996.62",
        ]);
        await next.click();
        await fits("Review And Send");
        await expect(form.getByRole("heading", { name: "Invoice INV-4012" })).toBeVisible();
        await expect(form).toContainText("billing@dock.example");
        await expect(form).toContainText("Wire transfer");
        await expect(form).toContainText("Due Jul 16, 2026");
        await expect(form.getByRole("article").first()).toContainText("3 × €24.99 · 5% tax");
        await expect(form.getByRole("definition").last()).toHaveText("€996.62");
        await button("Send invoice").click();
        await expect(form.getByRole("status")).toContainText(
          "No email was sent or payment requested.",
        );
        const download = page.waitForEvent("download");
        await button("Download preview").click();
        expect((await download).suggestedFilename()).toBe("invoice-preview.txt");
        await button("New invoice").click();
        await expect(reference).toHaveValue("INV-20438");
        await fits("Customer");
      },
    );
  }
}
