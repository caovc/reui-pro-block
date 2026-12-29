import { expect, test, type Page } from "@playwright/test";
import { openAssistant } from "./application-assistant-helpers";

test.use({ actionTimeout: 5000 });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Run receipts show queue metrics, a code preview and their selected inputs " +
        primitive +
        " " +
        width +
        "px",
      async ({ page }) => {
        await openAssistant(page, primitive, width, 11);

        await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
        const trace = page.getByRole("list", { name: "Run trace" });
        await expect(trace.getByRole("listitem")).toHaveCount(3);
        await expect(trace).toContainText("Waiting for a receipt total");
        await expect(page.locator("dd")).toHaveText(["41", "6 of 50", "2h 14m"]);
        await page.getByRole("button", { name: /^Model,/ }).click();
        await page.getByRole("menuitemradio", { name: /^Iris Pro/ }).click();
        await expect(button(page, "Model, Iris Pro")).toBeVisible();
        await button(page, "Show the patch").click();
        const code = page.locator("pre").filter({ hasText: "labelRefund" }).first();
        await expect(code).toContainText("Awaiting details");
        await expect(page.getByText("1.4s · 640 tokens")).toBeVisible();
        await button(page, "Copy reply").last().click();
        await expect
          .poll(() => page.evaluate(() => navigator.clipboard.readText()))
          .toContain("formatTotal(receipt.total)");
        const vote = button(page, "Helpful").last();
        await vote.click();
        await expect(vote).toHaveAttribute("aria-pressed", "true");
        await button(page, "Not helpful").last().click();
        await expect(vote).toHaveAttribute("aria-pressed", "false");
        await button(page, "delivery_events").click();
        await button(page, "Replay one event").click();
        await expect(page.getByText(/Enable delivery_events to include/)).toBeVisible();
        await expect(trace).toHaveCount(1);

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );

    test(
      "Receipt settings hide traces, restore a cleared thread and attach filenames only " +
        primitive +
        " " +
        width +
        "px",
      async ({ page }) => {
        await openAssistant(page, primitive, width, 11);

        const favorite = button(page, "Favorite thread");
        await favorite.click();
        await expect(favorite).toHaveAttribute("aria-pressed", "true");
        const menu = button(page, "Conversation settings");
        await menu.click();
        await page.getByRole("menuitemcheckbox", { name: "Run details" }).click();
        await expect(page.getByRole("list", { name: "Run trace" })).toHaveCount(0);
        await expect(page.getByText("2.6s · 1,315 tokens")).toHaveCount(0);
        await expect(page.getByText("6 of 50", { exact: true })).toBeVisible();
        if (await page.getByRole("menu").isVisible()) await page.keyboard.press("Escape");
        await menu.click();
        await page.getByRole("menuitem", { name: "Clear conversation" }).click();
        await expect(page.locator("dd")).toHaveCount(0);
        await button(page, "Undo").click();
        await expect(page.locator("dd")).toHaveText(["41", "6 of 50", "2h 14m"]);
        const choose = page.waitForEvent("filechooser");
        await button(page, "Attach a file").click();
        await (
          await choose
        ).setFiles({
          name: "incident.txt",
          mimeType: "text/plain",
          buffer: Buffer.from("LOCAL_FILE_SENTINEL"),
        });
        const input = page.getByRole("textbox", { name: "Message Beacon" });
        await expect(input).toHaveValue("[Filename only · incident.txt]");
        await input.press("Enter");
        await expect(
          page.getByText("[Filename only · incident.txt]", { exact: true }),
        ).toBeVisible();
        await expect(button(page, "Copy reply")).toHaveCount(3);
        await expect(page.locator("body")).not.toContainText("LOCAL_FILE_SENTINEL");

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
