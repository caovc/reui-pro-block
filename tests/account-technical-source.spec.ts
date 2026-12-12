import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { strFromU8 } from "fflate";
import {
  captureOriginalArchive,
  expectRawBytes,
  fileBytes,
  readStarterBlockMetadata,
  sourceText,
  type SourceTarget,
} from "./fidelity-next-source.helpers";

const cases = [
  { id: "sheet-13", category: "sheet", name: "New Cron Job", module: "technical", width: 390 },
  {
    id: "profile-4",
    category: "profile",
    name: "Mailbox Accounts",
    module: "account",
    width: 1440,
  },
] as const;
const forms = "src/blocks/application/forms.tsx";

for (const primitive of ["radix", "base"] as const) {
  for (const { id, category, name, module, width } of cases) {
    test(`${id} ${primitive} opens, copies and downloads its panel implementation`, async ({
      page,
      context,
    }, info) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.setViewportSize({ width, height: 844 });
      const leaf = `src/blocks/application/${module}.tsx`;
      const preset = new URLSearchParams({ preset: JSON.stringify({ primitive, style: "sera" }) });
      const target: SourceTarget = {
        id,
        kind: "block",
        name,
        route: `${primitive === "base" ? "./base/" : "./"}#/block/application/${category}/${id}?${preset}`,
        defaultPath: leaf,
        selectedPath: leaf,
        requiredFiles: [leaf, forms],
      };
      await page.goto(target.route);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      const drawer = category === "sheet";
      const opener = drawer
        ? page.getByRole("button", { name: "View code", exact: true })
        : page.getByRole("tab", { name: "Code", exact: true });
      await opener.click();
      const panel = drawer
        ? page.getByRole("dialog")
        : page.getByRole("tabpanel", { name: "Code" });
      const choice = panel.getByRole("combobox", { name: "Source file", exact: true });
      await expect(choice).toHaveText(leaf);
      const code = panel.locator(".source-code");
      const expected = await fileBytes(leaf);
      await expect.poll(() => sourceText(code, target)).toBe(expected.toString());
      await code.getByRole("button", { name: "Copy", exact: true }).click();
      await expect
        .poll(() => page.evaluate(() => navigator.clipboard.readText()))
        .toBe(expected.toString());

      const pending = page.waitForEvent("download");
      await code.getByRole("button", { name: "Download source file", exact: true }).click();
      const downloaded = await pending;
      expect(downloaded.suggestedFilename()).toBe(basename(leaf));
      expectRawBytes(await readFile((await downloaded.path())!), expected, leaf);

      const { files } = await captureOriginalArchive(page, target, panel, info);
      for (const path of target.requiredFiles) {
        expectRawBytes(files[path]!, await fileBytes(path), path);
      }
      expect(readStarterBlockMetadata(strFromU8(files["src/Example.tsx"]!))).toMatchObject({
        id,
        category,
        name,
      });
    });
  }
}
