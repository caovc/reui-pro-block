import { expect, test, type Page } from "@playwright/test";

async function openSchedule(page: Page, primitive: "radix" | "base", width: number, block: 3 | 9) {
  const style = width === 390 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: "light" }),
  });
  const entry = primitive === "base" ? "./base/" : "./";
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  await page.goto(`${entry}#/preview/application/schedule/schedule-${block}?${preset}`);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test(`${primitive} ${width}px Session Booking keeps the day focused through selection`, async ({
      page,
    }) => {
      await openSchedule(page, primitive, width, 9);
      const frame = page.getByRole("region", { name: "Session booking", exact: true });
      const seventeenth = frame.locator('[data-day="6/17/2026"]');
      await seventeenth.press("Enter");
      await expect(seventeenth).toHaveAttribute("data-selected-single", "true");
      await expect(seventeenth).toBeFocused();
      await page.keyboard.press("ArrowRight");
      const eighteenth = frame.locator('[data-day="6/18/2026"]');
      await expect(eighteenth).toBeFocused();
      await page.keyboard.press("Space");
      await expect(eighteenth).toHaveAttribute("data-selected-single", "true");
      await expect(eighteenth).toBeFocused();
      await expect(
        frame.getByLabel("Available session times").getByRole("button").first(),
      ).toBeVisible();
    });

    test(`${primitive} ${width}px Meeting Scheduler cancel returns to its restored date`, async ({
      page,
    }) => {
      await openSchedule(page, primitive, width, 3);
      const frame = page.getByRole("region", { name: "Meeting scheduler", exact: true });
      const month = frame.getByRole("combobox", { name: "Month", exact: true });
      await month.click();
      await page.getByRole("option", { name: "July", exact: true }).click();
      await frame.locator('[data-day="7/16/2026"]').click();
      await expect(frame.getByRole("heading", { name: "Thursday, 16", exact: true })).toBeVisible();
      await frame.getByPlaceholder("e.g. Weekly standup").fill("Planning review");

      const cancel = frame.getByRole("button", { name: "Cancel", exact: true });
      await cancel.click();
      await expect(month).toHaveText("June");
      await expect(frame.locator('[data-day="6/30/2026"]')).toHaveAttribute(
        "data-selected-single",
        "true",
      );
      await expect(frame.getByRole("heading", { name: "Tuesday, 30", exact: true })).toBeVisible();
      await expect(frame.getByPlaceholder("e.g. Weekly standup")).toHaveValue("");
      await expect(cancel).toBeFocused();
    });
  }
}
