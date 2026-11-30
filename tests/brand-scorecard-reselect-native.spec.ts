import { expect as baseExpect, test, type Locator, type Page } from "@playwright/test";

const expect = baseExpect.configure({ timeout: 5000 });
test.describe.configure({ timeout: 30000, retries: 0 });
test.use({ colorScheme: "light", deviceScaleFactor: 1, actionTimeout: 5000, trace: "on" });

async function open(page: Page, baseURL: string | undefined, primitive: "radix" | "base") {
  if (!baseURL) throw new Error("A frozen Brand metrics preview is required");
  const origin = new URL("./", baseURL);
  if (origin.pathname.endsWith("/base/")) origin.pathname = origin.pathname.slice(0, -5);
  const entry = new URL(primitive === "base" ? "base/" : "./", origin);
  const query = new URLSearchParams({
    preset: JSON.stringify({ primitive, style: "nova", mode: "light" }),
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(entry.toString() + "#/preview/data-grid/advanced/data-grid-advanced-25?" + query);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  const root = page.locator('[data-merch-review="brand-scorecard"]');
  await expect(root.getByRole("combobox", { name: "Chart metric", exact: true })).toContainText(
    "Markdown",
  );
  return root;
}
async function bodySnapshot(root: Locator) {
  return root.locator("tbody tr[data-row-id]").evaluateAll((rows) =>
    rows.map((row) => ({
      id: row.getAttribute("data-row-id"),
      cells: Array.from((row as HTMLTableRowElement).cells, (cell) => cell.textContent?.trim()),
    })),
  );
}

for (const primitive of ["radix", "base"] as const) {
  test(
    "Brand25 " + primitive + " same monthly choice returns from Styles while Escape preserves mode",
    async ({ page, baseURL }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const root = await open(page, baseURL, primitive);
      const months = root.getByRole("button", { name: "Months", exact: true });
      const styles = root.getByRole("button", { name: "Styles", exact: true });
      const trigger = root.getByRole("combobox", { name: "Chart metric", exact: true });
      const plot = root.locator('th[data-col-id="bracken"]').getByRole("img");
      const originalLabel = await plot.getAttribute("aria-label");
      const before = await bodySnapshot(root);

      await styles.click();
      await expect(styles).toHaveAttribute("aria-pressed", "true");
      await expect(trigger).toContainText("Profit per Style");
      await trigger.click();
      const selected = page.getByRole("option", { name: "Markdown", exact: true });
      await expect(selected).toHaveAttribute("aria-selected", "true");
      await page.keyboard.press("Escape");
      await expect(page.getByRole("listbox")).toBeHidden();
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(trigger).toBeFocused();
      await expect(styles).toHaveAttribute("aria-pressed", "true");
      await expect(months).toHaveAttribute("aria-pressed", "false");
      await expect(trigger).toContainText("Profit per Style");
      await page.screenshot({ path: info.outputPath("brand-same-choice-pointer-escape.png") });

      await trigger.click();
      await expect(selected).toHaveAttribute("aria-selected", "true");
      await selected.click();
      await expect(months).toHaveAttribute("aria-pressed", "true");
      await expect(styles).toHaveAttribute("aria-pressed", "false");
      await expect(trigger).toContainText("Markdown");
      await expect(trigger).toBeFocused();
      await expect(plot).toHaveAttribute("aria-label", originalLabel!);
      expect(await bodySnapshot(root)).toEqual(before);

      await styles.press("Enter");
      await expect(styles).toHaveAttribute("aria-pressed", "true");
      await trigger.press("Enter");
      await expect(selected).toHaveAttribute("aria-selected", "true");
      await page.keyboard.press("Escape");
      await expect(page.getByRole("listbox")).toBeHidden();
      await expect(styles).toHaveAttribute("aria-pressed", "true");
      await expect(months).toHaveAttribute("aria-pressed", "false");
      await expect(trigger).toBeFocused();
      await expect(trigger).toContainText("Profit per Style");

      await trigger.press("Enter");
      await expect(selected).toHaveAttribute("aria-selected", "true");
      const focusedOption = await page.evaluate(() => ({
        tag: document.activeElement?.tagName,
        role: document.activeElement?.getAttribute("role"),
        text: document.activeElement?.textContent,
        activeDescendant: document.activeElement?.getAttribute("aria-activedescendant"),
      }));
      await info.attach("brand-same-choice-keyboard-target", {
        body: JSON.stringify(focusedOption),
        contentType: "application/json",
      });
      await page.keyboard.press("Enter");
      await expect(months).toHaveAttribute("aria-pressed", "true");
      await expect(styles).toHaveAttribute("aria-pressed", "false");
      await expect(trigger).toContainText("Markdown");
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(trigger).toBeFocused();
      await expect(plot).toHaveAttribute("aria-label", originalLabel!);
      expect(await bodySnapshot(root)).toEqual(before);
      await styles.press("Enter");
      await expect(styles).toHaveAttribute("aria-pressed", "true");
      await trigger.press("Enter");
      await expect(selected).toHaveAttribute("aria-selected", "true");
      await page.keyboard.press("Space");
      await expect(months).toHaveAttribute("aria-pressed", "true");
      await expect(styles).toHaveAttribute("aria-pressed", "false");
      await expect(trigger).toContainText("Markdown");
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(trigger).toBeFocused();
      await expect(plot).toHaveAttribute("aria-label", originalLabel!);
      expect(await bodySnapshot(root)).toEqual(before);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
      await page.screenshot({ path: info.outputPath("brand-same-choice-keyboard-restored.png") });
      expect(errors).toEqual([]);
    },
  );
}
