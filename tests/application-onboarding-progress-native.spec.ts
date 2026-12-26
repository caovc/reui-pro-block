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
  test(`Onboarding 4 ${primitive} 320px fits every team-size checkmark inside the panel`, async ({
    page,
  }) => {
    await openSetup(page, primitive, 320, 4);
    await button(page, "Continue").click();
    await checkPanel(page, "Role");
    await button(page, "Continue").click();
    await checkPanel(page, "Source");
    await button(page, "Skip").click();
    await checkPanel(page, "Workspace");
    const panel = page.getByRole("tabpanel", { name: "Workspace", exact: true });
    const choices = panel.getByRole("button").and(panel.locator("[aria-pressed]"));
    await expect(choices).toHaveCount(8);
    for (const choice of await choices.all()) {
      await choice.click();
      await expect(choice).toHaveAttribute("aria-pressed", "true");
      await expect(panel.getByRole("button", { pressed: true })).toHaveCount(1);
      await checkPanel(page, "Workspace");
    }
  });

  for (const width of [390, 1440]) {
    test(
      "Onboarding 4 " +
        primitive +
        " " +
        width +
        "px blocks invalid steps and finishes the local workspace",
      async ({ page }) => {
        await openSetup(page, primitive, width, 4);
        await expect(tab(page, "Workspace")).toBeDisabled();
        const back = button(page, "Back to previous step");
        const next = button(page, "Continue");
        const skip = button(page, "Skip");
        await expect(back).toHaveCount(0);
        const name = field(page, "Full name");
        await name.fill(" ");
        await next.click();
        await expect(name).toBeFocused();
        await expect(name).toHaveAttribute("aria-invalid", "true");
        await name.fill("Taylor Moss");
        await next.click();
        await checkPanel(page, "Role");
        await expect(page.getByText("Step 2 of 6", { exact: true })).toBeVisible();
        await back.click();
        await expect(name).toHaveValue("Taylor Moss");
        await next.click();
        await next.click();
        await checkPanel(page, "Source");
        await skip.click();
        await checkPanel(page, "Workspace");
        await field(page, "Workspace name").fill("North Woods");
        const slug = field(page, "Workspace URL");
        await slug.fill("Bad slug");
        await skip.click();
        await expect(slug).toBeFocused();
        await slug.fill("north-woods");
        await button(page, "51-200").click();
        await next.click();
        await checkPanel(page, "Goals");
        await page.getByRole("checkbox", { name: "Product roadmaps" }).click();
        await page.getByRole("checkbox", { name: "Engineering sprints" }).click();
        await skip.click();
        await expect(page.getByText("Choose at least one goal.", { exact: true })).toBeVisible();
        await page.getByRole("checkbox", { name: "Just exploring" }).click();
        await next.click();
        await checkPanel(page, "Invite");
        const duplicate = field(page, "Invitee 2 email");
        const finish = button(page, "Create workspace");
        await duplicate.fill((await field(page, "Invitee 1 email").inputValue()).toUpperCase());
        await finish.click();
        await expect(duplicate).toBeFocused();
        await duplicate.fill("demo@example.com");
        await finish.click();
        await checkPanel(page, "Workspace ready");
        await expect(back).toHaveCount(0);
        await button(page, "Open North Woods").click();
        const ready = page.getByRole("tabpanel", { name: "Workspace ready" });
        await expect(ready).toContainText("Welcome, Taylor Moss.");
        await expect(ready).toContainText("51-200");
        await expect(ready).toContainText("Just exploring");
        await expect(ready).toContainText("2 local invitations. No emails were sent.");
        await button(page, "Start over").click();
        await checkPanel(page, "Profile");
        await expect(name).toHaveValue("Jordan Ellis");
      },
    );
  }
}
