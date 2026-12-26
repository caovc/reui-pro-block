import { expect, test } from "@playwright/test";
import { button, dialog, fitsPage, openDashboard } from "./dash-shared-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Edge telemetry " + primitive + " " + width + "px applies dates solely to network samples",
      async ({ page }) => {
        await openDashboard(page, primitive, width, 5);
        const metrics = page.getByRole("region", { name: "Security metrics" });
        const flow = page.getByRole("region", { name: "Network Flow", exact: true });
        const cluster = page.getByRole("region", { name: "Cluster Load" });
        await expect(metrics.getByRole("img")).toHaveCount(4);
        await expect(metrics).toContainText("99.98%");
        await expect(flow).toContainText("+5.3%");
        await expect(cluster).toContainText("52 Nodes");
        const load = cluster.getByRole("group", { name: /^Node load/ });
        await load.press("End");
        await expect(load.getByRole("status")).toContainText("N51");
        await expect(page.getByRole("progressbar", { name: "API Flood progress" })).toHaveAttribute(
          "aria-valuenow",
          "92",
        );

        const dates = button(page, "May 12, 2026 - Jun 10, 2026");
        const picker = dialog(page, "Report date range");
        await dates.click();
        await picker.getByRole("button", { name: "Yesterday", exact: true }).click();
        await button(page, "Cancel").click();
        await expect(dates).toBeFocused();
        await expect(flow).toContainText("Daily API and webhooks");
        await dates.click();
        await picker.getByRole("button", { name: "Today", exact: true }).click();
        await button(page, "Apply").click();
        await expect(flow).toContainText("Hourly API and webhooks");
        await expect(flow).toContainText("-5.2%");
        const graph = flow.getByRole("group", { name: /^Hourly network flow/ });
        await graph.press("End");
        await expect(graph.getByRole("status")).toContainText("23:00");
        await expect(load.getByRole("status")).toContainText("N51");
        await expect(metrics).toContainText("99.98%");
        const file = page.waitForEvent("download");
        await button(page, "Export report").click();
        expect((await file).suggestedFilename()).toBe("edge-network-flow.csv");
        await button(page, "Jun 10, 2026 - Jun 10, 2026").click();
        await button(page, "Reset").click();
        await button(page, "Apply").click();
        await expect(dates).toBeVisible();
        await expect(flow).toContainText("+5.3%");
        if (width === 1440) {
          await button(page, "Security").click();
          await expect(page.getByRole("group", { name: "Security charts" })).toBeFocused();
          await button(page, "Home").click();
          await expect(page.getByRole("region", { name: "Edge Security Telemetry" })).toBeFocused();
        }
        await fitsPage(page);
      },
    );
  }
}
