import { expect, test, type Page } from "@playwright/test";

async function navigation(page: Page, width: number, name: string) {
  const mobile = width < 768;
  const sidebar = mobile
    ? page.locator('[data-slot="sidebar"][data-mobile="true"]')
    : page.locator('.wf-root.wf-reui > [data-slot="sidebar"]');
  if (mobile) {
    await page.getByRole("button", { name: "Open navigation", exact: true }).click();
    await expect(sidebar).toBeVisible();
  }
  await sidebar.getByRole("button", { name, exact: true }).click();
  if (mobile) await expect(sidebar).toHaveCount(0);
}

for (const foundation of ["radix", "base"] as const) {
  for (const width of [1440, 390, 320]) {
    test(`Tempo board ${foundation} ${width}: create stays reachable and updates the live board total`, async ({
      page,
    }, info) => {
      const faults: string[] = [];
      page.on("pageerror", (error) => faults.push(error.message));
      await page.setViewportSize({ width, height: width < 768 ? 844 : 1000 });
      const preset = new URLSearchParams({
        preset: JSON.stringify({ primitive: foundation, style: "nova", mode: "light" }),
      });
      await page.goto(
        `${foundation === "base" ? "/base/" : "/"}#/template-preview/tempo?${preset}`,
      );
      await expect(page).toHaveTitle(/Bricklane/);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
      await expect(page.getByText("Performance Overview", { exact: true })).toBeVisible();
      await navigation(page, width, "Tasks");
      await navigation(page, width, "Board");
      const board = page.getByRole("region", { name: "Task board", exact: true });
      await expect(board.locator('[data-slot="kanban-item"]')).toHaveCount(24);
      await page.evaluate(() => document.fonts.ready);

      const firstCard = board.locator('[data-slot="frame"]').nth(0);
      const secondCard = board.locator('[data-slot="frame"]').nth(1);
      const firstBox = await firstCard.boundingBox();
      const secondBox = await secondCard.boundingBox();
      expect(firstBox).not.toBeNull();
      expect(secondBox).not.toBeNull();
      expect(Math.abs(firstBox!.height - 158), "wrapped metadata card height").toBeLessThanOrEqual(
        0.5,
      );
      expect(Math.abs(secondBox!.height - 140), "compact metadata card height").toBeLessThanOrEqual(
        0.5,
      );
      expect(
        Math.abs(secondBox!.y - firstBox!.y - firstBox!.height - 8),
        "separate cards retain the public reference's visible gap",
      ).toBeLessThanOrEqual(0.5);
      expect(
        await secondCard.locator(".wf-person > span:last-child").evaluate((element) => {
          const box = element.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(element);
          const text = range.getBoundingClientRect();
          return text.left >= box.left - 0.5 && text.right <= box.right + 0.5;
        }),
        "Alex Johnson remains fully readable in the compact card footer",
      ).toBe(true);

      const toolbar = page.locator(".wf-board-toolbar");
      const create = toolbar.getByRole("button", { name: "New task", exact: true });
      const button = await create.boundingBox();
      const boardBox = await board.boundingBox();
      expect(button).not.toBeNull();
      expect(boardBox).not.toBeNull();
      expect(
        button!.y + button!.height,
        "New task must finish above the board",
      ).toBeLessThanOrEqual(boardBox!.y);
      expect(
        await create.evaluate((element) => {
          const box = element.getBoundingClientRect();
          return element.contains(document.elementFromPoint(box.x + box.width / 2, box.bottom - 3));
        }),
        "the native lower edge of New task must receive pointer clicks",
      ).toBe(true);
      await page.screenshot({ path: info.outputPath(`tempo-board-${width}-initial.png`) });
      await create.click({ position: { x: button!.width / 2, y: button!.height - 3 } });
      const dialog = page.getByRole("dialog", { name: "Create task", exact: true });
      await expect(dialog).toBeVisible();
      await dialog.getByRole("textbox", { name: "Task name", exact: true }).fill("Board handoff");
      await dialog.getByRole("button", { name: "Create task", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await expect(board.locator('[data-slot="kanban-item"]')).toHaveCount(25);
      await expect(toolbar).toContainText("25 tasks across 5 columns");
      await expect(page.getByRole("heading", { name: "Task board", exact: true })).toHaveCount(1);
      const todo = board.locator('[data-slot="kanban-column"]').filter({ hasText: /^Todo/ });
      await expect(todo.locator('[data-slot="kanban-item"]')).toHaveCount(6);
      await expect(todo).toContainText("Board handoff");
      await page.screenshot({ path: info.outputPath(`tempo-board-${width}-created.png`) });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await expect(page.locator("vite-error-overlay")).toHaveCount(0);
      expect(faults).toEqual([]);
    });
  }
}
