import { expect, test } from "@playwright/test";

for (const [foundation, root] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  test(`Merchant preferences ${foundation} retain session choices and reload only the landing page`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(root + "#/template-preview/merchant/settings/preferences");
    const landing = page.locator("#merchant-preferences-landing");
    const digest = page.locator("#merchant-preferences-digest");
    const briefing = page.getByRole("switch", { name: "Morning briefing", exact: true });
    await expect(digest).toHaveText("Weekday mornings");
    await landing.click();
    await page.getByRole("option", { name: "Forecast", exact: true }).click();
    await digest.click();
    await page.getByRole("option", { name: "Weekly summary", exact: true }).click();
    await briefing.click();
    await expect(briefing).not.toBeChecked();
    expect(
      await page.evaluate(() =>
        JSON.parse(localStorage.getItem("bricklane-merchant-preferences-v1")!),
      ),
    ).toEqual({ landingPage: "/plan/forecast" });

    const tabs = page.getByRole("navigation", { name: "Settings", exact: true });
    await tabs.getByRole("link", { name: "Profile", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Full name", exact: true })).toBeVisible();
    await tabs.getByRole("link", { name: "Preferences", exact: true }).click();
    await expect(digest).toHaveText("Weekly summary");
    await expect(briefing).not.toBeChecked();
    await page
      .getByRole("navigation", { name: "Planning", exact: true })
      .getByRole("link", { name: "Home", exact: true })
      .click();
    await expect(page.getByRole("group", { name: "Stock health", exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Settings", exact: true }).click();
    await tabs.getByRole("link", { name: "Preferences", exact: true }).click();
    await expect(digest).toHaveText("Weekly summary");
    await expect(briefing).not.toBeChecked();
    await page.reload();
    await expect(landing).toHaveText("Forecast");
    await expect(digest).toHaveText("Weekday mornings");
    await expect(briefing).toBeChecked();

    await page.evaluate(() => {
      localStorage.setItem(
        "bricklane-merchant-preferences-v1",
        JSON.stringify({
          landingPage: "/plan/sales-margin",
          digest: "Daily evenings",
          morningBriefing: false,
        }),
      );
    });
    await page.reload();
    await expect(landing).toHaveText("Sales & Margin");
    await expect(digest).toHaveText("Weekday mornings");
    await expect(briefing).toBeChecked();
    expect(errors).toEqual([]);
  });
}
