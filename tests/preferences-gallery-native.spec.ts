import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "settings-13 " +
        primitive +
        " " +
        width +
        "px keeps app switches, buttons and detail dialogs synchronized",
      async ({ page }) => {
        await openPreference(page, primitive, width, "settings", 13);
        const view = page.locator('[data-preference="settings-13"]');
        const button = (name: string) => view.getByRole("button", { name, exact: true });
        const connection = (app: string) => view.getByRole("switch", { name: app + " connection" });
        await expect(view.getByRole("article")).toHaveCount(9);
        await expect(view.getByRole("switch", { checked: true })).toHaveCount(4);
        await expect(connection("Stripe")).not.toBeChecked();
        await button("Connect Stripe").click();
        await expect(connection("Stripe")).toBeChecked();
        await connection("Stripe").press("Space");
        await expect(button("Connect Stripe")).toBeVisible();
        await button("View Stripe details").press("Enter");
        const stripe = page.getByRole("dialog", { name: "Stripe integration" });
        await expect(stripe).toContainText("Invoice status and payout totals");
        await expect(stripe).toContainText("Disconnected");
        await page.keyboard.press("Escape");
        await expect(button("View Stripe details")).toBeFocused();
        await button("View Stripe details").click();
        await stripe.getByRole("button", { name: "Connect", exact: true }).click();
        await expect(button("Disconnect Stripe")).toBeVisible();
        await expect(connection("Stripe")).toBeChecked();
        await expect(connection("Slack")).toBeChecked();
        await button("Disconnect Slack").click();
        await expect(connection("Slack")).not.toBeChecked();
        await expect(connection("Stripe")).toBeChecked();
        await expect(view.getByRole("switch", { checked: true })).toHaveCount(4);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
