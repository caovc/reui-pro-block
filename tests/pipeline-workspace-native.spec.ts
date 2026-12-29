import { test, expect, type Locator } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";
import { checkStockPage, closeSheet, sheet, stockNumber } from "./stock-helpers";
checkStockPage();
const button = (root: Locator, name: string) => root.getByRole("button", { name, exact: true });
const tab = (root: Locator, name: string) => root.getByRole("tab", { name, exact: true });
for (const primitive of ["base", "radix"] as const)
  for (const width of [320, 390, 1440]) {
    const title = "solution-crm-7 " + primitive + " " + width + "px";
    test(title + " shared table and board edits", async ({ page }) => {
      await openSolution(page, primitive, width, "crm", 7);
      const root = page.getByRole("main", { name: "Deal pipeline" });
      await expect(root.locator('[data-slot="data-grid-table"]')).toHaveCSS(
        "--col-closeDate-size",
        "142",
      );
      const media = "Media team, 20 seats";
      await expect(root.getByText(/\$1\.43M open, \$727K weighted/)).toBeVisible();
      const undo = button(root, "Undo");
      await expect(undo).toBeDisabled();
      await button(root, "Collapse Brightwave Media").press("Enter");
      await expect(button(root, "Open " + media)).toHaveCount(0);
      await button(root, "Expand Brightwave Media").click();
      await expect(button(root, "Open " + media)).toBeVisible();
      const search = root.getByRole("textbox", { name: "Search deals" });
      await search.fill("Media team, 20 seats");
      await expect(root.getByText(/\$21K open, \$4K weighted/)).toBeVisible();
      const open = button(root, "Open " + media);
      await open.press("Enter");
      const panel = await sheet(page, media);
      await expect(panel.getByText("Discovery call", { exact: true })).toBeVisible();
      await closeSheet(panel, open);
      await search.press("Escape");
      await expect(search).toHaveValue("");
      await tab(root, "Board").click();
      const card = button(root, media);
      await expect(root.getByRole("region", { name: "Qualified, 10 deals" })).toBeVisible();
      await card.press("Alt+ArrowRight");
      const destination = root.getByRole("region", { name: "Discovery, 10 deals" });
      await expect(button(destination, media)).toBeFocused();
      await card.press("Enter");
      const moved = await sheet(page, media);
      await expect(moved.getByText("35% · stage default", { exact: true })).toBeVisible();
      await closeSheet(moved, card);
      await undo.click();
      await expect(
        button(root.getByRole("region", { name: "Qualified, 10 deals" }), media),
      ).toBeVisible();
      await tab(root, "Table").click();
      await root.getByRole("checkbox", { name: "Select " + media, exact: true }).click();
      await button(root.getByRole("group", { name: "Bulk actions" }), "Mark won").click();
      await expect(root.getByText(/\$1\.41M open, \$722K weighted/)).toBeVisible();
      await undo.click();
      await expect(root.getByText(/\$1\.43M open, \$727K weighted/)).toBeVisible();
    });
    test(title + " calendar and timeline navigate to the same local deal", async ({ page }) => {
      await openSolution(page, primitive, width, "crm", 7);
      const root = page.getByRole("main", { name: "Deal pipeline" });
      await button(root, "Filter").click();
      const filter = page.getByRole("dialog", { name: "Advanced filter" });
      await expect(button(filter, "Add filter")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(filter).toBeHidden();
      await button(root, "Display").click();
      const display = page.getByRole("dialog", { name: "Display" });
      await tab(display, "Columns").click();
      await display.getByRole("switch", { name: "Owner" }).click();
      await page.keyboard.press("Escape");
      await expect(display).toBeHidden();
      await expect(button(root, "Owner")).toHaveCount(0);
      await tab(root, "Calendar").click();
      const calendar = root.getByRole("tabpanel", { name: "Calendar" });
      await button(calendar, "Month").click();
      await expect(calendar.getByRole("grid", { name: "July 2026" })).toBeVisible();
      const event = calendar.getByRole("button", { name: /^Warehouse module,/ });
      await expect(event).toBeInViewport();
      await event.click();
      const detail = await sheet(page, "Warehouse module");
      await expect(detail.getByText("Scoping call", { exact: true })).toBeVisible();
      await closeSheet(detail, event);
      await button(calendar, "Next").click();
      await expect(calendar.getByRole("grid", { name: "August 2026" })).toBeVisible();
      await button(calendar, "Today").click();
      await expect(calendar.getByRole("grid", { name: "July 2026" })).toBeVisible();
      await tab(root, "Timeline").click();
      const timeline = root.getByRole("tabpanel", { name: "Timeline" });
      await expect(button(timeline, "Cobalt Logistics")).toHaveAttribute("aria-expanded", "true");
      const open = button(timeline, "Open Warehouse module");
      await open.press("Enter");
      const same = await sheet(page, "Warehouse module");
      await expect(same.getByText("Scoping call", { exact: true })).toBeVisible();
      await button(same, "Edit").click();
      const edit = await sheet(page, "Edit Deal");
      await edit.getByLabel("Title", { exact: true }).fill("Local warehouse rollout");
      await stockNumber(edit, "Amount in US dollars", 720);
      await button(edit, "Save changes").click();
      await expect(edit).toBeHidden();
      await expect(button(timeline, "Open Local warehouse rollout")).toBeVisible();
      await tab(root, "Table").click();
      await expect(button(root, "Open Local warehouse rollout")).toBeVisible();
      await button(root, "Undo").click();
      await expect(button(root, "Open Warehouse module")).toBeVisible();
    });
  }
