import { expect, test } from "@playwright/test";
import { openEditor } from "./application-editor-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440] as const) {
    test(
      "Launch setup " +
        primitive +
        " " +
        width +
        "px previews menus, resets the brief and creates a local app",
      async ({ page }) => {
        await openEditor(page, primitive, width, 11);
        const form = page.getByRole("form");
        const banner = form.getByRole("region", { name: "Launch setup" });
        const brief = form.getByLabel("Launch Brief", { exact: true });
        const name = form.getByLabel("App Name", { exact: true });
        const url = form.getByLabel("App URL", { exact: true });
        const create = form.getByRole("button", { name: "Create App", exact: true });
        const cancel = form.getByRole("button", { name: "Cancel", exact: true });
        await expect(banner).toContainText("Incident Desk");
        const original = await brief.inputValue();
        await brief.fill("Discard this draft");
        await name.fill("First try");
        const starter = form.getByRole("combobox", { name: "Starter" });
        await starter.click();
        await page.getByRole("option", { name: "Partner Portal" }).click();
        await expect(banner).toContainText("Partner Portal");
        await cancel.click();
        await expect(brief).toHaveValue(original);
        await expect(name).toHaveValue("Birch Pulse");
        await expect(banner).toContainText("Incident Desk");
        await expect(form.getByRole("status")).toContainText("Changes discarded");
        await brief.fill("");
        await create.click();
        await expect(brief).toBeFocused();
        await brief.fill("Track delays in a live log.");
        await name.fill("Field notes");
        await url.fill("notes/first");
        await create.click();
        await expect(url).toBeFocused();
        await expect(url).toHaveAttribute("aria-invalid", "true");
        await url.fill("field-notes");
        for (const [label, value, detail] of [
          ["Starter", "Signal Board", "Watch service health"],
          ["Source", "field-log", "Monitoring dashboards"],
          ["Runtime", "Edge Worker", "Run lightweight handlers"],
          ["Region", "Singapore", "Serve teams in Asia"],
        ] as const) {
          const control = form.getByRole("combobox", { name: label, exact: true });
          await control.click();
          const option = page.getByRole("option", { name: value, exact: true });
          await expect(option).toContainText(detail);
          await expect(option).toHaveAccessibleDescription(new RegExp(detail));
          await option.click();
          await expect(control).toHaveText(value);
          await expect(banner).toContainText(value);
        }
        await expect(banner).toContainText("Watch service health");
        await expect(name).toHaveValue("Field notes");
        await expect(brief).toHaveValue("Track delays in a live log.");
        await create.click();
        await expect(create).toBeDisabled();
        await expect(cancel).toBeDisabled();
        await expect(form.getByRole("status")).toContainText(
          "Field notes · /field-notes · Edge Worker · Singapore",
        );
        await expect(create).toBeEnabled();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
  test(
    "Launch setup " + primitive + " 320px stacks summary rows in dark mode",
    async ({ page }) => {
      await openEditor(page, primitive, 320, 11);
      const form = page.getByRole("form");
      const banner = form.getByRole("region", { name: "Launch setup" });
      const runtime = form.getByRole("combobox", { name: "Runtime" });
      await runtime.click();
      await page.getByRole("option", { name: "Hybrid Runtime" }).click();
      await expect(banner).toContainText("Hybrid Runtime");
      const title = await banner.getByText("Incident Desk").boundingBox();
      const details = await banner.getByText("Source").boundingBox();
      expect(details!.y).toBeGreaterThan(title!.y + title!.height);
      await form.getByRole("button", { name: "Cancel" }).click();
      await expect(runtime).toHaveText("Next.js App");
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    },
  );
}
