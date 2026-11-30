import { expect, test, type Page, type TestInfo } from "@playwright/test";

async function ledger(page: Page) {
  return page.evaluate(() =>
    JSON.parse(localStorage.getItem("bricklane.golf-robot-fleet.v1") || "null"),
  );
}
async function picture(page: Page, info: TestInfo, name: string) {
  // Wait for the actual finite tab/modal transitions before recording paint.
  await page.locator("body").evaluate(async (element) => {
    await Promise.allSettled(
      element
        .getAnimations({ subtree: true })
        .filter((animation) => {
          const timing = animation.effect?.getComputedTiming();
          return (
            timing && Number.isFinite(Number(timing.endTime)) && Number(timing.endTime) <= 1000
          );
        })
        .map((animation) => animation.finished),
    );
  });
  await info.attach(name, { body: await page.screenshot(), contentType: "image/png" });
}
async function dialogPaint(page: Page, info: TestInfo) {
  const metrics = await page.getByRole("dialog").evaluate((element) => {
    const rgb = (value: string) =>
      value
        .match(/[\d.]+/g)!
        .slice(0, 3)
        .map(Number);
    const light = (value: number[]) =>
      value
        .map((channel) => {
          const c = channel / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        })
        .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
    const bg = light(rgb(getComputedStyle(element).backgroundColor));
    return [
      ...element.querySelectorAll(
        '[data-slot="dialog-title"],[data-slot="field-label"],input:not([type="radio"]):not([type="hidden"])',
      ),
    ]
      .filter((node) => node.getBoundingClientRect().width > 1)
      .map((node) => {
        const color = getComputedStyle(node).color;
        const fg = light(rgb(color));
        return {
          text: node.textContent || node.getAttribute("aria-label") || node.getAttribute("id"),
          color,
          contrast: (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05),
        };
      });
  });
  await info.attach("dialog-paint", {
    body: JSON.stringify(metrics, null, 2),
    contentType: "application/json",
  });
  expect(metrics.length).toBeGreaterThan(1);
  for (const metric of metrics)
    expect(metric.contrast, `${metric.text}: ${metric.color}`).toBeGreaterThanOrEqual(4.5);
}
async function salesPanelBounds(page: Page, info: TestInfo) {
  const bounds = await page
    .locator(".golf-shop-main-scroll > .golf-shop-section")
    .evaluateAll((sections) =>
      sections.map((section, index) => {
        const rect = section.getBoundingClientRect();
        const targets =
          index === 0
            ? "h2,.golf-shop-chart-stats,.golf-shop-hour-chart,svg,.golf-shop-hour-buttons button span:not(.sr-only),.golf-shop-footer"
            : index === 1
              ? "h2,.golf-shop-category-list,.golf-shop-category-list li,.golf-shop-footer"
              : "h2";
        const painted = [...section.querySelectorAll(targets)].map((node) => {
          const box = node.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(node);
          const text = range.getBoundingClientRect();
          return {
            name: node.tagName + ":" + (node.textContent || "").slice(0, 50),
            top: box.top,
            bottom: box.bottom,
            textTop: text.top,
            textBottom: text.bottom,
          };
        });
        return {
          top: rect.top,
          bottom: rect.bottom,
          painted: painted.filter((paint) => paint.bottom > paint.top),
        };
      }),
    );
  await info.attach("sales-panel-bounds", {
    body: JSON.stringify(bounds, null, 2),
    contentType: "application/json",
  });
  const bars = await page.locator(".golf-shop-category-track").evaluateAll((tracks) =>
    tracks
      .map((track) => {
        const outer = track.getBoundingClientRect();
        const fill = track.firstElementChild!.getBoundingClientRect();
        return { trackLeft: outer.left, barLeft: fill.left, width: fill.width };
      })
      .filter((bar) => bar.width > 0),
  );
  await info.attach("category-left-anchors", {
    body: JSON.stringify(bars),
    contentType: "application/json",
  });
  expect(bars.length).toBeGreaterThan(1);
  for (const bar of bars) expect(Math.abs(bar.barLeft - bar.trackLeft)).toBeLessThanOrEqual(1);
  expect(bounds).toHaveLength(3);
  for (let index = 0; index < bounds.length; index++) {
    const section = bounds[index];
    if (index) expect(section.top).toBeGreaterThanOrEqual(bounds[index - 1].bottom);
    for (const paint of section.painted) {
      expect(paint.top, paint.name).toBeGreaterThanOrEqual(section.top - 1);
      expect(paint.bottom, paint.name).toBeLessThanOrEqual(section.bottom + 1);
      if (paint.textBottom > paint.textTop) {
        expect(paint.textTop, paint.name + " text").toBeGreaterThanOrEqual(section.top - 1);
        expect(paint.textBottom, paint.name + " text").toBeLessThanOrEqual(section.bottom + 1);
      }
    }
  }
}
async function oldestSaleReachable(page: Page, info: TestInfo, width: number) {
  const list = page.locator(".golf-shop-sales-list");
  await expect(list.locator(".golf-shop-sale-row")).toHaveCount(65);
  const oldest = list.locator(".golf-shop-sale-row").last();
  await oldest.scrollIntoViewIfNeeded();
  await expect(oldest).toBeInViewport();
  await expect(oldest).toContainText("#3101");
  const metrics = await list.evaluate((element) => {
    const parent =
      window.innerWidth < 1024
        ? document.querySelector(".golf-shop-page")!
        : document.querySelector(".golf-shop-main-scroll")!;
    return {
      listHeight: element.clientHeight,
      listScrollHeight: element.scrollHeight,
      parentScrollTop: parent.scrollTop,
      parentScrollHeight: parent.scrollHeight,
      parentHeight: parent.clientHeight,
      pageWidth: document.documentElement.scrollWidth,
    };
  });
  await info.attach("oldest-sale-parent-scroll", {
    body: JSON.stringify(metrics),
    contentType: "application/json",
  });
  expect(metrics.listScrollHeight).toBeLessThanOrEqual(metrics.listHeight + 1);
  expect(metrics.parentScrollTop).toBeGreaterThan(0);
  expect(metrics.parentScrollHeight).toBeGreaterThan(metrics.parentHeight);
  expect(metrics.pageWidth).toBe(width);
  await picture(page, info, "shop-oldest-sale");
}
async function lessonRows(page: Page, info: TestInfo) {
  const bounds = await page.locator(".golf-shop-lessons-table tbody tr").evaluateAll((rows) =>
    rows.slice(0, 2).map((row) => ({
      y: row.getBoundingClientRect().y,
      height: row.getBoundingClientRect().height,
    })),
  );
  await info.attach("lesson-row-layout", {
    body: JSON.stringify(bounds),
    contentType: "application/json",
  });
  // Public HTML uses h-14 cards, p-0 cells, border-spacing-1.5: 56 + 6.
  expect(bounds).toHaveLength(2);
  expect(bounds[0].height).toBeCloseTo(56, 0);
  expect(bounds[1].y - bounds[0].y).toBeCloseTo(62, 0);
}
async function ready(page: Page, root: string, width: number, primitive: string, style = "nova") {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  const preset = encodeURIComponent(JSON.stringify({ primitive, style, mode: "light" }));
  await page.goto(`${root}#/template-preview/golf-robot-fleet/shop?preset=${preset}`);
  const main = page.locator('[data-golf-club-page="shop"]');
  await expect(main.getByRole("heading", { name: "Pro shop", exact: true })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await page.evaluate(() => document.fonts.ready);
  await expect.poll(async () => !!(await ledger(page))).toBe(true);
  return { main, errors };
}
for (const [primitive, root] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  for (const width of [390, 1440]) {
    test(`Golf shop ${primitive} ${width} house checkout shares stock, account, Dashboard and refundable receipt`, async ({
      page,
    }, info) => {
      const { main, errors } = await ready(page, root, width, primitive);
      const original = await ledger(page);
      await salesPanelBounds(page, info);
      await picture(page, info, "shop-today-initial");
      await oldestSaleReachable(page, info, width);
      const add = main.getByRole("button", { name: "New sale", exact: true });
      await add.click();
      const dialog = page.getByRole("dialog", { name: "New sale", exact: true });
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await expect(add).toBeFocused();
      await add.click();
      await expect(
        dialog.getByRole("button", { name: "Complete sale", exact: true }),
      ).toBeDisabled();
      await dialog.getByRole("combobox", { name: "Member", exact: true }).click();
      await page.getByRole("option", { name: "Rowan Hale", exact: true }).click();
      await dialog
        .getByRole("button", { name: "One more Dune flight balls, dozen", exact: true })
        .click();
      await dialog
        .getByRole("button", { name: "One more Dune flight balls, dozen", exact: true })
        .click();
      await expect(dialog.locator(".golf-shop-cart")).toContainText("$36");
      await dialogPaint(page, info);
      await picture(page, info, "shop-house-checkout");
      await dialog.getByRole("button", { name: "Complete sale", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await expect(main.locator(".golf-club-title p")).toContainText("66 sales");
      await expect.poll(async () => (await ledger(page)).shopSales.length).toBe(66);
      const next = await ledger(page);
      expect(next.shopSales.slice(0, 65)).toEqual(original.shopSales);
      expect(
        next.club.members.find((member: { name: string }) => member.name === "Rowan Hale")
          .balanceCents,
      ).toBe(3600);
      expect(next.club.accountEntries.at(-1).amountCents).toBe(3600);
      expect(
        next.club.shop.products.find(
          (product: { name: string }) => product.name === "Dune flight balls, dozen",
        ).onHand,
      ).toBe(16);
      await page.goto(`${root}#/template-preview/golf-robot-fleet/dashboard`);
      await expect(
        page
          .locator(".golf-kpis > div")
          .filter({ has: page.getByText("Shop sales", { exact: true }) })
          .locator("strong"),
      ).toHaveText("66");
      await page.goto(`${root}#/template-preview/golf-robot-fleet/shop`);
      const detail = main.locator(".golf-shop-sale-detail");
      await expect(detail).toContainText("$36");
      const action = detail.getByRole("button", { name: /Actions for sale/ });
      await action.click();
      await page.getByRole("menuitem", { name: "Refund sale", exact: true }).click();
      const refund = page.getByRole("dialog", { name: /Refund sale/ });
      await refund.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(action).toBeFocused();
      await action.click();
      await page.getByRole("menuitem", { name: "Refund sale", exact: true }).click();
      await refund.getByRole("button", { name: "Refund sale", exact: true }).click();
      await expect(main.locator(".golf-club-title p")).toContainText("65 sales");
      await expect
        .poll(
          async () =>
            (await ledger(page)).club.members.find(
              (member: { name: string }) => member.name === "Rowan Hale",
            ).balanceCents,
        )
        .toBe(0);
      await expect(detail).toContainText("Refunded");
      await picture(page, info, "shop-refund-receipt");
      expect(errors).toEqual([]);
    });
    test(`Golf shop ${primitive} ${width} receives stock and adds, edits, removes and undoes a shelf item`, async ({
      page,
    }, info) => {
      const { main, errors } = await ready(page, root, width, primitive);
      await main.getByRole("tab", { name: "Stock", exact: true }).click();
      await picture(page, info, "shop-stock-initial");
      const action = main.getByRole("button", {
        name: "Actions for Amber flight balls, dozen",
        exact: true,
      });
      await action.click();
      await page.getByRole("menuitem", { name: "Receive stock", exact: true }).click();
      const receive = page.getByRole("dialog", {
        name: "Receive Amber flight balls, dozen",
        exact: true,
      });
      await receive.getByRole("spinbutton", { name: "Units delivered", exact: true }).fill("24");
      await receive.getByRole("button", { name: "Receive", exact: true }).click();
      await expect(main.locator(".golf-club-title p")).toContainText("5 items low");
      const add = main.getByRole("button", { name: "Add item", exact: true });
      await add.click();
      const form = page.getByRole("dialog", { name: "Add an item", exact: true });
      await form.getByRole("textbox", { name: "Name", exact: true }).fill("Juniper travel pouch");
      await form.getByRole("spinbutton", { name: "Price ($)", exact: true }).fill("23.50");
      await form.getByRole("spinbutton", { name: "On hand", exact: true }).fill("9");
      await form.getByRole("spinbutton", { name: "Reorder at", exact: true }).fill("5");
      await dialogPaint(page, info);
      await picture(page, info, "shop-new-stock-item");
      await form.getByRole("button", { name: "Add item", exact: true }).click();
      await expect(form).toHaveCount(0);
      await expect(
        main.getByRole("button", { name: "Actions for Juniper travel pouch", exact: true }),
      ).toBeVisible();
      const created = main.getByRole("button", {
        name: "Actions for Juniper travel pouch",
        exact: true,
      });
      await created.click();
      await page.getByRole("menuitem", { name: "Edit item", exact: true }).click();
      const edit = page.getByRole("dialog", { name: "Edit item", exact: true });
      await edit.getByRole("spinbutton", { name: "Price ($)", exact: true }).fill("24.50");
      await edit.getByRole("button", { name: "Save item", exact: true }).click();
      await expect(
        main
          .locator(".golf-shop-stock-row")
          .filter({ has: page.getByText("Juniper travel pouch", { exact: true }) }),
      ).toContainText("$24.50");
      await created.click();
      await page.getByRole("menuitem", { name: "Remove item", exact: true }).click();
      const remove = page.getByRole("dialog", { name: "Remove item?", exact: true });
      await remove.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(created).toBeFocused();
      await created.click();
      await page.getByRole("menuitem", { name: "Remove item", exact: true }).click();
      await remove.getByRole("button", { name: "Remove item", exact: true }).click();
      await expect(created).toHaveCount(0);
      await page.getByRole("button", { name: "Undo club change", exact: true }).click();
      await expect(created).toBeVisible();
      const saved = await ledger(page);
      expect(saved.club.shop.products).toHaveLength(29);
      expect(saved.shopSales).toHaveLength(65);
      expect(saved.club.shop.stockReceipts.at(-1).quantity).toBe(24);
      expect(errors).toEqual([]);
    });
    test(`Golf shop ${primitive} ${width} checks actual rental units in and out with one shared sale`, async ({
      page,
    }, info) => {
      const { main, errors } = await ready(page, root, width, primitive);
      await main.getByRole("tab", { name: "Rentals", exact: true }).click();
      await picture(page, info, "shop-rental-initial");
      await main.getByRole("button", { name: "Check in Club set 01", exact: true }).click();
      await expect(
        main.getByRole("button", { name: "Check out Club set 01", exact: true }),
      ).toBeVisible();
      await page.getByRole("button", { name: "Undo club change", exact: true }).click();
      await expect(
        main.getByRole("button", { name: "Check in Club set 01", exact: true }),
      ).toBeVisible();
      const out = main.getByRole("button", { name: "Check out Club set 06", exact: true });
      await out.click();
      const dialog = page.getByRole("dialog", { name: "Check out a rental", exact: true });
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(out).toBeFocused();
      await out.click();
      await dialog
        .getByRole("radiogroup", { name: "Renter", exact: true })
        .getByText("Walk-in", { exact: true })
        .click();
      await dialog.getByRole("textbox", { name: "Renter name", exact: true }).fill("Casey Vale");
      await dialogPaint(page, info);
      await picture(page, info, "shop-rental-checkout");
      await dialog.getByRole("button", { name: "Check out", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await expect(
        main.getByRole("button", { name: "Check in Club set 06", exact: true }),
      ).toBeVisible();
      await expect.poll(async () => (await ledger(page)).shopSales.length).toBe(66);
      let book = await ledger(page);
      expect(
        book.club.shop.rentals.filter(
          (row: { returnedAt: number | null }) => row.returnedAt === null,
        ),
      ).toHaveLength(16);
      expect(book.shopSales.at(-1).member).toBe("Casey Vale");
      await main.getByRole("button", { name: "Check in Club set 06", exact: true }).click();
      await expect(out).toBeVisible();
      book = await ledger(page);
      expect(
        book.club.shop.rentals.filter(
          (row: { returnedAt: number | null }) => row.returnedAt === null,
        ),
      ).toHaveLength(15);
      expect(book.shopSales).toHaveLength(66);
      expect(errors).toEqual([]);
    });
    test(`Golf shop ${primitive} ${width} books a future lesson, cancels, undoes and charges only a taught hour`, async ({
      page,
    }, info) => {
      const { main, errors } = await ready(page, root, width, primitive);
      await main.getByRole("tab", { name: "Lessons", exact: true }).click();
      await lessonRows(page, info);
      await picture(page, info, "shop-lessons-initial");
      await main
        .getByRole("radiogroup", { name: "Day", exact: true })
        .getByText("Tomorrow", { exact: true })
        .click();
      const hour = main.getByRole("button", { name: "Book Ellis Mercer at 8:00 AM", exact: true });
      await hour.click();
      const dialog = page.getByRole("dialog", { name: "Book a lesson tomorrow", exact: true });
      await dialog.getByRole("combobox", { name: "Member", exact: true }).click();
      await page.getByRole("option", { name: "Rowan Hale", exact: true }).click();
      await dialog
        .getByRole("radiogroup", { name: "Focus", exact: true })
        .getByText("Putting", { exact: true })
        .click();
      await dialogPaint(page, info);
      await picture(page, info, "shop-lesson-booking");
      await dialog.getByRole("button", { name: "Book lesson", exact: true }).click();
      await expect(hour).toHaveCount(0);
      await expect
        .poll(
          async () =>
            (await ledger(page)).club.shop.lessons.filter(
              (row: { status: string }) => row.status !== "Cancelled",
            ).length,
        )
        .toBe(25);
      expect((await ledger(page)).shopSales).toHaveLength(65);
      const action = main.getByRole("button", {
        name: "Actions for Rowan Hale's lesson at 8:00 AM",
        exact: true,
      });
      await action.click();
      await page.getByRole("menuitem", { name: "Cancel lesson", exact: true }).click();
      await expect(hour).toBeVisible();
      await page.getByRole("button", { name: "Undo club change", exact: true }).click();
      await expect(action).toBeVisible();
      await main
        .getByRole("radiogroup", { name: "Day", exact: true })
        .getByText("Today", { exact: true })
        .click();
      const current = main.locator(
        '.golf-shop-lessons-table tr[data-current="true"] td[data-mobile-active="true"]',
      );
      await current.getByRole("button", { name: /Actions for/ }).click();
      await page.getByRole("menuitem", { name: "Mark taught", exact: true }).click();
      await expect(current).toContainText("taught");
      await expect.poll(async () => (await ledger(page)).shopSales.length).toBe(66);
      const book = await ledger(page);
      expect(book.club.accountEntries.at(-1).amountCents).toBe(12500);
      expect(book.club.accountEntries.at(-1).kind).toBe("Charge");
      await picture(page, info, "shop-lesson-taught");
      expect(errors).toEqual([]);
    });
  }
}

for (const [primitive, root] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  for (const width of [390, 1440]) {
    test(`Golf shop ${primitive} Sera ${width} keeps four native views and dialogs inside the viewport`, async ({
      page,
    }, info) => {
      const { main, errors } = await ready(page, root, width, primitive, "sera");
      for (const tab of ["Today", "Stock", "Rentals", "Lessons"]) {
        await main.getByRole("tab", { name: tab, exact: true }).click();
        await expect(main.getByRole("tabpanel")).toBeVisible();
        const bounds = await main.getByRole("tabpanel").evaluate((element) => ({
          left: element.getBoundingClientRect().left,
          right: element.getBoundingClientRect().right,
          clientWidth: element.clientWidth,
          scrollWidth: element.scrollWidth,
        }));
        expect(bounds.left).toBeGreaterThanOrEqual(0);
        expect(bounds.right).toBeLessThanOrEqual(width);
        expect(bounds.scrollWidth).toBeLessThanOrEqual(bounds.clientWidth + 1);
        if (tab === "Today") await salesPanelBounds(page, info);
        if (tab === "Lessons") await lessonRows(page, info);
        await picture(page, info, `shop-sera-${tab.toLowerCase()}`);
      }
      const open = main.getByRole("button", { name: "Book Ellis Mercer at 4:00 PM", exact: true });
      await open.click();
      const dialog = page.getByRole("dialog", { name: "Book a lesson today", exact: true });
      await expect(dialog.getByRole("button", { name: "Book lesson", exact: true })).toBeDisabled();
      const bounds = await dialog.evaluate((element) => ({
        left: element.getBoundingClientRect().left,
        right: element.getBoundingClientRect().right,
        clientWidth: element.clientWidth,
        scrollWidth: element.scrollWidth,
      }));
      expect(bounds.left).toBeGreaterThanOrEqual(0);
      expect(bounds.right).toBeLessThanOrEqual(width);
      expect(bounds.scrollWidth).toBeLessThanOrEqual(bounds.clientWidth + 1);
      await dialogPaint(page, info);
      await picture(page, info, "shop-sera-lesson-dialog");
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(open).toBeFocused();
      expect(errors).toEqual([]);
    });
  }
}
