import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { expect, test } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";

const implementation = "src/blocks/commerce/marketing-contact-faq.tsx";
const contentFile = "src/blocks/commerce/marketing-faq-content.ts";

test.use({ actionTimeout: 5_000 });

for (const primitive of ["radix", "base"] as const) {
  for (const [surface, style, width] of [
    ["drawer", "sera", 390],
    ["tab", "nova", 1440],
  ] as const) {
    test(`${primitive} block source ${surface} finds files by name and preserves download bytes`, async ({
      page,
      context,
    }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.setViewportSize({ width, height: 844 });
      const query = new URLSearchParams({ preset: JSON.stringify({ primitive, style }) });
      const entry = primitive === "base" ? "./base/" : "./";
      await page.goto(`${entry}#/block/marketing/faq/faq-2?${query}`);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);

      const opener =
        surface === "drawer"
          ? page.getByRole("button", { name: "View code", exact: true })
          : page.getByRole("tab", { name: "Code", exact: true });
      await opener.click();
      const panel =
        surface === "drawer"
          ? page.getByRole("dialog")
          : page.getByRole("tabpanel", { name: "Code", exact: true });
      const code = panel.locator(".source-code");
      const selector = code.getByRole("combobox", { name: "Source file", exact: true });
      const list = page.getByRole("listbox");
      const options = list.getByRole("option");
      const search = page.getByRole("combobox", { name: "Find implementation file", exact: true });

      await expect(selector).toHaveText(implementation);
      await selector.press("Enter");
      await expect(list).toBeVisible();
      await expect(search).toBeFocused();
      await expect(search).toHaveValue("");
      await expect(options.first()).toHaveText(implementation);
      const initialCount = await options.count();
      expect(initialCount).toBeGreaterThan(100);

      await search.fill("unknown implementation path");
      await expect(page.getByText("No files found.", { exact: true })).toBeVisible();
      await expect(options).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(list).toHaveCount(0);
      await expect(selector).toBeFocused();
      await expect(panel).toBeVisible();

      await selector.click();
      await expect(search).toHaveValue("");
      await expect(options).toHaveCount(initialCount);
      await search.fill("FAQ-CONTENT.TS");
      await expect(options).toHaveCount(1);
      await expect(options.first()).toHaveText(contentFile);
      await search.press("ArrowDown");
      await search.press("Enter");
      await expect(list).toHaveCount(0);
      await expect(selector).toHaveAttribute("aria-expanded", "false");
      await expect(selector).toHaveText(contentFile);
      await expect(selector).toBeFocused();

      const expected = await readFile(contentFile, "utf8");
      const visibleSource = code.locator('[data-slot="code-block-line-content"]');
      await expect
        .poll(async () => (await visibleSource.allTextContents()).join("\n"))
        .toBe(expected);
      await code.getByRole("button", { name: "Copy", exact: true }).click();
      await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(expected);
      const pendingFile = page.waitForEvent("download");
      await code.getByRole("button", { name: "Download source file", exact: true }).click();
      const file = await pendingFile;
      expect(file.suggestedFilename()).toBe(basename(contentFile));
      expect(await readFile((await file.path())!, "utf8")).toBe(expected);

      const pendingStarter = page.waitForEvent("download");
      await panel.getByRole("button", { name: "Download starter", exact: true }).click();
      const starter = await pendingStarter;
      expect(starter.suggestedFilename()).toBe("faq-2.zip");
      const archivePath = info.outputPath("faq-2.zip");
      await starter.saveAs(archivePath);
      const files = unzipSync(await readFile(archivePath));
      expect(strFromU8(files[contentFile])).toBe(expected);
      expect(strFromU8(files[implementation])).toBe(await readFile(implementation, "utf8"));
      expect(JSON.parse(strFromU8(files["components.json"])).style).toBe(`${primitive}-${style}`);
      const notice = "src/components/reui/REUI-LICENSE.txt";
      expect(Buffer.from(files[notice])).toEqual(await readFile(notice));

      await selector.click();
      await expect(search).toHaveValue("");
      await list.getByRole("option", { name: implementation, exact: true }).click();
      await expect(list).toHaveCount(0);
      await expect(selector).toHaveText(implementation);
      await expect(selector).toBeFocused();
      await page.keyboard.press("Escape");
      if (surface === "drawer") {
        await expect(panel).toHaveCount(0);
        await expect(opener).toBeFocused();
      } else {
        await expect(panel).toBeVisible();
        await expect(selector).toBeFocused();
      }
      expect(errors).toEqual([]);
    });
  }
}
