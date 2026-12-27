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
  await page.goto(root + "#/preview/application/wizard/wizard-5?" + preset);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const form = page.getByRole("form", { name: "Team Invitations" });
  const tab = (name: string) => form.getByRole("tab", { name, exact: true });
  const button = (name: string) => form.getByRole("button", { name, exact: true });
  const input = (name: string) => form.getByRole("textbox", { name, exact: true });
  await expect(tab("Members")).toHaveAttribute("aria-selected", "true");
  await fits(form);
  return { form, tab, button, input };
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(
      "Team Invitations " +
        primitive +
        " " +
        width +
        "px updates roles, delivery and a local queue",
      async ({ page }) => {
        const { form, tab, button, input } = await open(page, primitive, width);
        const next = button("Continue");
        const choose = async (name: string, choice: string) => {
          await form.getByRole("combobox", { name, exact: true }).click();
          await page.getByRole("option", { name: choice, exact: true }).click();
        };
        await expect(form.getByText("Ready", { exact: true })).toHaveCount(3);
        await button("Remove kami@bricklane.example").click();
        await button("Add member").click();
        const third = input("Work email 3");
        await expect(third).toBeFocused();
        await expect(form.getByText("Invalid email")).toBeVisible();
        await third.fill("REA@bricklane.example");
        await expect(form.getByText("Duplicate email")).toHaveCount(2);
        await next.click();
        await expect(input("Work email 1")).toBeFocused();
        await third.fill("fin.ash@bricklane.example");
        await expect(form.getByText("Needs role")).toBeVisible();
        await choose("Role 3", "Admin");
        await next.click();
        await expect(tab("Delivery")).toHaveAttribute("aria-selected", "true");
        await expect(form.getByText("3/3")).toBeVisible();
        await input("Sender").fill(" ");
        await next.click();
        await expect(input("Sender")).toBeFocused();
        await input("Sender").fill("Studio lead");
        await choose("Expiration", "30 days");
        await input("Invite Note").fill("Welcome to the design desk.");
        await fits(form);
        await next.click();
        await expect(tab("Review")).toHaveAttribute("aria-selected", "true");
        await expect(form.getByText("Ready to Send")).toBeVisible();
        await expect(form.getByText("1 Viewer, 1 Editor, 1 Admin")).toBeVisible();
        await expect(form.getByText("Fin Ash")).toBeVisible();
        await expect(form.getByText("30 days")).toHaveCount(2);
        await expect(form.getByText("Studio lead")).toHaveCount(2);
        await expect(form.getByText("Welcome to the design desk.")).toBeVisible();
        await fits(form);
        await button("Previous").click();
        await expect(input("Invite Note")).toHaveValue("Welcome to the design desk.");
        await next.click();
        await button("Send invites").click();
        await expect(button("Send invites")).toBeDisabled();
        await expect(form.getByRole("status")).toContainText("Invitations queued");
        await button("New batch").click();
        await expect(input("Work email 3")).toHaveValue("kami@bricklane.example");
        await expect(tab("Members")).toHaveAttribute("aria-selected", "true");
      },
    );
  }

  test(
    "Team Invitations " + primitive + " 320px rechecks empty and incomplete batches",
    async ({ page }) => {
      const { form, tab, button, input } = await open(page, primitive, 320);
      for (const name of ["rea", "nico", "kami"])
        await button("Remove " + name + "@bricklane.example").click();
      await expect(button("Add member")).toBeFocused();
      await tab("Members").press("End");
      await expect(tab("Review")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(tab("Review")).toHaveAttribute("aria-selected", "true");
      await expect(form.getByText("Needs review")).toBeVisible();
      await fits(form);
      await button("Send invites").click();
      await expect(button("Add member")).toBeFocused();
      await button("Add member").click();
      await input("Work email 1").fill("new@bricklane.example");
      await button("Continue").click();
      await expect(form.getByRole("combobox", { name: "Role 1" })).toBeFocused();
      await fits(form);
      await tab("Delivery").click();
      await expect(form.getByText("0/1")).toBeVisible();
      await fits(form);
    },
  );
}
