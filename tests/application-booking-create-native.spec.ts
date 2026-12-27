import { expect, test } from "@playwright/test";
import { button, fitsBooking, openBooking } from "./application-booking-helpers";

test.use({ actionTimeout: 5000 });
function image(name: string) {
  return {
    name,
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64",
    ),
  };
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Create Schedule " +
        primitive +
        " " +
        width +
        "px checks dates, members and attachments before local creation",
      async ({ page }) => {
        await openBooking(page, primitive, width, 6);
        const action = (name: string) => button(page, name);
        const field = (name: string) => page.getByRole("textbox", { name, exact: true });
        const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
        const upload = page.getByLabel("Upload schedule images", { exact: true });
        const name = field("Schedule name");
        const create = action("Create schedule");
        const location = page.url();
        await create.click();
        await expect(name).toBeFocused();
        await expect(name).toHaveAttribute("aria-invalid", "true");
        await name.fill("Review notes");
        await combo("Members").fill("Avery");
        const options = page.getByRole("listbox");
        await expect(options).toBeVisible();
        await expect(options.getByRole("option")).toHaveCount(1);
        await options.getByRole("option", { name: "Avery Patel", exact: true }).click();
        await page.keyboard.press("Escape");
        await expect(options).toBeHidden();
        await expect(page.locator('[data-slot="combobox-chip"]')).toHaveCount(2);
        await combo("Members").press("Escape");
        await expect(page.locator('[data-slot="combobox-chip"]')).toHaveCount(2);
        await create.click();
        await expect(action("Select the date")).toBeFocused();
        await action("Select the date").click();
        await page.getByRole("grid").getByText("15", { exact: true }).click();
        await expect(action("Select the date")).toContainText("15");
        await combo("Start time").click();
        // Radix hides the trigger from the accessibility tree while its modal
        // list is open. Check the same trigger's DOM state on both foundations.
        const expandedTime = (name: string) =>
          page.locator('[role="combobox"][aria-label="' + name + '"]');
        await expect(expandedTime("Start time")).toHaveAttribute("aria-expanded", "true");
        await expect(options.getByRole("option")).toHaveCount(96);
        await options.getByRole("option", { name: "10:15 AM", exact: true }).click();
        // The two menus own identical time labels. Finish the first selection
        // and its focus return before the form directs us to the next field.
        await expect(combo("Start time")).toBeFocused();
        await expect(combo("Start time")).toContainText("10:15 AM");
        await expect(options).toBeHidden();
        await create.click();
        await expect(combo("End time")).toBeFocused();
        await expect(page.getByText("End time must be later than start time.")).toBeVisible();
        await combo("End time").click();
        await expect(expandedTime("End time")).toHaveAttribute("aria-expanded", "true");
        await expect(options).toBeVisible();
        await expect(options.getByRole("option")).toHaveCount(96);
        await options.getByRole("option", { name: "11:45 AM", exact: true }).click();
        await expect(combo("End time")).toBeFocused();
        await expect(combo("End time")).toContainText("11:45 AM");
        await expect(options).toBeHidden();
        if (width === 320) {
          await upload.setInputFiles({
            name: "wrong.txt",
            mimeType: "text/plain",
            buffer: Buffer.from("demo"),
          });
          await expect(page.getByRole("alert")).toContainText("wrong.txt");
          await upload.setInputFiles({
            ...image("large.png"),
            buffer: Buffer.alloc(2 * 1024 * 1024 + 1),
          });
          await expect(page.getByRole("alert")).toContainText("2MB");
          await upload.setInputFiles(["a", "b", "c", "d"].map((letter) => image(letter + ".png")));
          await expect(page.getByRole("alert")).toContainText("maximum of 3 files");
          await action("Dismiss file error").click();
        }
        await upload.setInputFiles([image("cover.png"), image("optional.png")]);
        await action("Remove optional.png").click();
        await expect(action("Remove optional.png")).toHaveCount(0);
        await field("Description").fill("Review the draft");
        await field("Add link").fill("broken link");
        await create.click();
        await expect(field("Add link")).toBeFocused();
        await field("Add link").fill("https://birch.example/sync");
        await create.click();
        await expect(page.getByText("Schedule created locally", { exact: true })).toBeVisible();
        for (const expected of [
          "Review notes",
          "Morgan Clark, Avery Patel",
          "10:15 AM – 11:45 AM",
          "cover.png",
          "Review the draft",
        ]) {
          await expect(page.getByText(expected, { exact: true })).toBeVisible();
        }
        await action("Edit schedule").click();
        await expect(name).toHaveValue("Review notes");
        await expect(action("Remove cover.png")).toBeVisible();
        await action("Cancel").click();
        await expect(name).toHaveValue("");
        await expect(action("Remove cover.png")).toHaveCount(0);
        await expect(combo("Start time")).toContainText("09:00 AM");
        expect(page.url()).toBe(location);
        await fitsBooking(page);
      },
    );
  }
}
