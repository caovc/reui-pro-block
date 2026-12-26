import { expect, test } from "@playwright/test";
import {
  button,
  checkPanel,
  field,
  openSetup,
  progress,
  tab,
} from "./application-onboarding-sidebar-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    for (const id of [2, 3] as const) {
      test(
        "Onboarding " +
          id +
          " " +
          primitive +
          " " +
          width +
          "px keeps sidebar edits and supports keyboard navigation",
        async ({ page }) => {
          await openSetup(page, primitive, width, id);
          await expect(progress(page)).toHaveAttribute(
            "aria-orientation",
            width === 1440 ? "vertical" : "horizontal",
          );
          await expect(tab(page, "Invite")).toBeDisabled();
          await expect(field(page, "Job title")).toHaveValue("Product Lead");
          const art = page.locator(
            id === 2 ? 'canvas[data-art="wave"]' : 'canvas[data-art="globe"]',
          );
          await expect(art).toHaveAttribute("aria-hidden", "true");
          await expect(art).toBeVisible();
          if (id === 3) {
            const terms = button(page, "Terms of Service");
            await terms.click();
            await expect(page.getByRole("dialog", { name: "Terms of Service" })).toBeVisible();
            await page.keyboard.press("Escape");
            await expect(terms).toBeFocused();
            await button(page, "Help Center").click();
            await expect(page.getByRole("dialog", { name: "Help Center" })).toBeVisible();
            await button(page, "Return to setup").click();
            await expect(page.getByRole("dialog")).toHaveCount(0);
          }
          const name = field(page, "Full name");
          await name.fill("Taylor Moss");
          await name.press("Enter");
          await checkPanel(page, "Role");
          const designer = page.getByRole("radio", { name: "Designer", exact: true });
          await designer.click();
          await expect(designer).toBeChecked();
          await tab(page, "Profile").press("Enter");
          await checkPanel(page, "Profile");
          await expect(name).toHaveValue("Taylor Moss");
          await button(page, "Continue").click();
          await expect(designer).toBeChecked();
          await button(page, "Continue").click();
          await checkPanel(page, "Source");
          await button(page, "Google").click();
          await expect(button(page, "Google")).toHaveAttribute("aria-pressed", "true");
          await button(page, "Back").click();
          await checkPanel(page, "Role");
          await button(page, "Continue").click();
          await expect(button(page, "Google")).toHaveAttribute("aria-pressed", "true");
          for (const next of ["Workspace", "Goals", "Invite"]) {
            await button(page, "Continue").click();
            await checkPanel(page, next);
          }
          await button(page, "Create workspace").click();
          await checkPanel(page, "Workspace ready");
          await button(page, "Review setup").click();
          await checkPanel(page, "Profile");
          await expect(name).toHaveValue("Taylor Moss");
        },
      );
    }
  }
}
