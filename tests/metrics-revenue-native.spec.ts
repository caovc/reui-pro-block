import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { openMetric } from "./application-metrics-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "Total revenue " +
        primitive +
        " " +
        width +
        "px edits, exports, pins, removes and restores the card",
      async ({ page }) => {
        await openMetric(page, primitive, width, 10);
        const card = page.locator('[data-metric="stats-10"]');
        const trigger = card.getByRole("button", { name: / actions$/ });
        const action = (name: string) => page.getByRole("menuitem", { name, exact: true });
        const heading = card.getByRole("heading");
        await expect(heading).toHaveText("Total Revenue");
        await expect(card.locator("strong")).toHaveText("$ 1,184,400");
        await expect(card).toContainText("-12.3%");
        await expect(card.getByRole("listitem")).toHaveCount(2);
        await expect(card.getByRole("listitem").first()).toContainText("$336");
        await expect(card.getByRole("listitem").last()).toContainText("47");
        await trigger.press("Enter");
        await expect(page.getByRole("menuitem")).toHaveText([
          "Settings",
          "Export Data",
          "Pin to Dashboard",
          "Remove",
        ]);
        await action("Settings").click();
        const settings = page.getByRole("dialog", { name: "Settings" });
        const input = settings.getByRole("textbox", { name: "Card name" });
        const save = settings.getByRole("button", { name: "Save changes" });
        await input.fill(" ");
        await expect(save).toBeDisabled();
        await expect(settings.getByRole("alert")).toHaveText("Enter a card name.");
        await input.fill("=Quarter revenue");
        await settings.getByRole("switch", { name: "Show trends" }).click();
        await save.click();
        await expect(heading).toHaveText("=Quarter revenue");
        await expect(card).not.toContainText("decreased from last quarter");
        await expect(trigger).toBeFocused();
        await trigger.click();
        const downloaded = page.waitForEvent("download");
        await action("Export Data").click();
        const file = await downloaded;
        expect(file.suggestedFilename()).toBe("revenue.csv");
        const csv = await readFile((await file.path())!, "utf8");
        expect(csv).toContain(
          '"Metric","Currency","Revenue","Previous quarter","Avg. Subscription Value","Enterprise Clients"',
        );
        expect(csv).toContain('"\'=Quarter revenue","USD","1184400","1350000","336","47"');
        await trigger.click();
        await action("Pin to Dashboard").click();
        const pin = card.getByRole("img", { name: "Pinned to dashboard" });
        await expect(pin).toBeVisible();
        await trigger.click();
        await action("Remove").click();
        const remove = page.getByRole("dialog", { name: "Remove =Quarter revenue?" });
        await expect(remove).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(remove).toBeHidden();
        await expect(trigger).toBeFocused();
        await trigger.click();
        await action("Remove").click();
        await remove.getByRole("button", { name: "Remove", exact: true }).click();
        await expect(heading).toHaveCount(0);
        const restore = card.getByRole("button", { name: "Restore =Quarter revenue" });
        await expect(restore).toBeVisible();
        await restore.press("Enter");
        await expect(heading).toHaveText("=Quarter revenue");
        await expect(pin).toBeVisible();
        await expect(card).not.toContainText("decreased from last quarter");
        await trigger.click();
        await action("Unpin from Dashboard").click();
        await expect(pin).toHaveCount(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
