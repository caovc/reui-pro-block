import { expect, test, type Locator, type Page } from "@playwright/test";

async function fits(scope: Locator) {
  expect(await scope.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  expect(await scope.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  const panel = scope.getByRole("tabpanel");
  expect(await panel.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
}

async function open(page: Page, primitive: "base" | "radix", width: number) {
  const style = width <= 390 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: width === 320 ? "dark" : "light" }),
  });
  await page.setViewportSize({ width, height: width === 320 ? 680 : 844 });
  await page.goto(
    `${primitive === "base" ? "./base/" : "./"}#/preview/application/wizard/wizard-1?${preset}`,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const form = page.getByRole("form", { name: "Billing Setup" });
  await expect(form.getByRole("tab", { name: "Information" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await fits(form);
  return form;
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(`Billing Setup ${primitive} ${width}px keeps edits in review and applies them locally`, async ({
      page,
    }) => {
      const form = await open(page, primitive, width);
      const next = form.getByRole("button", { name: "Next Step" });
      const review = form.getByRole("tab", { name: "Completed" });
      await expect(review).toBeDisabled();
      await expect(form.getByRole("tab", { name: "Payment" })).toBeDisabled();
      await form.getByLabel("First Name", { exact: true }).fill("Mara");
      await form.getByLabel("Last Name", { exact: true }).fill("Miller");
      await form.getByLabel("Public Handle", { exact: true }).fill("mara");
      await next.click();
      await expect(review).toBeDisabled();
      await form.getByRole("combobox", { name: "Billing Cycle" }).click();
      await page.getByRole("option", { name: "Annually", exact: true }).click();
      await form.getByLabel("Billing Email", { exact: true }).fill("studio@example.net");
      await form.getByRole("switch", { name: "Billing alerts" }).click();
      await form.getByLabel("Spend Limit", { exact: true }).fill("712.05");
      await fits(form);
      await next.click();
      const panel = form.getByRole("tabpanel");
      for (const value of [
        "Mara Miller",
        "@mara",
        "Annually",
        "studio@example.net",
        "$712.05",
        "Disabled",
      ])
        await expect(panel.getByText(value, { exact: true })).toBeVisible();
      await fits(form);
      await form.getByRole("button", { name: "Previous Step" }).click();
      await expect(form.getByLabel("Spend Limit", { exact: true })).toHaveValue("712.05");
      await form.getByLabel("Spend Limit", { exact: true }).fill("730");
      await review.click();
      await expect(panel.getByText("$730", { exact: true })).toBeVisible();
      await form.getByRole("button", { name: "Complete Setup" }).click();
      await expect(form.getByRole("status")).toContainText("completed in this preview");
      await expect(form.getByRole("button", { name: "Completed" })).toBeDisabled();
    });
  }
  test(`Billing Setup ${primitive} 320px revalidates earlier edits before revisiting review`, async ({
    page,
  }) => {
    const form = await open(page, primitive, 320);
    const owner = form.getByLabel("Email Address", { exact: true });
    const next = form.getByRole("button", { name: "Next Step" });
    await owner.fill("invalid");
    await next.click();
    await expect(owner).toBeFocused();
    await expect(owner).toHaveAttribute("aria-invalid", "true");
    await owner.fill("account@example.com");
    await next.click();
    const copies = form.getByLabel("Receipt Copies", { exact: true });
    await copies.fill("a@example.com,wrong");
    await next.click();
    await expect(copies).toBeFocused();
    await copies.fill("");
    await form
      .getByLabel("Billing Email", { exact: true })
      .fill("department.with.an.unusually.long.name.for.mobile.layout@example.com");
    await next.click();
    await expect(form.getByRole("tab", { name: "Completed" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await fits(form);
    await form.getByRole("tab", { name: "Information" }).click();
    await owner.fill("");
    await form.getByRole("tab", { name: "Completed" }).click();
    await expect(owner).toBeFocused();
    await expect(form.getByText("Enter a valid work email.")).toBeVisible();
    await fits(form);
  });
}
