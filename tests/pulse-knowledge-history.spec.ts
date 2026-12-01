import { expect, test } from "@playwright/test";

for (const primitive of ["radix", "base"] as const) {
  test(`Pulse ${primitive} article links preserve presets, direct entry and browser history`, async ({
    page,
    context,
    baseURL,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const entry = new URL(primitive === "base" ? "./base/" : "./", baseURL);
    entry.searchParams.set("campaign", "help");
    const params = new URLSearchParams({
      preset: JSON.stringify({ primitive, style: "sera", mode: "light" }),
      article: "kb-refund",
    });
    const route = "/template-preview/pulse";
    entry.hash = `${route}?${params}`;
    await page.goto(entry.href);
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByRole("heading", { name: "How refunds are processed" })).toBeVisible();
    await sheet.getByRole("button", { name: "Copy link", exact: true }).click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(entry.href);
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);
    params.delete("article");
    entry.hash = `${route}?${params}`;
    await expect(page).toHaveURL(entry.href);

    const opener = page.getByRole("link", { name: "Rotating an API key without downtime" });
    const listUrl = entry.href;
    params.set("article", "kb-api-key-rotation");
    entry.hash = `${route}?${params}`;
    await expect(opener).toHaveAttribute("href", entry.href);
    await opener.press("Enter");
    await expect(page).toHaveURL(entry.href);
    await expect(sheet.getByRole("heading", { name: "Revoke the old key" })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(listUrl);
    await expect(sheet).toHaveCount(0);
    await page.goForward();
    await expect(page).toHaveURL(entry.href);
    await expect(sheet.getByRole("heading", { name: "Revoke the old key" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);
    await expect(page).toHaveURL(listUrl);
    await expect(page.locator("html")).toHaveAttribute("data-ui-style", "sera");
  });
}
