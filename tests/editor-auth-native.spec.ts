import { expect, test, type Locator, type Page } from "@playwright/test";
import { openEditor } from "./application-editor-helpers";

const button = (root: Page | Locator, name: string) =>
  root.getByRole("button", { name, exact: true });
async function openPolicy(page: Page, primitive: "base" | "radix", width: number) {
  await openEditor(page, primitive, width, 4);
  const form = page.getByRole("form", { name: "User Authentication" });
  const tab = (name: string) => form.getByRole("tab", { name, exact: true });
  const toggle = (name: string) => form.getByRole("switch", { name, exact: true });
  async function section(name: string) {
    await tab(name).click();
    await expect(tab(name)).toHaveAttribute("aria-selected", "true");
    const panel = form.getByRole("tabpanel", { name, exact: true });
    await expect(panel).toBeVisible();
    expect(
      await panel.evaluate((element) => {
        const id = element.getAttribute("aria-labelledby");
        const trigger = id && document.getElementById(id);
        return !!trigger && trigger.getAttribute("aria-controls") === element.id;
      }),
    ).toBe(true);
    expect(
      await panel.evaluate((el) => [
        el.scrollWidth - el.clientWidth,
        document.documentElement.scrollWidth - innerWidth,
      ]),
    ).toEqual([0, 0]);
    return panel;
  }
  async function choose(label: string, item: string) {
    const trigger = form.getByRole("combobox", { name: label, exact: true });
    await trigger.click();
    await page.getByRole("option", { name: item, exact: true }).click();
    await expect(trigger).toContainText(item);
  }
  return {
    form,
    tab,
    toggle,
    section,
    choose,
    save: button(form, "Save policy"),
    discard: button(form, "Discard"),
  };
}
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(
      "form-4 " +
        primitive +
        " " +
        width +
        "px validates hidden tabs, restores drafts and keeps each target separate",
      async ({ page }) => {
        const { form, toggle, section, choose, save, discard } = await openPolicy(
          page,
          primitive,
          width,
        );
        const email = await section("Email");
        await expect(toggle("Require email address")).toBeDisabled();
        await email.getByRole("checkbox", { name: "One-time verification code" }).click();
        await section("Phone");
        await expect(toggle("SMS one-time code")).toBeChecked();
        await choose("Verification channel", "Voice call");
        await save.click();
        await expect(form.getByRole("alert")).toContainText("Choose at least one method");
        await expect(email).toBeVisible();
        await email.getByRole("checkbox", { name: "Verification link" }).click();
        await section("Passkeys");
        await toggle("Require recent verification").click();
        await save.click();
        await expect(form.getByRole("status")).toContainText("Preview policy saved");
        await toggle("Require recent verification").click();
        await discard.click();
        await expect(toggle("Require recent verification")).toBeChecked();
        await choose("Preview target", "Staging");
        await expect(toggle("Require recent verification")).not.toBeChecked();
        const model = await section("User Model");
        await choose("Primary identifier", "Username");
        await expect(model).toContainText("4–48 characters");
        await section("Username");
        await expect(toggle("Sign-up with username")).toBeChecked();
        await button(form, "Update rules").click();
        const dialog = page.getByRole("dialog", { name: "Username rules" });
        await dialog.getByLabel("Maximum length").fill("2");
        await button(dialog, "Apply rules").click();
        await expect(dialog).toContainText("Maximum length must be at least the minimum.");
        await dialog.getByLabel("Maximum length").fill("32");
        await button(dialog, "Apply rules").click();
        await expect(dialog).toBeHidden();
        await expect(button(form, "Update rules")).toBeFocused();
        await section("User Model");
        await expect(model).toContainText("4–32 characters");
        await choose("Preview target", "Preview");
        await expect(model.getByRole("combobox", { name: "Primary identifier" })).toContainText(
          "Email address",
        );
        await section("Phone");
        await expect(form.getByRole("combobox", { name: "Verification channel" })).toContainText(
          "Voice call",
        );
      },
    );
  }

  test(
    "form-4 " + primitive + " 320px exposes each method by keyboard and rejects invalid limits",
    async ({ page }) => {
      const { form, tab, section, choose, save } = await openPolicy(page, primitive, 320);
      await tab("Email").focus();
      await page.keyboard.press("End");
      await expect(tab("User Model")).toBeFocused();
      await expect(tab("User Model")).toBeInViewport();
      await section("Password");
      const minimum = form.getByRole("spinbutton", { name: "Minimum characters" });
      await minimum.fill("7");
      await save.click();
      await expect(form.getByRole("alert")).toContainText("minimum length");
      await minimum.fill("16");
      await section("Protection");
      const field = form.getByRole("spinbutton", { name: "Lockout duration amount" });
      await expect(field).toHaveValue("1");
      await form.getByRole("radio", { name: "Indefinite lockout", exact: true }).click();
      await expect(field).toBeHidden();
      await form.getByRole("radio", { name: "Time limit", exact: true }).click();
      await choose("Lockout duration unit", "minutes");
      await field.fill("30");
      await save.click();
      await expect(form.getByRole("status")).toContainText("Preview policy saved");
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    },
  );
}
