import { expect, test } from "@playwright/test";

for (const [foundation, root] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  test(`Golf ${foundation} keeps both Sera club search inputs clear of their icons`, async ({
    page,
  }) => {
    const preset = new URLSearchParams({
      preset: JSON.stringify({ primitive: foundation, style: "sera", mode: "light" }),
    });
    for (const [route, query, results] of [
      ["tee-sheet", "3:28 PM", ".golf-club-tee-group"],
      ["members", "Faye Ashford", ".golf-member-grid tbody tr"],
    ]) {
      await page.goto(`${root}#/template-preview/golf-robot-fleet/${route}?${preset}`);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
      await expect(page.locator("html")).toHaveAttribute("data-ui-style", "sera");
      const search = page.locator('.golf-club-search > input[data-slot="input"]');
      for (const width of [320, 390, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        await expect(search).toBeVisible();
        const geometry = await search.evaluate((input) => {
          const icon = input.parentElement!.querySelector("svg")!.getBoundingClientRect();
          const box = input.getBoundingClientRect();
          const style = getComputedStyle(input);
          const textStart =
            box.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
          const x = (icon.left + icon.right) / 2;
          const y = (icon.top + icon.bottom) / 2;
          return {
            iconClearance: textStart - icon.right,
            x,
            y,
            hit: document.elementFromPoint(x, y) === input,
          };
        });
        expect(geometry.iconClearance).toBeGreaterThanOrEqual(4);
        expect(geometry.hit).toBe(true);
        await page.mouse.click(geometry.x, geometry.y);
        await expect(search).toBeFocused();
      }
      await search.fill(query);
      await expect(page.locator(results)).toHaveCount(1);
      await expect(page.locator(results)).toContainText(query);
    }
  });

  for (const width of [1440, 390]) {
    test(`Golf Members ${foundation} ${width} keeps passive headers and sorts all sixty members through the real toolbar`, async ({
      page,
    }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (["warning", "error"].includes(message.type())) errors.push(message.text());
      });
      // Capture the values a desktop operator can read, then exercise the same
      // dataset at the target width. Phone sorting must retain its hidden fields.
      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.goto(root + "#/template-preview/golf-robot-fleet/members");
      const table = page.locator(".golf-member-grid");
      await expect(table.locator("tbody tr")).toHaveCount(60);
      const reference = await table.locator("tbody tr").evaluateAll((nodes) =>
        nodes.map((node) => {
          const row = node as HTMLTableRowElement;
          return {
            href: row.querySelector("a")!.getAttribute("href")!,
            name: row.querySelector("strong")!.textContent!,
            handicap: Number(row.cells[3].innerText),
            rounds: Number(row.cells[4].innerText),
            balance: Number(row.cells[5].innerText.replace(/[^\d.-]/g, "")),
          };
        }),
      );
      const byHref = new Map(reference.map((row) => [row.href, row]));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await expect(table.locator("th")).toHaveCount(width === 390 ? 3 : 7);
      await expect(table.locator("thead button")).toHaveCount(0);
      await expect(table.locator("th[aria-sort]")).toHaveCount(0);
      const order = () =>
        table
          .locator("tbody tr a")
          .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href")!));
      const initial = await order();
      await table
        .getByRole("columnheader", { name: width === 390 ? "Status" : "Index", exact: true })
        .click();
      expect(await order()).toEqual(initial);
      await expect(page.getByRole("menu")).toHaveCount(0);
      for (const mode of ["Handicap", "Rounds", "Balance", "Name"] as const) {
        await page.getByRole("button", { name: /^Sort:/ }).click();
        await page.getByRole("menuitemradio", { name: mode, exact: true }).click();
        await expect(table.locator("tbody tr")).toHaveCount(60);
        const links = await order();
        expect(new Set(links)).toEqual(new Set(initial));
        const records = links.map((href) => byHref.get(href)!);
        if (mode === "Name") {
          const names = records.map((row) => row.name);
          expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
        } else {
          const values = records.map((row) =>
            mode === "Handicap" ? row.handicap : mode === "Rounds" ? row.rounds : row.balance,
          );
          expect(values).toEqual([...values].sort((a, b) => (mode === "Handicap" ? a - b : b - a)));
        }
        await expect(table.locator("th[aria-sort]")).toHaveCount(0);
      }
      const geometry = await table.evaluate((element) => ({
        table: element.getBoundingClientRect().toJSON(),
        minWidth: getComputedStyle(element).minWidth,
        layout: getComputedStyle(element).tableLayout,
        viewport: innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        columns: [...element.querySelectorAll("thead th")].map((column) => ({
          text: column.textContent,
          rect: column.getBoundingClientRect().toJSON(),
        })),
        firstMember: element.querySelector("tbody a")!.getBoundingClientRect().toJSON(),
        firstAction: element.querySelector("tbody button")!.getBoundingClientRect().toJSON(),
        rows: [...element.querySelectorAll("tbody tr")]
          .slice(0, 2)
          .map((row) => row.getBoundingClientRect().toJSON()),
        heading: document.querySelector("main h1")!.getBoundingClientRect().toJSON(),
        metadata: document.querySelector(".golf-member-title p")!.getBoundingClientRect().toJSON(),
        metadataText: document.querySelector(".golf-member-title p")!.textContent,
      }));
      expect(geometry.table.width).toBe(width === 390 ? 334 : 888);
      expect(geometry.documentWidth).toBe(width);
      expect(geometry.minWidth).toBe("0px");
      expect(geometry.firstMember.width).toBeGreaterThan(width === 390 ? 180 : 260);
      expect(geometry.columns.at(-1)!.rect.width).toBeLessThan(45);
      expect(geometry.firstMember.height).toBe(36);
      expect(geometry.rows[0].height).toBe(56);
      expect(geometry.rows[1].top - geometry.rows[0].top).toBe(60);
      expect(geometry.metadataText).toContain("60 members");
      expect(geometry.metadataText).toContain("owed on house accounts");
      if (width === 1440) {
        expect(geometry.heading.y).toBeCloseTo(150, 1);
        expect(geometry.metadata.y).toBe(152);
        expect(geometry.metadata.height).toBe(20);
      }
      await expect(table.getByRole("button", { name: /^Actions for/ }).first()).toBeInViewport();
      await info.attach("passive-header-geometry", {
        body: JSON.stringify(geometry, null, 2),
        contentType: "application/json",
      });
      await info.attach("passive-header-directory", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      await page.getByRole("tab", { name: "Accounts", exact: true }).click();
      await expect(table.locator("thead button")).toHaveCount(0);
      await expect(table.locator("th[aria-sort]")).toHaveCount(0);
      await expect(table.locator("tbody tr")).toHaveCount(40);
      await info.attach("passive-header-accounts", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      expect(errors).toEqual([]);
    });
  }
}
