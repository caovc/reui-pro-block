import { expect, test, type Locator, type Page } from "@playwright/test";
const button = (scope: Locator, name: string) => scope.getByRole("button", { name, exact: true });
const tab = (scope: Locator, name: string) => scope.getByRole("tab", { name, exact: true });
const entry = (scope: Locator, name: string) => scope.getByRole("textbox", { name, exact: true });
async function fits(editor: Locator) {
  expect(await editor.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  expect(await editor.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  const panel = editor.getByRole("tabpanel");
  await expect(panel).toBeVisible();
  expect(await panel.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
}

async function open(page: Page, primitive: "base" | "radix", width: number) {
  const style = width <= 390 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: width === 320 ? "dark" : "light" }),
  });
  await page.setViewportSize({ width, height: width === 320 ? 680 : 844 });
  await page.goto(
    `${primitive === "base" ? "./base/" : "./"}#/preview/application/wizard/wizard-6?${preset}`,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const editor = page.getByRole("region", { name: "Product Setup Wizard", exact: true });
  await expect(tab(editor, "Product")).toHaveAttribute("aria-selected", "true");
  await fits(editor);
  return editor;
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(`Product Setup ${primitive} ${width}px validates steps, adds unique variants and creates a local product`, async ({
      page,
    }) => {
      const editor = await open(page, primitive, width);
      const next = button(editor, "Next");
      const name = entry(editor, "Product name");
      await name.fill(" ");
      await next.click();
      await expect(editor.getByRole("alert")).toContainText("Enter a product name");
      await name.fill("Willow Runner");
      await expect(entry(editor, "Handle")).toHaveValue("willow-runner");
      await editor.getByRole("radio", { name: "Made to order" }).click();
      await next.click();
      await expect(editor.getByText("Gallery (3/10)")).toBeVisible();
      await fits(editor);
      await next.click();
      const prefix = entry(editor, "SKU prefix");
      await prefix.fill("");
      await next.click();
      await expect(editor.getByRole("alert")).toContainText("Enter a SKU prefix");
      await prefix.fill("WKR");
      await fits(editor);
      await next.click();
      await entry(editor, "Price").fill("140.75");
      await fits(editor);
      await next.click();
      await expect(
        editor.getByRole("table", { name: "Product variants" }).getByRole("row"),
      ).toHaveCount(5);
      await expect(entry(editor, "Price row 1")).toHaveValue("140.75");
      await fits(editor);
      const add = button(editor, "Add Variant");
      await add.click();
      const dialog = page.getByRole("dialog", { name: "Add Variant" });
      await expect(entry(dialog, "SKU")).toHaveValue("WKR-CLAY-7-STANDARD");
      await dialog.getByRole("combobox", { name: "Size", exact: true }).click();
      await page.getByRole("option", { name: "8", exact: true }).click();
      await button(dialog, "Add Variant").click();
      await expect(dialog.getByRole("alert")).toContainText("combination already exists");
      await dialog.getByRole("combobox", { name: "Width", exact: true }).click();
      await page.getByRole("option", { name: "Wide", exact: true }).click();
      await entry(dialog, "Stock").fill("24");
      await button(dialog, "Add Variant").click();
      await expect(dialog).toBeHidden();
      await expect(editor.getByText("5 mapped rows")).toBeVisible();
      await expect(entry(editor, "Stock row 5")).toHaveValue("24");
      await expect(entry(editor, "SKU row 5")).toHaveValue("WKR-CLAY-8-WIDE");
      await button(editor, "Create").click();
      await expect(editor.getByRole("heading", { name: "Product created" })).toBeVisible();
      await expect(editor.getByText("Willow Runner · 5 variants")).toBeVisible();
      await button(editor, "Edit product").click();
      await expect(editor.getByRole("radio", { name: "Made to order" })).toBeChecked();
    });
  }

  test(`Product Setup ${primitive} 320px restores uploaded images and unsaved edits can be discarded`, async ({
    page,
  }) => {
    const editor = await open(page, primitive, 320);
    await tab(editor, "Images").click();
    await button(editor, "Clear all").click();
    const upload = editor.getByLabel("Upload product images");
    await upload.setInputFiles({
      name: "notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("sample"),
    });
    await expect(editor.getByRole("alert")).toContainText("notes.txt");
    await upload.setInputFiles({
      name: "tiny.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
        "base64",
      ),
    });
    await expect(editor.getByText("Gallery (1/10)")).toBeVisible();
    await fits(editor);
    await button(editor, "Product actions").click();
    await page.getByRole("menuitem", { name: "Save draft" }).click();
    await expect(editor.getByRole("status")).toContainText("Draft saved");
    await button(editor, "Clear all").click();
    await button(editor, "Close product wizard").click();
    await button(page.getByRole("alertdialog"), "Discard changes").click();
    await button(editor, "Resume draft").click();
    await tab(editor, "Images").click();
    const photo = button(editor, "Preview tiny.png");
    await expect(photo.locator("img")).toHaveJSProperty("naturalWidth", 1);
    await photo.click();
    await expect(page.getByRole("dialog", { name: "tiny.png" })).toBeVisible();
    await page.keyboard.press("Escape");
    await fits(editor);
  });

  test(`Product Setup ${primitive} adds an option group and preserves explicit SKU codes`, async ({
    page,
  }) => {
    const editor = await open(page, primitive, 1440);
    await tab(editor, "Variants").click();
    await entry(editor, "SKU row 1").fill("W-010");
    await tab(editor, "Options").click();
    await button(editor, "Add Option").click();
    const dialog = page.getByRole("dialog", { name: "Add Option" });
    await entry(dialog, "Option name").fill("Material");
    await entry(dialog, "First value").fill("Canvas");
    await button(dialog, "Add Option").click();
    // Color stays expanded when Material opens. Scope the action and assertions to the new group.
    const material = editor.getByRole("region", { name: "Material Options", exact: true });
    await expect(entry(material, "Material label 1")).toHaveValue("Canvas");
    await button(material, "Add Value").click();
    await entry(material, "Material label 2").fill("Cotton");
    await expect(entry(material, "Material handle 2")).toHaveValue("cotton");
    await expect(entry(material, "Material handle 1")).toHaveValue("canvas");
    await tab(editor, "Variants").click();
    await expect(editor.getByText("4 groups, 11 values")).toBeVisible();
    await expect(entry(editor, "SKU row 1")).toHaveValue("W-010");
    await expect(entry(editor, "SKU row 2")).toHaveValue("DKR-CLAY-9-STANDARD-CANVAS");
    await button(editor, "Preview").click();
    await expect(
      page.getByRole("dialog", { name: "Product preview" }).getByText("Cotton"),
    ).toBeVisible();
  });
}
