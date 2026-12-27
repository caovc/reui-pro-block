import { expect, type Page } from "@playwright/test";

export async function exerciseReport(
  page: Page,
  title: string,
  before: string,
  after: string,
  filename: string,
) {
  const menu = page.getByRole("button", { name: title + " actions", exact: true });
  const action = async (name: string) => {
    await menu.press("Enter");
    await page.getByRole("menuitem", { name, exact: true }).click();
  };
  await action("View Details");
  const details = page.getByRole("dialog", { name: title + " details" });
  await expect(details).toContainText(before.split(" · ")[1]);
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await action("Configure Alerts");
  await page.getByRole("button", { name: "Save alert" }).click();
  await expect(page.getByText(/Alert triggered/)).toBeVisible();
  await action("Run Manual Check");
  await expect(page.getByText("Local check 1 complete.")).toBeVisible();
  await action("View History");
  const history = page.getByRole("dialog", { name: title + " history" });
  await expect(history.getByRole("listitem").first()).toContainText(after);
  await expect(history.getByRole("listitem").last()).toContainText(before);
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  const download = page.waitForEvent("download");
  await action("Export Report");
  expect((await download).suggestedFilename()).toBe(filename + ".csv");
  await action("Configure Alerts");
  await page.getByRole("button", { name: "Remove alert" }).click();
  await expect(page.getByText(/Alert triggered/)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
}
