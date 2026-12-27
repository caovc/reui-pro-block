import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Notification Delivery " +
        primitive +
        " " +
        width +
        "px modes, local integrations, collapse and master switch",
      async ({ page }) => {
        await openPreference(page, primitive, width, "settings", 12);
        const action = (name: string) => page.getByRole("button", { name, exact: true });
        const toggle = (name: string) => page.getByRole("switch", { name, exact: true });
        const mode = (name: string) => page.getByRole("combobox", { name: name + " delivery" });
        await expect(page.getByRole("combobox")).toHaveCount(3);
        await mode("Email").click();
        await expect(page.getByRole("option")).toHaveCount(4);
        const mentions = page.getByRole("option", { name: "Mentions", exact: true });
        await expect(mentions).toHaveAccessibleDescription("Direct mentions only.");
        await mentions.click();
        await expect(mode("Email")).toBeFocused();
        await expect(mode("Email")).toHaveText("Mentions");
        await expect(mode("Inbox")).toHaveText("Default");
        await action("Send sample").press("Enter");
        await expect(
          page.getByRole("dialog", { name: "Email notification preview" }),
        ).toContainText("mentioned you");
        await action("Done").click();
        await expect(action("Send sample")).toBeFocused();
        await action("Enable notifications").click();
        await expect(page.getByText("Preview banner", { exact: true })).toBeVisible();
        await action("Disable notifications").click();
        await expect(page.getByText("Preview banner", { exact: true })).toHaveCount(0);
        await toggle("Smart notifications").press("Space");
        await action("Show example").click();
        await expect(
          page.getByRole("dialog", { name: "Mobile notification preview" }),
        ).not.toContainText("Delivery pauses");
        await action("Done").click();
        await action("Connect Slack").click();
        await action("Connect preview").click();
        await expect(action("Disconnect Slack")).toBeVisible();
        await expect(action("Connect Zoom")).toBeVisible();
        await action("Disconnect Slack").click();
        await action("Disconnect preview").click();
        await expect(action("Connect Slack")).toBeVisible();
        const edit = toggle("Follow work you edit");
        const master = toggle("Auto-follow active work");
        const detail = action("Toggle Auto-follow active work details");
        await expect(edit).not.toBeChecked();
        await edit.click();
        await expect(page.getByText("Created work, Edited work", { exact: true })).toBeVisible();
        await detail.click();
        await expect(edit).toBeHidden();
        await master.press("Space");
        await detail.press("Enter");
        await expect(edit).toBeDisabled();
        await expect(edit).toBeChecked();
        await expect(toggle("Follow work you create")).toBeDisabled();
        await expect(toggle("Follow work you comment on")).toBeDisabled();
        await master.click();
        await expect(edit).toBeEnabled();
        await expect(edit).toBeChecked();
        await expect(mode("Email")).toHaveText("Mentions");
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
