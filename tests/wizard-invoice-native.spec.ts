import { expect, test, type Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });
function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}
function field(page: Page, name: string) {
  return page.getByRole("textbox", { name, exact: true });
}
async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  const panel = page.getByRole("tabpanel");
  expect(await panel.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
  await expect(button(page, "Close invoice editor")).toBeInViewport();
  await expect(button(page, "Save draft")).toBeInViewport();
}

async function open(page: Page, primitive: "base" | "radix", width: number) {
  const style = width <= 390 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: width === 320 ? "dark" : "light" }),
  });
  await page.setViewportSize({ width, height: width === 320 ? 650 : width === 390 ? 844 : 1000 });
  await page.goto(
    (primitive === "base" ? "./base/" : "./") + "#/preview/application/wizard/wizard-3?" + preset,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  await expect(page.getByRole("heading", { name: "Send invoice", exact: true })).toBeVisible();
  await expect(
    page.getByRole("tablist", { name: "Send Invoice steps" }).getByRole("tab"),
  ).toHaveCount(4);
  await fits(page);
}

async function choose(page: Page, name: string, option: string) {
  await page.getByRole("combobox", { name, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(
      "Send Invoice " +
        primitive +
        " " +
        width +
        "px updates the customer, calculates lines, restores a saved draft and sends locally",
      async ({ page }) => {
        await open(page, primitive, width);
        const next = button(page, "Next step");
        const customer = page.getByRole("combobox", { name: "Customer", exact: true });
        const tax = field(page, "Tax ID");
        const address = field(page, "Billing Address");
        const reference = field(page, "Invoice Number");
        await expect(customer).toHaveValue("Birchway Fitness");
        await button(page, "Clear customer").click();
        await expect(customer).toHaveValue("");
        await expect(tax).toHaveValue("");
        await expect(address).toHaveValue("");
        await customer.fill("Dock");
        await page.getByRole("option", { name: "Dockline Logistics" }).click();
        await expect(tax).toHaveValue("DEMO-DOCK");
        await expect(address).toHaveValue("8 Harbor Road, Newport, RI");
        await reference.fill(" ");
        await next.click();
        await expect(reference).toBeFocused();
        await expect(reference).toHaveAttribute("aria-invalid", "true");
        await reference.fill("INV-3011");
        await choose(page, "Payment Terms", "Net 30");
        await expect(button(page, "Choose due date")).toContainText("May 24, 2026");
        await button(page, "Choose issue date").click();
        await expect(page.getByRole("grid")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(button(page, "Choose issue date")).toBeFocused();
        await next.click();
        const table = page.getByRole("table", { name: "Invoice line items" });
        await expect(table.getByRole("row", { name: "Line 1", exact: true })).toContainText(
          "$4,800.00",
        );
        await fits(page);
        await button(page, "Add item").click();
        const extra = page.getByRole("combobox", { name: "Item for line-3", exact: true });
        await expect(extra).toBeFocused();
        await choose(page, "Item for line-3", "Design review");
        await button(page, "Remove Design review").click();
        const qty = page.getByLabel("Quantity for Priority support block");
        await qty.fill("3");
        await qty.press("Tab");
        const rate = field(page, "Rate for Priority support block");
        await rate.fill("3.004");
        await expect(next).toBeDisabled();
        await rate.fill("100");
        await choose(page, "Tax rate for Priority support block", "10%");
        await expect(table.getByRole("row", { name: "Line 2", exact: true })).toContainText(
          "$300.00",
        );
        await next.click();
        await field(page, "Memo").fill("Onboarding and support");
        await field(page, "Footer Note").fill("Thank you");
        await button(page, "Save draft").click();
        await expect(page.getByRole("status")).toContainText("Draft saved");
        await field(page, "Memo").fill("Unsaved replacement");
        await button(page, "Close invoice editor").click();
        await expect(button(page, "Reopen invoice editor")).toBeFocused();
        await button(page, "Restore saved draft").click();
        await expect(field(page, "Memo")).toHaveValue("Onboarding and support");
        await next.click();
        const send = button(page, "Send invoice");
        const discount = field(page, "Invoice discount percentage");
        await expect(page.getByText("INV-3011 · Dockline Logistics")).toBeVisible();
        await expect(page.getByText("$426.00", { exact: true })).toBeVisible();
        await discount.fill("100.01");
        await expect(send).toBeDisabled();
        await discount.fill("10");
        await expect(page.getByRole("definition").filter({ hasText: "$5,016.00" })).toBeVisible();
        await fits(page);
        await send.click();
        await expect(page.getByRole("heading", { name: "Demo invoice complete" })).toBeVisible();
        await expect(page.getByText("Thank you", { exact: true })).toBeVisible();
        await button(page, "New invoice").click();
        await expect(reference).toHaveValue("INV-2048");
      },
    );
  }

  test(
    "Send Invoice " +
      primitive +
      " 320px fits each step and preserves the sample line and discount math",
    async ({ page }) => {
      await open(page, primitive, 320);
      const next = button(page, "Next step");
      await next.click();
      await fits(page);
      const table = page.getByRole("table", { name: "Invoice line items" });
      expect(await table.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
      await next.click();
      await fits(page);
      await next.click();
      await fits(page);
      await expect(button(page, "Send invoice")).toBeInViewport();
      for (const total of ["$6,700.00", "-$201.00", "$396.00", "$6,895.00"]) {
        await expect(page.getByRole("definition").filter({ hasText: total })).toBeVisible();
      }
      await page.getByRole("tab", { name: "Items", exact: true }).click();
      await button(page, "Remove Implementation retainer").click();
      await button(page, "Remove Priority support block").click();
      await expect(next).toBeDisabled();
      await expect(page.getByRole("tab", { name: "Review" })).toBeDisabled();
      await button(page, "Add item").click();
      await expect(next).toBeEnabled();
    },
  );
}
