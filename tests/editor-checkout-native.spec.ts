import { expect, test, type Page } from "@playwright/test";
import { openEditor } from "./application-editor-helpers";

test.use({ actionTimeout: 5000 });

async function select(page: Page, name: string, value: string) {
  await page.getByRole("combobox", { name, exact: true }).click();
  await page.getByRole("option", { name: value, exact: true }).click();
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Checkout Setup " +
        primitive +
        " " +
        width +
        "px validates a draft and publishes a local preview",
      async ({ page }) => {
        await openEditor(page, primitive, width, 2);
        const button = (name: string) => page.getByRole("button", { name, exact: true });
        const check = (name: string) => page.getByRole("checkbox", { name, exact: true });
        const offer = page.getByRole("textbox", { name: "Offer", exact: true });
        const url = page.getByRole("textbox", { name: "Return URL", exact: true });
        const publish = button("Publish checkout");
        const location = page.url();
        await expect(page.getByText("Ready to publish", { exact: true })).toBeVisible();
        await expect(check("Collect customer name")).toBeChecked();
        await expect(check("Run managed authorization")).toBeChecked();
        await expect(check("Send branded receipt")).toBeChecked();
        await expect(check("Require terms acceptance")).toBeDisabled();
        await check("Ask for company name").click();
        await select(page, "Offer Type", "Subscription plan");
        await offer.fill("Studio team");
        await button("Add add-ons").click();
        await check("Team training").click();
        await button("Cancel").click();
        await expect(button("Add add-ons")).toBeFocused();
        await button("Add add-ons").click();
        await expect(check("Team training")).not.toBeChecked();
        await check("Team training").click();
        await button("Apply add-ons").click();
        await select(page, "Button Copy", "Join plan");
        await select(page, "Handoff", "Redirect to product");
        await button("Save draft").click();
        await expect(page.getByText("Draft saved locally.")).toBeVisible();
        await offer.fill(" ");
        await publish.click();
        await expect(offer).toBeFocused();
        await expect(offer).toHaveAttribute("aria-invalid", "true");
        await button("Restore draft").click();
        await expect(offer).toHaveValue("Studio team");
        await expect(check("Ask for company name")).toBeChecked();
        await url.fill("http://demo.example/checkout");
        await publish.click();
        await expect(url).toBeFocused();
        await expect(page.getByRole("dialog")).toHaveCount(0);
        await url.fill("https://demo.example/checkout");
        await publish.click();
        const review = page.getByRole("dialog", { name: "Checkout preview" });
        for (const part of [
          "Studio team",
          "Subscription plan",
          "Team training",
          "Join plan",
          "Redirect to product",
          "Ask for company name",
          "https://demo.example/checkout",
        ]) {
          await expect(review).toContainText(part);
        }
        await button("Publish locally").click();
        await expect(publish).toBeFocused();
        await expect(page.getByText("Published locally", { exact: true })).toBeVisible();
        expect(page.url()).toBe(location);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
