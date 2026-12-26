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
  for (const width of [320, 390, 1440]) {
    test(
      "Onboarding 5 " +
        primitive +
        " " +
        width +
        "px resumes a draft and validates earlier steps reached by dots",
      async ({ page }) => {
        await openSetup(page, primitive, width, 5);
        const dialog = page.getByRole("dialog");
        const launch = button(page, "Launch onboarding");
        const next = button(page, "Continue");
        const name = field(page, "Full name");
        await expect(dialog).toHaveAccessibleName("Set up your profile");
        await expect(next).toBeInViewport();
        await expect(tab(page, "Invite")).toBeEnabled();
        await expect(button(page, "Skip")).toHaveCount(0);
        await name.fill("Taylor Moss");
        await name.press("Escape");
        await expect(dialog).toHaveCount(0);
        await expect(launch).toBeFocused();
        await launch.press("Enter");
        await expect(name).toHaveValue("Taylor Moss");
        await next.click();
        await checkPanel(page, "Role");
        await button(page, "Back").click();
        await checkPanel(page, "Profile");
        await name.clear();
        await tab(page, "Invite").click();
        await checkPanel(page, "Invite");
        const finish = button(page, "Create workspace");
        await expect(finish).toBeInViewport();
        await finish.click();
        await checkPanel(page, "Profile");
        await expect(name).toBeFocused();
        await name.fill("Taylor Moss");
        await tab(page, "Invite").press("Enter");
        await checkPanel(page, "Invite");
        await button(page, "Add another").click();
        const extra = field(page, "Invitee 3 email");
        await expect(extra).toBeFocused();
        await extra.fill("demo@example.com");
        await expect(finish).toBeInViewport();
        expect(await dialog.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
        await finish.click();
        await checkPanel(page, "Workspace ready");
        await button(page, "Open Birch Studio").click();
        await expect(dialog).toHaveCount(0);
        await expect(launch).toBeFocused();
        await expect(page.getByText(/Birch Studio is ready in this preview/)).toBeVisible();
        await launch.click();
        await checkPanel(page, "Profile");
        await expect(name).toHaveValue("Jordan Ellis");
      },
    );
  }
}
