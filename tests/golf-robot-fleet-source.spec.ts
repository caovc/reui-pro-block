import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { unzipSync } from "fflate";
import { expectRawBytes } from "./fidelity-next-source.helpers";

const prefix = "src/templates/workflow/golf-robot-fleet";
for (const [foundation, mount] of [
  ["Radix", "/"],
  ["Base", "/base/"],
] as const) {
  test(`Golf Robot Fleet ${foundation} exports its club pages and original course artwork`, async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(mount + "#/templates/golf-robot-fleet/shop");
    await page.getByRole("button", { name: "View template source", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Golf Robot Fleet source", exact: true });
    const choice = dialog.getByRole("combobox", { name: "Template source file" });
    await expect(choice).toHaveText(prefix + ".tsx");
    const pending = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "Download project", exact: true }).click();
    const file = await pending;
    expect(file.suggestedFilename()).toBe("golf-robot-fleet-template.zip");
    const zip = unzipSync(await readFile((await file.path())!));
    const shop = prefix + "-club-shop.tsx";
    for (const path of [
      shop,
      prefix + "-club-members.tsx",
      prefix + "-operations-requests.tsx",
      prefix + "-admin-events.tsx",
      prefix + "-course.webp",
      "THIRD_PARTY_NOTICES.md",
    ]) {
      expect(zip[path], path).toBeDefined();
      expectRawBytes(zip[path]!, await readFile(path), path);
    }
    await choice.click();
    await page.getByRole("option", { name: shop, exact: true }).click();
    const expected = await readFile(shop, "utf8");
    await expect.poll(() => dialog.locator(".template-source-code").textContent()).toBe(expected);
    await dialog.getByRole("button", { name: "Copy", exact: true }).click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(expected);
  });
}
