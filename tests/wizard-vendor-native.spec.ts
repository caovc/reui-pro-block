import { expect, test, type Locator, type Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });

async function fits(form: Locator) {
  expect(await form.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
  expect(
    await form.getByRole("tabpanel").evaluate((node) => node.scrollWidth - node.clientWidth),
  ).toBe(0);
  expect(await form.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
}

async function open(page: Page, primitive: "base" | "radix", width: number) {
  const style = width < 640 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: width === 320 ? "dark" : "light" }),
  });
  await page.setViewportSize({ width, height: width === 320 ? 680 : width === 390 ? 844 : 1000 });
  const root = primitive === "base" ? "./base/" : "./";
  await page.goto(root + "#/preview/application/wizard/wizard-2?" + preset);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const form = page.getByRole("form", { name: "Vendor Onboarding" });
  const tab = (name: string) => form.getByRole("tab", { name, exact: true });
  const button = (name: string) => form.getByRole("button", { name, exact: true });
  const input = (name: string) => form.getByRole("textbox", { name, exact: true });
  await expect(tab("Compliance")).toHaveAttribute("aria-selected", "true");
  await fits(form);
  return { form, tab, button, input };
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(
      "Vendor Onboarding " +
        primitive +
        " " +
        width +
        "px reviews owners and files before local submission",
      async ({ page }) => {
        const { form, tab, button, input } = await open(page, primitive, width);
        const next = button("Next Step");
        const checkbox = (name: string) => form.getByRole("checkbox", { name, exact: true });
        await expect(checkbox("Ownership reviewed")).toBeChecked();
        await button("Previous").click();
        await input("Company name").fill("Harbor Type");
        await form.getByRole("combobox", { name: "Country" }).click();
        await page.getByRole("option", { name: "Canada" }).click();
        await next.click();
        await button("Add owner").click();
        await expect(input("Owner 3 name")).toBeFocused();
        await input("Owner 3 name").fill("Tara Birch");
        await input("Owner 3 address").fill("9 Terrace Lane, Fairhaven");
        await input("Owner 3 share").fill("21%");
        await next.click();
        await expect(form.getByRole("alert")).toContainText("cannot exceed 100%");
        await expect(input("Owner 3 share")).toBeFocused();
        await input("Owner 3 share").fill("20%");
        await expect(checkbox("Ownership reviewed")).not.toBeChecked();
        await checkbox("Ownership reviewed").click();
        await input("Date Incorporated").fill("01/14/2024");
        await next.click();
        await expect(tab("Submit")).toHaveAttribute("aria-selected", "true");
        await expect(form.getByText("Harbor Type")).toBeVisible();
        await expect(form.getByText("Canada")).toBeVisible();
        await checkbox("Bank verification letter").click();
        await button("Submit").click();
        await expect(form.getByRole("alert")).toContainText("at least two");
        await checkbox("Ownership chart").click();
        await input("Reviewer Notes").fill("Internal review");
        await button("Previous").click();
        await expect(input("Owner 3 share")).toHaveValue("20%");
        await next.click();
        await expect(input("Reviewer Notes")).toHaveValue("Internal review");
        await fits(form);
        await button("Submit").click();
        await expect(button("Submit")).toBeDisabled();
        await expect(form.getByRole("status")).toContainText("Vendor submitted");
        await button("Reset demo").click();
        await expect(tab("Compliance")).toHaveAttribute("aria-selected", "true");
        await expect(input("Owner 3 name")).toHaveCount(0);
        await expect(input("Tax/VAT ID")).toHaveValue("DEMO-4182");
      },
    );
  }

  test(
    "Vendor Onboarding " + primitive + " 320px rechecks skipped fields after keyboard navigation",
    async ({ page }) => {
      const { form, tab, button, input } = await open(page, primitive, 320);
      await button("Remove owner 2").click();
      await button("Remove owner 1").click();
      await expect(button("Add owner")).toBeFocused();
      await tab("Compliance").press("End");
      await expect(tab("Submit")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(tab("Submit")).toHaveAttribute("aria-selected", "true");
      await fits(form);
      await button("Submit").click();
      await expect(button("Add owner")).toBeFocused();
      await button("Add owner").click();
      await expect(input("Owner 1 name")).toBeFocused();
      await tab("Company Details").click();
      await input("Company name").fill("");
      await button("Next Step").click();
      await expect(input("Company name")).toBeFocused();
      await fits(form);
    },
  );
}
