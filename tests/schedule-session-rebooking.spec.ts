import { expect, test } from "@playwright/test";

for (const primitive of ["radix", "base"] as const) {
  for (const style of ["nova", "sera"] as const) {
    for (const width of [390, 1440]) {
      test(`${primitive} ${style} ${width}px Session Booking can revise a booked time`, async ({
        page,
        baseURL,
      }, info) => {
        await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
        const entry = new URL(primitive === "base" ? "base/" : "./", baseURL);
        const preset = new URLSearchParams({
          preset: JSON.stringify({ primitive, style, mode: "light" }),
        });
        await page.goto(`${entry}#/preview/application/schedule/schedule-9?${preset}`);
        await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
        await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
        const frame = page.getByRole("region", { name: "Session booking", exact: true });
        const times = page.getByLabel("Available session times", { exact: true });
        const book = frame.getByRole("button", { name: "Book session", exact: true });
        await expect(book).toBeDisabled();
        await frame.getByRole("combobox", { name: "Month", exact: true }).click();
        await page.getByRole("option", { name: "July", exact: true }).click();
        const day = frame.locator('[data-day="7/16/2026"]');
        await day.click();
        await frame.getByRole("button", { name: "45m", exact: true }).click();
        await expect(times.getByRole("button")).toHaveCount(10);
        const first = times.getByRole("button", { name: "9:00 am", exact: true });
        const revised = times.getByRole("button", { name: "9:45 am", exact: true });
        await first.click();
        await book.click();
        await expect(frame.getByRole("button", { name: "Booked", exact: true })).toBeDisabled();
        await expect(frame.locator(".sr-footer-note")).toContainText(
          "Thursday, July 16 · 9:00 am (45m)",
        );
        await expect(first).toBeEnabled();
        await expect(revised).toBeEnabled();
        await page.screenshot({
          path: info.outputPath("booked-with-editable-times.png"),
          fullPage: true,
        });

        await revised.click();
        await expect(first).toHaveAttribute("aria-pressed", "false");
        await expect(revised).toHaveAttribute("aria-pressed", "true");
        await expect(frame.getByText("Ready, confirm to book", { exact: true })).toBeVisible();
        await expect(book).toBeEnabled();
        await expect(day).toHaveAttribute("data-selected-single", "true");
        await expect(frame.getByRole("button", { name: "45m", exact: true })).toHaveAttribute(
          "aria-pressed",
          "true",
        );
        await book.click();
        await expect(frame.locator(".sr-footer-note")).toContainText(
          "Thursday, July 16 · 9:45 am (45m)",
        );
        await page.screenshot({ path: info.outputPath("revised-time-booked.png"), fullPage: true });

        await frame.getByRole("button", { name: "60m", exact: true }).click();
        await expect(book).toBeDisabled();
        await expect(times.getByRole("button")).toHaveCount(8);
        await frame.getByRole("button", { name: "Reset", exact: true }).click();
        await expect(frame.getByText("Pick a date", { exact: true })).toBeVisible();
        await expect(day).not.toHaveAttribute("data-selected-single", "true");
        await expect(frame.getByRole("button", { name: "60m", exact: true })).toHaveAttribute(
          "aria-pressed",
          "true",
        );
        await expect(book).toBeDisabled();
      });
    }
  }
}
