import { expect, test } from "@playwright/test";
import {
  button,
  checkPanel,
  field,
  openSetup,
  tab,
} from "./application-onboarding-sidebar-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  test(
    "Onboarding 1 " + primitive + " keeps the inbox in sync with account and workspace edits",
    async ({ page }) => {
      await openSetup(page, primitive, 1440, 1);
      const next = button(page, "Continue");
      const inbox = page.getByRole("region", { name: "Inbox preview" });
      await field(page, "Full name").fill("Robin Finch");
      await expect(inbox.getByText("Robin Finch")).toBeVisible();
      await next.click();
      await page.getByRole("radio", { name: "Designer", exact: true }).click();
      await expect(inbox.getByText("Designer", { exact: true })).toBeVisible();
      await next.click();
      await button(page, "Podcast").click();
      await expect(button(page, "Podcast")).toHaveAttribute("aria-pressed", "true");
      await next.click();
      await field(page, "Workspace name").fill("Finch Office");
      await button(page, "51-200").click();
      await expect(inbox.getByLabel("Workspace initial")).toHaveText("F", { ignoreCase: true });
      await expect(inbox.getByText("51-200")).toBeVisible();
      await button(page, "Back to previous step").click();
      await expect(button(page, "Podcast")).toHaveAttribute("aria-pressed", "true");
      await button(page, "Privacy Policy").click();
      await expect(page.getByRole("dialog", { name: "Privacy Policy" })).toBeVisible();
      await page.keyboard.press("Escape");
      await button(page, "Sign out").click();
      await button(page, "End preview").click();
      await button(page, "Start again").click();
      await expect(field(page, "Full name")).toHaveValue("Jordan Ellis");
    },
  );
  test(
    "Onboarding 1 " + primitive + " 320px preserves the chosen photo and timezone across steps",
    async ({ page }) => {
      await openSetup(page, primitive, 320, 1);
      await expect(page.getByRole("region", { name: "Inbox preview" })).toHaveCount(0);
      const panel = page.getByRole("tabpanel", { name: "Profile" });
      await panel.locator("input[type=file]").setInputFiles({
        name: "avatar.png",
        mimeType: "image/png",
        buffer: Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
          "base64",
        ),
      });
      const avatar = panel.getByRole("img", { name: "Avatar" });
      await expect(avatar).toHaveJSProperty("naturalWidth", 1);
      const timezone = page.getByRole("combobox", { name: "Timezone" });
      await timezone.fill("Shanghai");
      await page.getByRole("option", { name: "Shanghai", exact: true }).click();
      await button(page, "Continue").click();
      await button(page, "Back to previous step").click();
      await expect(timezone).toHaveValue("Shanghai");
      await expect(avatar).toHaveJSProperty("naturalWidth", 1);
      await button(page, "Remove").click();
      await expect(avatar).toHaveCount(0);
      await checkPanel(page, "Profile");
    },
  );
  for (const width of [390, 1440]) {
    test(
      "Onboarding 7 " + primitive + " " + width + "px supports slide navigation and optional steps",
      async ({ page }) => {
        await openSetup(page, primitive, width, 7);
        await expect(button(page, "Upload photo")).toHaveCount(0);
        const rail = page.getByRole("region", { name: "Workspace previews" });
        await expect(rail).toBeVisible();
        if (width === 390) await expect(button(page, "Play previews")).toBeVisible();
        await button(page, "Show Planning").click();
        await expect(button(page, "Show Planning")).toHaveAttribute("aria-pressed", "true");
        await expect(rail.getByText("Weekly plan")).toBeVisible();
        await button(page, "Show People").click();
        await expect(button(page, "Show People")).toHaveAttribute("aria-pressed", "true");
        await expect(rail.getByText(/Team directory/)).toBeVisible();
        await button(page, "Continue").click();
        await button(page, "Continue").click();
        await checkPanel(page, "Source");
        await expect(page.getByText("Optional", { exact: true })).toBeVisible();
        await button(page, "Skip").click();
        await button(page, "Continue").click();
        await button(page, "Continue").click();
        await checkPanel(page, "Invite");
        await expect(page.getByText("Optional", { exact: true })).toBeVisible();
        await button(page, "Create workspace").click();
        await checkPanel(page, "Workspace ready");
      },
    );
  }
  for (const width of [320, 1440]) {
    test(
      "Onboarding 9 " +
        primitive +
        " " +
        width +
        "px completes the marketing signup with a local preview",
      async ({ page }) => {
        await openSetup(page, primitive, width, 9);
        await expect(
          page.getByRole("heading", { name: "A place for your team’s first project." }),
        ).toBeVisible();
        const next = button(page, "Next step");
        await expect(tab(page, "Goals")).toBeDisabled();
        await field(page, "Full name").fill("Clara Fox");
        await next.click();
        await next.click();
        await button(page, "Skip").click();
        await checkPanel(page, "Workspace");
        await field(page, "Workspace name").fill("Red Leaf");
        await field(page, "Workspace URL").fill("red-leaf");
        await next.click();
        await next.click();
        await checkPanel(page, "Invite");
        const extra = field(page, "Invitee 3 email");
        await button(page, "Add another").click();
        await extra.fill("clara@example.org");
        await page.getByRole("combobox", { name: "Invitee 3 role" }).click();
        await page.getByRole("option", { name: "Viewer" }).click();
        await button(page, "Create workspace").click();
        await checkPanel(page, "Workspace ready");
        await button(page, "Open Red Leaf").click();
        await expect(page.getByText("Welcome, Clara Fox.")).toBeVisible();
        await expect(page.getByText("3 local invitations. No emails were sent.")).toBeVisible();
      },
    );
  }
}
