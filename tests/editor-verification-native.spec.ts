import { expect, test } from "@playwright/test";
import { openEditor } from "./application-editor-helpers";

test.use({ actionTimeout: 5000 });

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Business Verification " +
        primitive +
        " " +
        width +
        "px isolates three edits and reviews the additional owner",
      async ({ page }) => {
        await openEditor(page, primitive, width, 6);
        const button = (name: string) => page.getByRole("button", { name, exact: true });
        const dialog = page.getByRole("dialog");
        const field = (name: string) => dialog.getByRole("textbox", { name, exact: true });
        const editLegal = button("Edit business details");
        const save = button("Save changes");
        const management = page.getByRole("region", { name: "Management and Ownership" });
        const business = page.getByRole("region", { name: "Business Details" });
        const customer = page.getByRole("region", { name: "Public Details" });
        const location = page.url();
        await expect(business).toContainText("Verified domain");
        await expect(customer.getByRole("img", { name: "Stripe" })).toBeVisible();
        await expect(customer.getByRole("img", { name: "PayPal" })).toBeVisible();
        await editLegal.click();
        await expect(dialog).toHaveAccessibleName("Edit Business Details");
        await expect(field("Legal name")).toBeFocused();
        await expect(field("Tax ID")).toHaveJSProperty("readOnly", true);
        await field("Legal name").fill("Discard this name");
        await button("Cancel").click();
        await expect(editLegal).toBeFocused();
        await expect(business).toContainText("Birch & Pine Studio LLC");
        await editLegal.click();
        await expect(field("Legal name")).toHaveValue("Birch & Pine Studio LLC");
        await field("Legal name").fill("Quarry Studio LLC");
        await field("Website").fill("invalid");
        await save.click();
        await expect(field("Website")).toBeFocused();
        await field("Website").fill("https://quarry.example");
        await dialog.getByRole("combobox", { name: "Industry", exact: true }).click();
        await page.getByRole("option", { name: "Education", exact: true }).click();
        await save.click();
        await expect(business).toContainText("Quarry Studio LLC");
        await expect(business).toContainText("Education");
        await expect(business).toContainText("Pending review");
        await expect(customer).toContainText("Birch & Pine Studio");
        await button("Edit public details").click();
        await expect(dialog).toHaveAccessibleName("Edit Public Details");
        await expect(field("Public name")).toBeFocused();
        await field("Public name").fill("Quarry Design");
        await field("Support email").fill("team@quarry.example");
        await save.click();
        await expect(customer).toContainText("Quarry Design");
        await expect(customer).toContainText("team@quarry.example");
        await button("Show 1 more owner").click();
        await expect(management.getByText("Avery Harper", { exact: true })).toBeVisible();
        await button("Hide owner").click();
        await expect(management.getByText("Avery Harper", { exact: true })).not.toBeVisible();
        await button("Add owner").click();
        await expect(dialog).toHaveAccessibleName("Edit Management");
        await expect(field("Additional owner")).toBeFocused();
        await expect(field("Identity number")).toHaveJSProperty("readOnly", true);
        expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
        await field("Additional owner").fill("Avery Oaks");
        await field("Owner role").fill("Director");
        await dialog.getByRole("combobox", { name: "Owner status" }).click();
        await page.getByRole("option", { name: "Action required", exact: true }).click();
        await save.click();
        await expect(button("Add owner")).toBeFocused();
        for (const value of ["Avery Oaks", "Director", "Action required"])
          await expect(management).toContainText(value);
        await button("Edit management and ownership").click();
        await expect(field("Additional owner")).toHaveValue("Avery Oaks");
        await expect(field("Representative name")).toBeFocused();
        await expect(page.getByRole("tooltip")).toHaveCount(0);
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        await expect(button("Edit management and ownership")).toBeFocused();
        await expect(business).toContainText("Quarry Studio LLC");
        expect(page.url()).toBe(location);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
