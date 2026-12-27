import { expect, test } from "@playwright/test";
import { openEditor } from "./application-editor-helpers";

function photo(name: string) {
  return {
    name,
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64",
    ),
  };
}

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440] as const) {
    test(
      "New product " +
        primitive +
        " " +
        width +
        "px keeps stock and images through editing and draft restore",
      async ({ page }) => {
        await openEditor(page, primitive, width, 12);
        const form = page.getByRole("form");
        const create = form.getByRole("button", { name: "Create Product", exact: true });
        const save = form.getByRole("button", { name: "Save Draft", exact: true });
        const name = form.getByLabel("Product Name", { exact: true });
        const price = form.getByLabel("Price", { exact: true });
        const compare = form.getByLabel("Compare At", { exact: true });
        const quantity = form.getByLabel("Quantity", { exact: true });
        const fulfillment = form.getByRole("combobox", { name: "Fulfillment" });
        const gallery = form.getByRole("group", { name: "Product thumbnails" });
        await expect(gallery.getByRole("img")).toHaveCount(2);
        await expect(gallery.getByRole("img").first()).toHaveJSProperty("complete", true);
        expect(
          await gallery
            .getByRole("img")
            .first()
            .evaluate((image) => (image as HTMLImageElement).naturalWidth),
        ).toBeGreaterThan(0);
        const chooser = page.waitForEvent("filechooser");
        await gallery.getByRole("button", { name: "Add Files" }).click();
        await (await chooser).setFiles(photo("detail.png"));
        await expect(gallery.getByText("3/5")).toBeVisible();
        await expect(gallery.getByRole("img", { name: "detail.png" })).toHaveJSProperty(
          "naturalWidth",
          1,
        );
        await name.fill("Birch Tee");
        await form.getByRole("combobox", { name: "Category" }).click();
        await page.getByRole("option", { name: "Apparel", exact: true }).click();
        await quantity.fill("42");
        for (const kind of ["Digital Download", "Service", "Physical Product"]) {
          const option = form.getByRole("radio", { name: kind, exact: true });
          await option.click();
          await expect(option).toBeChecked();
          await expect(fulfillment).toHaveText("Warehouse");
          await expect(quantity).toHaveValue("42");
        }
        await price.fill("-1");
        await create.click();
        await expect(price).toBeFocused();
        await price.fill("32");
        await compare.fill("30");
        await create.click();
        await expect(compare).toBeFocused();
        await compare.fill("52");
        await quantity.fill("3.5");
        await create.click();
        await expect(quantity).toBeFocused();
        await quantity.fill("42");
        const track = form.getByRole("switch", { name: "Track Inventory" });
        await track.click();
        await expect(quantity).toBeDisabled();
        await track.click();
        await expect(quantity).toHaveValue("42");
        await form.getByRole("switch", { name: "Charge Tax" }).click();
        await fulfillment.click();
        await page.getByRole("option", { name: "Store pickup" }).click();
        await form.getByRole("combobox", { name: "Collections" }).fill("Trail");
        await page.getByRole("option", { name: "Trail Gear" }).click();
        await page.keyboard.press("Escape");
        await expect(form.locator('[data-slot="combobox-chip"]')).toHaveCount(4);
        await form.getByRole("combobox", { name: "Status" }).click();
        await page.getByRole("option", { name: "Active", exact: true }).click();
        await expect(form.locator('[data-slot="badge"]')).toHaveText("Active");
        const summary = form.getByText("3 media · Apparel · 4 collections", { exact: true });
        if (width === 1440) await expect(summary).toBeVisible();
        else await expect(summary).toBeHidden();
        await save.click();
        await expect(form.getByRole("status")).toContainText("Draft saved");
        await gallery.getByRole("button", { name: "Remove detail.png" }).click();
        await expect(gallery.getByText("2/5")).toBeVisible();
        await name.fill("Discard me");
        await form.getByRole("button", { name: "Restore Draft" }).click();
        await expect(form.getByRole("status")).toContainText("Saved draft restored");
        await expect(name).toHaveValue("Birch Tee");
        await expect(gallery.getByRole("img", { name: "detail.png" })).toHaveJSProperty(
          "naturalWidth",
          1,
        );
        await expect(fulfillment).toHaveText("Store pickup");
        await create.click();
        await expect(create).toBeDisabled();
        await expect(save).toBeDisabled();
        await expect(form.getByRole("status")).toContainText(
          "Birch Tee · Active · $32.00 · 3 media · Apparel · 4 collections",
        );
        await expect(create).toBeEnabled();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
  test(
    "New product " +
      primitive +
      " 320px validates dropped media and the five-file limit in dark mode",
    async ({ page }) => {
      await openEditor(page, primitive, 320, 12);
      const form = page.getByRole("form");
      const gallery = form.getByRole("group", { name: "Product thumbnails" });
      await gallery.drop({
        files: { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("notes") },
      });
      await expect(form.getByRole("alert")).toContainText("not an accepted file type");
      await gallery.drop({ files: ["one.png", "two.png", "three.png"].map(photo) });
      await expect(gallery.getByText("5/5")).toBeVisible();
      await expect(form.getByRole("alert")).toHaveCount(0);
      await gallery.drop({ files: photo("six.png") });
      await expect(form.getByRole("alert")).toContainText("maximum of 5 files");
      await expect(gallery.getByRole("img")).toHaveCount(5);
      await gallery.getByRole("button", { name: "Remove two.png" }).click();
      await expect(gallery.getByText("4/5")).toBeVisible();
      await expect(form.getByRole("alert")).toHaveCount(0);
      expect(await form.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    },
  );
}
