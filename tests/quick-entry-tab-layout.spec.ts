import { expect, test } from "@playwright/test";

type PanelSample = {
  height: number;
  panels: { label: string | null; hidden: boolean; height: number }[];
};

type ObservedDialog = HTMLElement & {
  quickEntryLayout: { observer: MutationObserver; samples: PanelSample[] };
};

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test(`${primitive} Quick Entry keeps only the selected panel in layout at ${width}px`, async ({
      page,
    }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      const entry = primitive === "base" ? "/base/" : "/";
      const preset = encodeURIComponent(
        JSON.stringify({ primitive, style: "nova", mode: "light" }),
      );
      await page.goto(`${entry}#/preview/application/dialog/dialog-12?preset=${preset}`);
      await expect(page).toHaveTitle("Quick Create Entry — Preview");
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await page.getByRole("button", { name: "Open quick entry", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: "Create entry", exact: true });
      await page.evaluate(() => document.fonts.ready);

      // Observe every native DOM commit, including the old panel's exit phase.
      // A later screenshot or locator round trip can miss its brief extra height.
      await dialog.evaluate((element) => {
        const node = element as ObservedDialog;
        const samples: PanelSample[] = [];
        const observer = new MutationObserver(() => {
          const selected = node.querySelector('[role="tab"][aria-selected="true"]');
          if (selected?.textContent !== "Brief") return;
          samples.push({
            height: node.getBoundingClientRect().height,
            panels: [...node.querySelectorAll<HTMLElement>('[role="tabpanel"]')].map((panel) => ({
              label:
                document.getElementById(panel.getAttribute("aria-labelledby")!)?.textContent ??
                null,
              hidden: panel.hidden,
              height: panel.getBoundingClientRect().height,
            })),
          });
        });
        observer.observe(node, { subtree: true, childList: true, attributes: true });
        node.quickEntryLayout = { observer, samples };
      });

      await dialog.getByRole("tab", { name: "Brief", exact: true }).click();
      const briefTitle = dialog.locator("#entry-title-brief");
      await briefTitle.fill("Brief draft survives tab switches");
      await dialog.getByRole("tab", { name: "Action", exact: true }).click();
      const actionTitle = dialog.locator("#entry-title-action");
      await actionTitle.fill("Action draft remains separate");
      for (const name of ["Nudge", "Canvas", "Pulse", "Brief"]) {
        await dialog.getByRole("tab", { name, exact: true }).click();
        await expect(dialog.getByRole("tabpanel")).toHaveCount(1);
        await expect(dialog.getByRole("tabpanel")).toHaveAccessibleName(name);
      }
      await expect(briefTitle).toHaveValue("Brief draft survives tab switches");
      await dialog.getByRole("tab", { name: "Action", exact: true }).click();
      await expect(actionTitle).toHaveValue("Action draft remains separate");
      await dialog.getByRole("tab", { name: "Brief", exact: true }).click();
      await expect(briefTitle).toHaveValue("Brief draft survives tab switches");

      const samples = await dialog.evaluate((element) => {
        const { observer, samples } = (element as ObservedDialog).quickEntryLayout;
        observer.disconnect();
        return samples;
      });
      await info.attach("native-brief-panel-commits", {
        body: JSON.stringify(samples),
        contentType: "application/json",
      });
      await page.screenshot({ path: info.outputPath("brief-after-tab-switches.png") });
      expect(samples.length).toBeGreaterThan(0);
      for (const sample of samples) {
        expect(Math.abs(sample.height - (width === 390 ? 661 : 621))).toBeLessThanOrEqual(0.5);
        expect(
          sample.panels
            .filter((panel) => !panel.hidden && panel.height > 0)
            .map((panel) => panel.label),
        ).toEqual(["Brief"]);
      }
      expect(errors).toEqual([]);
    });
  }
}
