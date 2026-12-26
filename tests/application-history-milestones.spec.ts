import { expect, test } from "@playwright/test";
import { button, dialog, fitsPage, items, openHistory } from "./application-history-helpers";

test.use({ actionTimeout: 5000 });

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 1440] as const) {
    test(
      "Activation " +
        primitive +
        " " +
        width +
        "px" +
        " independently opens milestone frames and participant overflow",
      async ({ page }) => {
        await openHistory(page, primitive, width, 1, 3);
        const contract = button(page, "Toggle Contract Signed details");
        const active = button(page, "Toggle Workspace Provisioning details");
        const launch = button(page, "Toggle Launch Readiness details");
        await expect(active).toHaveAttribute("aria-expanded", "true");
        await expect(contract).toHaveAttribute("aria-expanded", "false");
        await expect(launch).toHaveAttribute("aria-expanded", "false");
        await expect(items(page).nth(1)).toHaveAttribute("aria-current", "step");
        await expect(page.locator("[data-slot=spinner]")).toBeVisible();
        const more = button(page, "2 more: Mara Reed, Tess Avery");
        await more.click();
        await expect(dialog(page, "Other participants")).toContainText("Tess Avery");
        await page.keyboard.press("Escape");
        await expect(more).toBeFocused();
        await contract.press("Enter");
        await expect(page.getByText("Subscription Agreement")).toBeVisible();
        await launch.press("Space");
        await expect(page.getByText("Admin Kickoff")).toBeVisible();
        await expect(page.getByText("Admin Group Mapping")).toBeVisible();
        await active.click();
        await expect(page.getByText("Admin Group Mapping")).toBeHidden();
        await fitsPage(page);
      },
    );
  }

  for (const width of [390, 1440] as const) {
    test(
      "Account rollout " +
        primitive +
        " " +
        width +
        "px" +
        " previews and exports sample attachments",
      async ({ page }) => {
        await openHistory(page, primitive, width, 2, 4);
        await expect(page.getByRole("img", { name: "4.8 out of 5" })).toBeVisible();
        const file = page.getByRole("button", { name: /^SSO-map.csv/ });
        await file.press("Enter");
        await expect(dialog(page, "SSO-map.csv")).toContainText("Operations,Admin,Passed");
        await page.keyboard.press("Escape");
        await expect(file).toBeFocused();
        const download = page.waitForEvent("download");
        await button(page, "Download Handoff.pdf").click();
        const saved = await download;
        expect(saved.suggestedFilename()).toBe("Handoff.pdf");
        expect(await saved.failure()).toBeNull();
        await expect(
          page.getByRole("heading", { name: /Production Customer Records/ }),
        ).toBeVisible();
        await fitsPage(page);
      },
    );
  }

  for (const width of [1440, 390] as const) {
    test(
      "Release changelog " +
        primitive +
        " " +
        width +
        "px" +
        " shifts the date rail above the release on narrow screens",
      async ({ page }) => {
        await openHistory(page, primitive, width, 5, 4);
        await expect(page.getByRole("heading", { name: "Release Changelog" })).toBeVisible();
        await expect(page.getByRole("time")).toHaveCount(4);
        await expect(page.getByText("Improved", { exact: true })).toHaveCount(2);
        const first = items(page).first();
        const date = first.locator("time");
        const title = first.getByRole("heading");
        await expect(date).toHaveAttribute("datetime", "2025-05");
        if (width === 390) {
          const narrow = await date.boundingBox();
          expect(narrow!.y + narrow!.height).toBeLessThanOrEqual((await title.boundingBox())!.y);
          await page.setViewportSize({ width: 1440, height: 1000 });
        }
        const desktop = await date.boundingBox();
        expect(desktop!.x + desktop!.width).toBeLessThan((await title.boundingBox())!.x);
        await page.setViewportSize({ width: 320, height: 680 });
        const mobile = await date.boundingBox();
        expect(mobile!.y + mobile!.height).toBeLessThanOrEqual((await title.boundingBox())!.y);
        await fitsPage(page);
      },
    );
  }

  for (const width of [320, 1440] as const) {
    test(
      "Approval workflow " +
        primitive +
        " " +
        width +
        "px" +
        " gates edits, queues the saved reply and completes the audit",
      async ({ page }) => {
        await openHistory(page, primitive, width, 6, 8);
        const rail = page.getByRole("region", { name: "Approval phases" });
        expect(await rail.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeGreaterThan(
          1000,
        );
        await rail.press("End");
        await expect(button(page, "Inspect")).toBeFocused();
        await button(page, "Inspect").press("Enter");
        await expect(dialog(page, "Ops Review")).toContainText("Finish Approval");
        await expect(button(page, "Complete review")).toHaveCount(0);
        await page.keyboard.press("Escape");
        await expect(button(page, "Inspect")).toBeFocused();
        await page.keyboard.press("Home");
        await expect(button(page, "Open")).toBeFocused();
        await page.keyboard.press("ArrowRight");
        await expect(button(page, "Review")).toBeFocused();
        await button(page, "Review").press("Enter");
        await expect(dialog(page, "Records Matched")).toContainText("BR-042,true");
        await button(page, "Done").click();
        await button(page, "Approve").click();
        await button(page, "Confirm approval").click();
        await expect(items(page).nth(4)).toHaveAttribute("aria-current", "step");
        await button(page, "Edit").click();
        const field = page.getByRole("textbox", { name: "Customer response" });
        await field.fill("   ");
        await expect(button(page, "Save response")).toBeDisabled();
        await field.fill("Cancel this change");
        await field.press("Home");
        await expect(field).toBeFocused();
        await button(page, "Cancel").click();
        await expect(button(page, "Edit")).toBeFocused();
        await button(page, "Edit").click();
        await expect(field).toHaveValue(/workspace renewal/);
        await field.fill("Approved for the annual plan.");
        await button(page, "Save response").click();
        await button(page, "Queue").click();
        await expect(dialog(page, "Customer Notice")).toContainText(
          "Approved for the annual plan.",
        );
        await button(page, "Queue locally").click();
        await button(page, "Store").click();
        await expect(dialog(page, "Run Snapshot")).toContainText("Approved for the annual plan.");
        await button(page, "Store snapshot").click();
        await button(page, "Inspect").click();
        await button(page, "Complete review").click();
        await expect(page.getByText(/All eight phases are complete/)).toBeVisible();
        await expect(rail.locator("[data-completed]")).toHaveCount(8);
        await fitsPage(page);
      },
    );
  }
}
