import { expect, test } from "@playwright/test";

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    for (const variant of [2, 3, 4]) {
      test(`${primitive} review ${variant} at ${width}px returns composer focus after Escape and saving`, async ({
        page,
        baseURL,
      }) => {
        await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
        const entry = new URL(primitive === "base" ? "base/" : "./", baseURL);
        const preset = new URLSearchParams({
          preset: JSON.stringify({ primitive, style: "nova", mode: "light" }),
        });
        await page.goto(`${entry}#/preview/ecommerce/review/review-${variant}?${preset}`);
        await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
        const opener = page.getByRole("button", { name: "Write a review", exact: true });
        await opener.click();
        const dialog = page.getByRole("dialog");
        await expect(dialog).toBeVisible();
        await page.getByLabel("Your name", { exact: true }).fill("Focus reviewer");
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        await expect(opener).toBeFocused();

        await page.keyboard.press("Enter");
        await expect(dialog).toBeVisible();
        await expect(page.getByLabel("Your name", { exact: true })).toHaveValue("Focus reviewer");
        await page.getByLabel("Review title", { exact: true }).fill("Comfortable for a full day");
        await page
          .getByLabel("Your review", { exact: true })
          .fill("The controls are easy to find and the fit stays comfortable throughout the day.");
        await page.getByRole("button", { name: "Save review", exact: true }).click();
        await expect(dialog).toContainText("Your review is saved");
        await page.getByRole("button", { name: "Done", exact: true }).click();
        await expect(dialog).toBeHidden();
        await expect(opener).toBeFocused();
        await expect(
          page
            .locator("[data-owner-review], [data-owner-highlight]")
            .filter({ hasText: "Focus reviewer" })
            .first(),
        ).toBeVisible();
      });
    }
  }
}
