import { expect, test, type Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });

async function open(
  page: Page,
  baseURL: string | undefined,
  primitive: string,
  style: string,
  width: number,
) {
  const entry = new URL(primitive === "base" ? "./base/" : "./", baseURL);
  entry.hash = `/preview/application/schedule/schedule-9?${new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: "light" }),
  })}`;
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  await page.goto(entry.href);
  await expect(page.getByRole("region", { name: "Session booking" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
}

for (const primitive of ["radix", "base"] as const) {
  for (const style of ["nova", "sera"] as const) {
    for (const width of [390, 1440]) {
      test(`CalendarSelect ${primitive}/${style} ${width}px retains month and year openers and native date keyboard flow`, async ({
        page,
        baseURL,
      }, info) => {
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await open(page, baseURL, primitive, style, width);
        const month = page.getByRole("combobox", { name: "Month", exact: true });
        const year = page.getByRole("combobox", { name: "Year", exact: true });
        const monthNode = await month.elementHandle();
        const yearNode = await year.elementHandle();
        const calendarNode = await page.locator('[data-slot="calendar"]').elementHandle();

        await month.focus();
        await page.keyboard.press("Enter");
        await expect(page.getByRole("option", { name: "June", exact: true })).toBeFocused();
        await page.keyboard.press("ArrowDown");
        await expect(page.getByRole("option", { name: "July", exact: true })).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(month).toHaveText("July");
        await expect(page.getByRole("listbox")).toHaveCount(0);
        await expect(month).toBeFocused();
        expect(await monthNode!.evaluate((element) => element.isConnected)).toBe(true);
        expect(await calendarNode!.evaluate((element) => element.isConnected)).toBe(true);

        await page.keyboard.press("Tab");
        await expect(year).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(page.getByRole("option", { name: "2026", exact: true })).toBeFocused();
        await page.keyboard.press("ArrowDown");
        await expect(page.getByRole("option", { name: "2027", exact: true })).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(year).toHaveText("2027");
        await expect(page.getByRole("listbox")).toHaveCount(0);
        await expect(year).toBeFocused();
        expect(await yearNode!.evaluate((element) => element.isConnected)).toBe(true);

        await page.keyboard.press("Shift+Tab");
        await expect(month).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(page.getByRole("option", { name: "July", exact: true })).toBeFocused();
        await page.keyboard.press("ArrowDown");
        await expect(page.getByRole("option", { name: "August", exact: true })).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("listbox")).toHaveCount(0);
        await expect(month).toHaveText("July");
        await expect(month).toBeFocused();
        await page.keyboard.press("Tab");
        await page.keyboard.press("Enter");
        await expect(page.getByRole("option", { name: "2027", exact: true })).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("listbox")).toHaveCount(0);
        await expect(year).toBeFocused();

        const day = (date: string) => page.locator(`button[data-day="${date}"]`);
        await page.keyboard.press("Tab");
        await expect(day("7/1/2027")).toBeFocused();
        for (const [key, date] of [
          ["ArrowRight", "7/2/2027"],
          ["ArrowDown", "7/9/2027"],
          ["Home", "7/4/2027"],
          ["End", "7/10/2027"],
          ["PageDown", "8/10/2027"],
          ["Shift+PageDown", "8/10/2028"],
        ]) {
          await page.keyboard.press(key);
          await expect(day(date)).toBeFocused();
        }
        await page.keyboard.press("Enter");
        await expect(day("8/10/2028")).toHaveAttribute("data-selected-single", "true");
        await expect(day("8/10/2028")).toBeFocused();
        await expect(page.getByRole("heading", { name: "10 Thu", exact: true })).toBeVisible();
        await page.keyboard.press("Space");
        await expect(day("8/10/2028")).not.toHaveAttribute("data-selected-single", "true");
        await expect(day("8/10/2028")).toBeFocused();
        await expect(page.getByRole("heading", { name: "Pick a date", exact: true })).toBeVisible();
        await page.keyboard.press("Enter");
        await expect(day("8/10/2028")).toHaveAttribute("data-selected-single", "true");
        await page.keyboard.press("Tab");
        if (primitive === "base") {
          await expect(
            page.locator('.sr-slot-scroll [data-slot="scroll-area-viewport"]'),
          ).toBeFocused();
          await page.keyboard.press("Tab");
        }
        await expect(page.getByRole("button", { name: "9:00 am", exact: true })).toBeFocused();
        await page.screenshot({
          path: info.outputPath("calendar-keyboard-selected.png"),
          fullPage: true,
        });
        expect(errors).toEqual([]);
      });
    }
  }
}
