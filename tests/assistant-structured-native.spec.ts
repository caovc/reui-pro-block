import { expect, test, type Page } from "@playwright/test";
import { openAssistant } from "./application-assistant-helpers";

test.use({ actionTimeout: 5000 });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Structured answers rank cancellations and export the selected model " +
        primitive +
        " " +
        width +
        "px",
      async ({ page }) => {
        await openAssistant(page, primitive, width, 10);

        await expect(page.getByRole("heading", { name: "Good morning, Maya." })).toBeVisible();
        await page.getByRole("button", { name: /^Model,/ }).click();
        await page.getByRole("menuitemradio", { name: "Compass", exact: true }).click();
        await expect(button(page, "Model, Compass")).toBeVisible();
        await page.getByRole("button", { name: /^Rank 12,480/ }).click();
        const table = page.getByRole("table", { name: "Q3 cancellations" });
        await expect(table.getByRole("row")).toHaveCount(5);
        await expect(table.getByRole("row").nth(1).getByRole("cell")).toHaveText([
          "Starter",
          "6,120",
          "306",
          "5.0%",
        ]);
        await button(page, "This answer helped").click();
        await expect(button(page, "This answer helped")).toHaveAttribute("aria-pressed", "true");
        await button(page, "Add as task").click();
        await expect(page.getByText("Saved to this preview’s tasks.")).toBeVisible();
        await button(page, "Remove task").click();
        await expect(button(page, "Add as task")).toBeVisible();
        await button(page, "Chat options").click();
        const downloading = page.waitForEvent("download");
        await page.getByRole("menuitem", { name: "Export transcript" }).click();
        const file = await downloading;
        expect(file.suggestedFilename()).toBe("workspace-chat.txt");
        const data = await (await file.createReadStream()).toArray();
        const text = Buffer.concat(data).toString();
        expect(text).toContain("Compass");
        expect(text).toContain("306 of the 486 cancellations");
        await button(page, "Compare the 18 onboarding interviews").click();
        await expect(page.getByText("Getting started · 10", { exact: true })).toBeVisible();

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );

    test(
      "Structured answers filter history and respect excluded code " +
        primitive +
        " " +
        width +
        "px",
      async ({ page }) => {
        await openAssistant(page, primitive, width, 10);

        await button(page, "Chat history").click();
        const search = page.getByRole("textbox", { name: "Search chats" });
        await search.fill("Refund delivery");
        await expect(button(page, "Unpin Refund delivery errors")).toBeVisible();
        await expect(button(page, "Unpin Q3 cancellations by plan")).toHaveCount(0);
        await button(page, "Unpin Refund delivery errors").click();
        await expect(button(page, "Pin Refund delivery errors")).toBeVisible();
        await button(page, "Delete Refund delivery errors").click();
        await expect(page.getByText("No matching chats")).toBeVisible();
        await expect(button(page, "Undo")).toHaveCount(1);
        await page.keyboard.press("Escape");
        await expect(button(page, "Chat history")).toBeFocused();
        await button(page, "Undo").click();
        const source = button(page, "refund-handler.ts");
        await source.click();
        await expect(source).toHaveAttribute("aria-pressed", "false");
        const input = page.getByRole("textbox", { name: "Message Bricklane Chat" });
        await input.fill("Inspect the refund handler");
        await input.press("Enter");
        await expect(page.getByText(/Enable refund-handler\.ts to include/)).toBeVisible();
        await expect(page.locator("pre")).toHaveCount(0);
        await source.click();
        await expect(source).toHaveAttribute("aria-pressed", "true");
        await input.fill("Show the refund patch");
        await input.press("Enter");
        await expect(page.locator("pre").filter({ hasText: "labelRefund" }).first()).toContainText(
          "Awaiting details",
        );
        await button(page, "New chat").click();
        await expect(page.getByRole("heading", { name: "Good morning, Maya." })).toBeVisible();

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
