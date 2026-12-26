import { expect, test, type Locator, type Page } from "@playwright/test";

async function open(page: Page, primitive: "base" | "radix", width: number) {
  const style = width <= 390 ? "sera" : "nova";
  await page.setViewportSize({ width, height: width < 380 ? 680 : 900 });
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: width === 320 ? "dark" : "light" }),
  });
  await page.goto(
    (primitive === "base" ? "./base/" : "./") + "#/preview/application/wizard/wizard-4?" + preset,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const form = page.getByRole("form", { name: "Plan Upgrade" });
  const due = form.getByRole("status", { name: "Due today" });
  await expect(due).toHaveText("$31,235");
  const button = (name: string) => form.getByRole("button", { name, exact: true });
  return { form, due, button, next: button("Next") };
}

async function checkStep(form: Locator, name: string) {
  await expect(form.getByRole("tab", { name, exact: true })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  const panel = form.getByRole("tabpanel", { name, exact: true });
  await expect(panel).toBeVisible();
  expect(
    await form.evaluate((el) => [
      document.documentElement.scrollWidth - innerWidth,
      el.scrollWidth - el.clientWidth,
    ]),
  ).toEqual([0, 0]);
  expect(await panel.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  return panel;
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(`Plan Upgrade ${primitive} ${width}px recalculates the invoice and issues a local draft`, async ({
      page,
    }) => {
      const { form, due, button, next } = await open(page, primitive, width);
      await checkStep(form, "Plan");
      await expect(form.getByRole("radio", { name: "Business" })).toBeChecked();
      await form.getByRole("radio", { name: "Team" }).click();
      await expect(due).toHaveText("$21,382");
      await form.getByRole("radio", { name: "Enterprise" }).click();
      await expect(due).toHaveText("$42,326");
      await next.click();
      await checkStep(form, "Seats");
      const slider = form.getByRole("slider", { name: "Seat count" });
      await expect(slider).toHaveAttribute("aria-valuetext", "42 seats");
      await slider.press("End");
      await expect(slider).toHaveAttribute("aria-valuetext", "120 seats");
      await expect(form.getByText("30 current, 90 added.")).toBeVisible();
      await form.getByRole("radio", { name: "Monthly", exact: true }).click();
      await expect(due).toHaveText("$12,720");
      await slider.press("Home");
      await slider.press("ArrowRight");
      await expect(slider).toHaveAttribute("aria-valuetext", "31 seats");
      await expect(due).toHaveText("$4,176");
      const owner = form.getByRole("textbox", { name: "Request owner" });
      await owner.fill("broken");
      await next.click();
      await expect(owner).toBeFocused();
      await expect(form.getByText("Enter a valid request owner email.")).toBeVisible();
      await owner.fill("team@example.com");
      await form.getByRole("combobox", { name: "Upgrade reason" }).click();
      await page.getByRole("option", { name: "Contractors" }).click();
      await next.click();
      await checkStep(form, "Payment");
      await form.getByRole("combobox", { name: "Payment method" }).click();
      await page.getByRole("option", { name: "Manual invoice" }).click();
      await button("Choose renewal date").click();
      const calendar = page.getByRole("dialog", { name: "Renewal date calendar" });
      await expect(calendar).toBeVisible();
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("Enter");
      await expect(calendar).toBeHidden();
      await expect(button("Choose renewal date")).toHaveText("May 30, 2026");
      const email = form.getByRole("textbox", { name: "Invoice email" });
      await email.fill("");
      await next.click();
      await expect(email).toBeFocused();
      await email.fill("office@example.net");
      await form.getByRole("textbox", { name: "Purchase order" }).fill("  PO-326  ");
      await next.click();
      const review = await checkStep(form, "Review");
      for (const value of [
        "Enterprise",
        "31 total",
        "Monthly",
        "May 30, 2026",
        "Manual invoice",
        "Contractors",
        "team@example.com",
        "office@example.net",
        "PO-326",
      ])
        await expect(review.getByText(value, { exact: true })).toBeVisible();
      await button("Issue draft").click();
      await expect(button("Issued")).toBeDisabled();
      await expect(review.getByText("Draft issued locally")).toBeVisible();
      await button("Previous").click();
      await expect(email).toHaveValue("office@example.net");
      await email.fill("invalid");
      await form.getByRole("tab", { name: "Plan", exact: true }).click();
      await form.getByRole("tab", { name: "Review", exact: true }).click();
      await expect(email).toBeFocused();
      await expect(form.getByText("Enter a valid invoice email.")).toBeVisible();
      await expect(due).toHaveText("$4,176");
    });
  }

  test(`Plan Upgrade ${primitive} 320px keeps pricing, payment and routing within the viewport`, async ({
    page,
  }) => {
    const { form, due, next, button } = await open(page, primitive, 320);
    await checkStep(form, "Plan");
    await expect(form.getByRole("tab", { name: "Review" })).toBeDisabled();
    await button("Cost breakdown details").focus();
    await expect(page.getByRole("tooltip")).toContainText("Excludes taxes and proration.");
    await page.keyboard.press("Escape");
    await next.click();
    await checkStep(form, "Seats");
    await next.click();
    await checkStep(form, "Payment");
    const po = "BRICKLANE0123456789".repeat(3);
    await form.getByRole("textbox", { name: "Purchase order" }).fill(po);
    await next.click();
    const panel = await checkStep(form, "Review");
    await expect(panel.getByText(po)).toBeVisible();
    await expect(due).toHaveText("$31,235");
    await button("Issue draft").click();
    await expect(button("Issued")).toBeDisabled();
  });
}
