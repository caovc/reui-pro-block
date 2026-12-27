import { expect, type Locator } from "@playwright/test";
import { selectMarketingTab } from "./application-marketing-helpers";

export async function checkSignup(root: Locator, width: number, brief = false, release = false) {
  const field = root.getByRole("textbox", {
    name: brief ? "Work Email" : "Email address",
    exact: true,
  });
  const submit = root.getByRole("button", {
    name: release ? "Join" : brief ? "Request Brief" : "Subscribe",
  });
  await expect(field).toHaveAttribute(
    "placeholder",
    release ? "Email" : brief ? "team@company.com" : "you@yourcompany.com",
  );
  const bounds = await (brief ? field : root.locator('[data-slot="input-group"]')).boundingBox();
  const button = await submit.boundingBox();
  if (!bounds || !button) throw new Error("Missing signup controls");
  if (width < 640) {
    expect(button.y).toBeGreaterThan(bounds.y + bounds.height);
    if (release) {
      expect(button.width).toBeLessThan(bounds.width);
      expect(Math.abs(button.x - bounds.x)).toBeLessThan(4);
    } else expect(Math.abs(button.width - bounds.width)).toBeLessThan(6);
  } else {
    expect(button.x).toBeGreaterThan(bounds.x + bounds.width);
    expect(Math.abs(button.y - bounds.y)).toBeLessThan(4);
  }
  await submit.click();
  await expect(field).toBeFocused();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(field).toHaveAccessibleDescription("Enter a valid email address.");
  await field.fill("invalid@example");
  await field.press("Enter");
  await expect(root.getByRole("alert")).toHaveText("Enter a valid email address.");
  await field.fill("reader+preview@bricklane.example");
  await expect(root.getByRole("alert")).toHaveCount(0);
  await field.press("Enter");
  const status = root.getByRole("status");
  await expect(status).toBeFocused();
  await expect(status).toContainText(
    brief ? "Your brief request is saved." : "You’re on the list.",
  );
  await expect(status).toContainText("No email was sent.");
  await expect(root.getByRole("textbox")).toHaveCount(0);
}

export async function completeRequest(trigger: Locator, prompt = "Start your next chapter") {
  const page = trigger.page();
  const nested = await trigger.evaluate((element) => Boolean(element.closest('[role="dialog"]')));
  await trigger.focus();
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: prompt, exact: true });
  await expect(dialog).toBeVisible();
  // Visibility can precede focus transfer from the documentation or catalog
  // dialog. Escape must dismiss only the new request.
  await expect(dialog.locator(":focus")).toHaveCount(1);
  if (nested) await expect(dialog).toHaveAttribute("data-nested-dialog", /.+/);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  if (nested) await expect(page.getByRole("dialog")).toHaveCount(1);
  await trigger.click();
  const name = dialog.getByRole("textbox", { name: "Your name" });
  const email = dialog.getByRole("textbox", { name: "Work email" });
  await dialog.getByRole("button", { name: "Continue" }).click();
  await expect(name).toBeFocused();
  await name.fill("Jo Riley");
  await email.fill("broken");
  await email.press("Enter");
  await expect(email).toBeFocused();
  await expect(
    dialog.getByText("A local demo. No email will be sent.", { exact: true }),
  ).toBeVisible();
  await email.fill("riley@bricklane.example");
  await email.press("Enter");
  const saved = page.getByRole("dialog", { name: "You’re ready to get started." });
  await expect(saved.getByText(/saved in this preview/)).toBeVisible();
  await saved.getByRole("button", { name: "Keep exploring" }).click();
  await expect(saved).toBeHidden();
  await expect(trigger).toBeFocused();
}

export async function checkDocumentation(root: Locator, label: string) {
  const page = root.page();
  const button = root.getByRole("button", { name: label, exact: true });
  await button.click();
  const dialog = page.getByRole("dialog", { name: "Bricklane Documentation" });
  await expect(dialog.getByText("npm run dev")).toBeVisible();
  await expect(dialog.getByRole("listitem")).toHaveCount(4);
  await completeRequest(dialog.getByRole("button", { name: "Get Started" }));
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
}

export async function browseBlocks(root: Locator, label = "Browse Blocks") {
  const page = root.page();
  const button = root.getByRole("button", { name: label, exact: true });
  await button.click();
  const catalog = page.getByRole("dialog", { name: "Browse Blocks" });
  await expect(catalog.getByRole("tabpanel")).toContainText("Newsletter CTA");
  await selectMarketingTab(catalog, "Store", "Shopping Cart");
  await selectMarketingTab(catalog, "App", "Worklog Timesheet");
  await completeRequest(
    catalog.getByRole("button", { name: "Start with this block" }),
    "Worklog Timesheet",
  );
  await expect(catalog.getByRole("tab", { name: "App" })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
}
