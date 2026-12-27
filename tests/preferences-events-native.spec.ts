import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "settings-6 " +
        primitive +
        " " +
        width +
        "px preserves independent channel choices through reconnect",
      async ({ page }) => {
        await openPreference(page, primitive, width, "settings", 6);
        const view = page.locator('[data-preference="settings-6"]');
        const button = (name: string) => view.getByRole("button", { name, exact: true });
        const channel = (name: string) => view.getByRole("switch", { name, exact: true });
        await expect(view.getByRole("article")).toHaveCount(4);
        await expect(view.getByRole("switch")).toHaveCount(4);
        await expect(channel("Messages")).toBeChecked();
        await expect(channel("Alerts")).toBeChecked();
        await expect(channel("Deploys")).toBeChecked();
        await expect(channel("Errors")).not.toBeChecked();
        await channel("Messages").press("Space");
        await button("Disconnect Slack").click();
        await expect(channel("Messages")).toHaveCount(0);
        await expect(channel("Deploys")).toBeChecked();
        await button("Connect Slack").press("Enter");
        await expect(channel("Messages")).not.toBeChecked();
        await expect(channel("Alerts")).toBeChecked();
        await button("Connect n8n").click();
        await expect(channel("Workflow runs")).toBeChecked();
        await expect(channel("Failure alerts")).toBeChecked();
        await button("Connect Stripe").click();
        await expect(view.getByRole("switch")).toHaveCount(8);
        await expect(channel("Renewal events")).toBeChecked();
        await expect(channel("Failed payments")).not.toBeChecked();
        await view.getByText("Failed payments", { exact: true }).click();
        await expect(channel("Failed payments")).toBeChecked();
        await button("Disconnect Stripe").click();
        await expect(channel("Failed payments")).toHaveCount(0);
        await button("Connect Stripe").click();
        await expect(channel("Failed payments")).toBeChecked();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
