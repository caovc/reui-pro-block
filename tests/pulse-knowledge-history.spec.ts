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
    await expect(page.getByRole("link", { name: "How refunds are processed" })).toBeFocused();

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
    await expect(opener).toBeFocused();
    await page.goForward();
    await expect(page).toHaveURL(entry.href);
    await expect(sheet.getByRole("heading", { name: "Revoke the old key" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);
    await expect(page).toHaveURL(listUrl);
    await expect(opener).toBeFocused();
    await expect(page.locator("html")).toHaveAttribute("data-ui-style", "sera");
  });

  test(`Pulse ${primitive} knowledge search announces changes and handles pasted whitespace`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    const path = primitive === "base" ? "./base/" : "./";
    const preset = encodeURIComponent(JSON.stringify({ primitive, style: "sera", mode: "light" }));
    await page.goto(`${path}#/template-preview/pulse?preset=${preset}&article=kb-refund`);
    const sheet = page.getByRole("dialog", { name: "Knowledge base / Billing" });
    await expect(sheet).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);

    const search = page.getByRole("textbox", { name: "Search knowledge articles" });
    const results = page.getByRole("region", { name: "Article categories" });
    const guideLinks = results.getByRole("link");
    const resultStatus = results.getByRole("status");
    await expect(guideLinks).toHaveCount(18);
    await search.fill("  REFUND  ");
    await expect(guideLinks).toHaveCount(1);
    await expect(guideLinks).toHaveText("How refunds are processed");
    await expect(resultStatus).toHaveText("1 article found.");

    await search.fill("no matching knowledge guide");
    await expect(guideLinks).toHaveCount(0);
    await expect(resultStatus).toHaveText("No articles match your search.");
    await expect(resultStatus).toBeInViewport();
    await expect(search).toBeFocused();

    await search.clear();
    await expect(guideLinks).toHaveCount(18);
    await expect(resultStatus).toHaveText("18 articles found.");
  });

  test(`Pulse ${primitive} closing a history article hidden by search returns to the search field`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const path = primitive === "base" ? "./base/" : "./";
    const preset = encodeURIComponent(JSON.stringify({ primitive, style: "sera", mode: "light" }));
    await page.goto(`${path}#/template-preview/pulse?preset=${preset}&article=kb-refund`);
    const sheet = page.getByRole("dialog", { name: "Knowledge base / Billing" });
    await expect(sheet).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);

    const opener = page.getByRole("link", { name: "How refunds are processed" });
    await opener.press("Enter");
    await expect(sheet).toBeVisible();
    await page.goBack();
    await expect(sheet).toHaveCount(0);
    const search = page.getByRole("textbox", { name: "Search knowledge articles" });
    await search.fill("card is declined");
    await expect(opener).toHaveCount(0);
    await page.getByRole("link", { name: "What to do when a card is declined" }).focus();
    await page.goForward();
    await expect(sheet.getByRole("heading", { name: "How refunds are processed" })).toBeVisible();
    await sheet.getByRole("button", { name: "Close", exact: true }).click();
    await expect(sheet).toHaveCount(0);
    await expect(search).toBeFocused();
    await expect(search).toHaveValue("card is declined");
  });
}
