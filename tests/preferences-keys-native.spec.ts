import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Developer API Keys " +
        primitive +
        " " +
        width +
        "px examples, create, roll, revoke, delete and undo",
      async ({ page }) => {
        await openPreference(page, primitive, width, "profile", 10);
        const action = (name: string) => page.getByRole("button", { name, exact: true });
        const table = page.getByRole("table", { name: "API Keys" });
        const menu = async (name: string, entry: string) => {
          await action("Actions for " + name).click();
          await page.getByRole("menuitem", { name: entry, exact: true }).click();
        };
        await expect(table.getByRole("row")).toHaveCount(6);
        await expect(action("Copy Legacy Mobile key")).toHaveCount(0);
        await expect(table.getByRole("columnheader")).toHaveCount(width < 640 ? 3 : 6);
        if (width === 1440) {
          await action("Domains for Web Checkout").hover();
          await expect(page.getByText("shop.birch.example", { exact: true })).toBeVisible();
        }
        await action("Copy Production Server key").click();
        await expect(
          page
            .getByRole("status")
            .filter({ hasText: /Copied the demo value|Copy the demo value manually/ }),
        ).toBeVisible();
        await expect(page.getByText("track-checkout.ts", { exact: true })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
        await action("Sample language, TypeScript").click();
        await expect(page.getByRole("menuitemradio")).toHaveCount(5);
        await page.getByRole("menuitemradio", { name: "Python", exact: true }).click();
        await expect(page.getByText("track-checkout.py", { exact: true })).toBeVisible();
        await page.getByRole("tab", { name: "Metrics" }).click();
        await expect(page.getByText("read-metrics.py", { exact: true })).toBeVisible();
        await page.getByRole("tab", { name: "Webhooks" }).click();
        await expect(page.getByText("list-webhooks.py", { exact: true })).toBeVisible();
        await expect(page.getByRole("tab", { name: "Webhooks" })).toBeInViewport({ ratio: 0.99 });
        await action("Copy code").click();
        await expect(
          page
            .getByRole("status")
            .filter({ hasText: /Copied list-webhooks.py|Select the example/ }),
        ).toBeVisible();
        await action("New Key").press("Enter");
        const input = page.getByRole("textbox", { name: "Name", exact: true });
        await input.fill("Web Checkout");
        await action("Create Key").click();
        await expect(input).toHaveAttribute("aria-invalid", "true");
        await input.fill("Billing Worker");
        await page.getByRole("radio", { name: "Publishable", exact: true }).click();
        await action("Create Key").click();
        await expect(table.getByRole("row")).toHaveCount(7);
        const worker = table.getByRole("row").filter({ hasText: "Billing Worker" });
        const preview = worker.locator("code");
        const old = await preview.innerText();
        await menu("Billing Worker", "Roll Key");
        await expect(page.getByRole("alertdialog", { name: "Roll Key?" })).toBeVisible();
        await action("Roll Key").click();
        await expect.poll(() => preview.innerText()).not.toBe(old);
        await menu("Billing Worker", "Revoke Key");
        await action("Cancel").press("Enter");
        await expect(action("Copy Billing Worker key")).toBeVisible();
        await menu("Billing Worker", "Revoke Key");
        await action("Revoke Key").click();
        await expect(worker).toContainText("Revoked today");
        await expect(action("Copy Billing Worker key")).toHaveCount(0);
        await menu("Billing Worker", "Delete Key");
        await action("Delete Key").click();
        await expect(worker).toHaveCount(0);
        await page
          .locator("[data-sonner-toast]")
          .filter({ hasText: "Billing Worker deleted." })
          .getByRole("button", { name: "Undo", exact: true })
          .click();
        await expect(worker).toContainText("Revoked today");
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
