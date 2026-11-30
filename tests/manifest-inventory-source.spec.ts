import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { strFromU8, unzipSync } from "fflate";

for (const [foundation, mount] of [
  ["Radix", "/"],
  ["Base", "/base/"],
] as const) {
  test(`Manifest ${foundation} exports the stock ledger and its actual adjustment form`, async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(mount + "#/templates/manifest/inventory");
    await page.getByRole("button", { name: "View template source" }).click();
    const dialog = page.getByRole("dialog", { name: "Manifest source" });
    const picker = dialog.getByRole("combobox", { name: "Template source file" });
    const dir = "src/templates/business/";
    const names = [
      "manifest-inventory.tsx",
      "manifest-inventory-forms.tsx",
      "manifest-inventory-model.ts",
      "manifest-inventory.css",
    ];
    const download = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "Download project", exact: true }).click();
    const zip = unzipSync(await readFile((await (await download).path())!));
    for (const name of names) {
      const path = dir + name;
      expect(strFromU8(zip[path])).toBe(await readFile(path, "utf8"));
    }
    const forms = dir + names[1];
    await picker.click();
    await page.getByRole("option", { name: forms, exact: true }).click();
    const expected = strFromU8(zip[forms]);
    await expect.poll(() => dialog.locator(".template-source-code").textContent()).toBe(expected);
    await dialog.getByRole("button", { name: "Copy", exact: true }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(expected);
  });
}
