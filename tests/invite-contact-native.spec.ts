import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { button } from "./invite-helpers";
import { completeRequest } from "./callout-helpers";
test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "cta-16 " +
        primitive +
        " " +
        width +
        "px resets the contact request and edits a validated local call",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "cta", 16);
        const root = page.locator('[data-marketing="cta-16"]');

        const contact = button(root, "Contact Us");
        const booking = button(root, "Book a Call");
        const headline = root.getByRole("heading");
        const [title, first, second] = await Promise.all([
          headline.boundingBox(),
          contact.boundingBox(),
          booking.boundingBox(),
        ]);
        if (!title || !first || !second) throw new Error("Missing contact well");
        if (width === 1440) expect(first.x).toBeGreaterThan(title.x + title.width);
        else expect(first.y).toBeGreaterThan(title.y + title.height);
        if (width === 320) expect(second.y).toBeGreaterThan(first.y);
        else expect(first.y).toBeCloseTo(second.y, 0);
        const writes: string[] = [];
        page.on("request", (request) => {
          if (request.method() !== "GET") writes.push(request.url());
        });
        const prompt = "Let’s talk about your project";
        await completeRequest(contact, prompt);
        await contact.press("Enter");
        const reopened = page.getByRole("dialog", { name: prompt, exact: true });
        await expect(reopened.getByRole("textbox", { name: "Your name" })).toHaveValue("");
        await expect(reopened.getByRole("textbox", { name: "Work email" })).toHaveValue("");
        await page.keyboard.press("Escape");
        await expect(contact).toBeFocused();
        await booking.press("Enter");
        const dialog = page.getByRole("dialog", { name: "Book a Call", exact: true });
        const save = button(dialog, "Save call");
        await expect(save).toBeDisabled();
        await expect(button(dialog, "Saturday, March 13, 2027")).toBeDisabled();
        await expect(button(dialog, "Monday, March 1, 2027")).toBeDisabled();
        await dialog.getByText("13:00", { exact: true }).click();
        await expect(save).toBeEnabled();
        await button(dialog, "Tuesday, March 9, 2027").press("Enter");
        await expect(save).toBeDisabled();
        await expect(dialog.getByText("13:00", { exact: true })).toHaveCount(0);
        await dialog.getByText("14:00", { exact: true }).press("Space");
        await save.click();
        const saved = page.getByRole("dialog", { name: "Call saved locally" });
        await expect(saved.getByRole("heading")).toBeFocused();
        await expect(saved.getByRole("status")).toContainText("Tuesday, March 9, 2027");
        await expect(saved.getByRole("status")).toContainText("14:00 UTC");
        await button(saved, "Change time").click();
        await button(dialog, "Next month").click();
        await expect(save).toBeDisabled();
        await expect(button(dialog, "Tuesday, April 13, 2027")).toBeDisabled();
        await button(dialog, "Monday, April 12, 2027").click();
        await dialog.getByText("16:00", { exact: true }).click();
        await save.click();
        await expect(saved.getByRole("status")).toContainText("April 12");
        await button(saved, "Done").click();
        await expect(booking).toBeFocused();
        await booking.click();
        await expect(saved.getByRole("status")).toContainText("16:00 UTC");
        await button(saved, "Change time").click();
        await button(dialog, "Previous month").click();
        await button(dialog, "Cancel").click();
        await expect(booking).toBeFocused();
        await booking.press("Enter");
        await expect(saved.getByRole("status")).toContainText("April 12");
        await page.keyboard.press("Escape");
        await expect(booking).toBeFocused();
        expect(writes).toEqual([]);

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
