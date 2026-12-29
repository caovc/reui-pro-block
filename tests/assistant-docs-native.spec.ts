import { expect, test, type Page } from "@playwright/test";
import { openAssistant } from "./application-assistant-helpers";

test.use({ actionTimeout: 5000 });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Docs assistant opens cited articles, follows related topics and restores the opener " +
        primitive +
        " " +
        width +
        "px",
      async ({ page }) => {
        await openAssistant(page, primitive, width, 12);

        const assistant = page.getByRole(width < 768 ? "dialog" : "complementary", {
          name: "Ask AI",
          exact: true,
        });
        await expect(assistant).toBeVisible();
        const box = await assistant.boundingBox();
        expect(box?.width).toBeCloseTo(width < 768 ? width * 0.75 : 416, 0);
        const reading = button(page, "Read 6 articles, used 4");
        await reading.click();
        await expect(page.getByRole("button", { name: /^Used\. / })).toHaveCount(4);
        await expect(page.getByRole("button", { name: /^Skipped\. / })).toHaveCount(2);
        const used = button(page, "Used. Delivery attempts and retry intervals, Webhooks");
        await used.click();
        const article = page.getByRole("dialog", {
          name: "Delivery attempts and retry intervals",
          exact: true,
        });
        await expect(article).toContainText("a timeout after ten seconds");
        await page.keyboard.press("Escape");
        await expect(article).toBeHidden();
        await expect(used).toBeFocused();
        await reading.click();
        await button(page, "How long does the backoff run?").click();
        await expect(
          page.getByText(/increases the wait between attempts for up to 24 hours/),
        ).toBeVisible();
        await expect(button(page, "Read 6 articles, used 2")).toBeVisible();
        await button(page, "Hide the assistant").click();
        await expect(assistant).toBeHidden();
        await expect(button(page, "Ask AI")).toBeFocused();
        await button(page, "Ask AI").press("Enter");
        await expect(button(page, "Read 6 articles, used 2")).toBeVisible();

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );

    test(
      "Docs feedback remains a local draft and a fresh question obeys the composer limit " +
        primitive +
        " " +
        width +
        "px",
      async ({ page }) => {
        await openAssistant(page, primitive, width, 12);

        await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
        await button(page, "This answer missed").click();
        await button(page, "Contact Support").click();
        const support = page.getByRole("dialog", { name: "Contact Support", exact: true });
        const question = support.getByRole("textbox", { name: "Question for support" });
        await expect(question).toHaveValue("Why do my webhook deliveries keep retrying?");
        await question.fill("  ");
        await expect(button(page, "Save draft")).toBeDisabled();
        await question.fill("Please check the last local delivery.");
        await button(page, "Save draft").click();
        await expect(support.getByRole("status")).toHaveText("Draft saved locally");
        await page.keyboard.press("Escape");
        await expect(support).toBeHidden();
        await expect(button(page, "Contact Support")).toBeFocused();
        await button(page, "Assistant settings").click();
        await page.getByRole("menuitem", { name: "Copy transcript" }).click();
        await expect
          .poll(() => page.evaluate(() => navigator.clipboard.readText()))
          .toContain("Why do my webhook deliveries keep retrying?");
        expect(await page.evaluate(() => navigator.clipboard.readText())).not.toContain(
          "Please check the last local delivery.",
        );
        await button(page, "New question").click();
        const input = page.getByRole("textbox", { name: "Ask about Bricklane" });
        await input.fill("q".repeat(1005));
        await expect(input).toHaveValue("q".repeat(1000));
        await input.fill("How can I replay an event?");
        await button(page, "Send question").click();
        await expect(page.getByText(/A replay sends another copy/)).toBeVisible();
        await expect(button(page, "Read 6 articles, used 3")).toBeVisible();

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
