import { expect, test } from "@playwright/test";
for (const foundation of ["radix", "base"])
  for (const width of [1440, 390])
    for (const style of ["nova", "sera"])
      test(`Golf Requests ${foundation} ${width} ${style} preserves readable reference density and live status counts`, async ({
        page,
      }, info) => {
        await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        const preset = new URLSearchParams({
          preset: JSON.stringify({ primitive: foundation, style, mode: "light" }),
        });
        await page.goto(
          `${foundation === "base" ? "/base/" : "/"}#/template-preview/golf-robot-fleet/requests?${preset}`,
        );
        const main = page.locator('[data-golf-operations="requests"]');
        await expect(
          main.getByRole("heading", { name: "Requests", exact: true, level: 1 }),
        ).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await expect
          .poll(() => page.evaluate(() => !!localStorage.getItem("bricklane.golf-robot-fleet.v1")))
          .toBe(true);
        const before = await page.evaluate(() =>
          JSON.parse(localStorage.getItem("bricklane.golf-robot-fleet.v1")!),
        );
        const geometry = await main.evaluate((root) => {
          const heading = root.querySelector("h1")!;
          const metadata = root.querySelector(".golf-ops-heading p")!;
          return {
            heading: heading.getBoundingClientRect().toJSON(),
            metadata: {
              rect: metadata.getBoundingClientRect().toJSON(),
              fontSize: getComputedStyle(metadata).fontSize,
              lineHeight: getComputedStyle(metadata).lineHeight,
            },
            cards: [...root.querySelectorAll(".golf-ops-point")].map((card) => ({
              rect: card.getBoundingClientRect().toJSON(),
              padding: getComputedStyle(card).padding,
              titleSize: getComputedStyle(card.querySelector("strong")!).fontSize,
              docked: card.querySelector(".golf-ops-point-docked")?.textContent,
              serviceIcon: card.querySelectorAll(".golf-ops-point-icon svg").length,
            })),
            rows: [...root.querySelectorAll(".golf-ops-request-line")]
              .slice(0, 3)
              .map((row) => row.getBoundingClientRect().toJSON()),
            expandBounds: [...root.querySelectorAll(".golf-ops-request-line")]
              .slice(0, 3)
              .map((row) => ({
                button: row.querySelector("button")!.getBoundingClientRect().toJSON(),
                icon: row.querySelector("button svg")!.getBoundingClientRect().toJSON(),
                destination: row.querySelector("a")!.getBoundingClientRect().toJSON(),
              })),
            pageWidth: document.documentElement.scrollWidth,
          };
        });
        await info.attach("Requests real geometry", {
          body: JSON.stringify(geometry, null, 2),
          contentType: "application/json",
        });
        expect.soft(geometry.metadata.fontSize).toBe("14px");
        expect.soft(geometry.metadata.lineHeight).toBe("20px");
        expect.soft(geometry.heading.x).toBe(width === 390 ? 28 : 100);
        expect.soft(geometry.heading.y).toBe(width === 390 ? 76 : 150);
        expect.soft(geometry.metadata.rect.height).toBe(width === 390 ? 44 : 20);
        expect.soft(geometry.cards).toHaveLength(6);
        for (const card of geometry.cards) {
          expect.soft(Math.abs(card.rect.height - 166)).toBeLessThanOrEqual(0.5);
          expect.soft(card.padding).toBe("16px");
          expect.soft(card.titleSize).toBe("14px");
          expect.soft(card.docked).toContain("Docked");
          expect.soft(card.serviceIcon).toBe(1);
        }
        expect.soft(geometry.cards[0].rect.x).toBe(width === 390 ? 45 : 117);
        expect.soft(geometry.cards[0].rect.y).toBe(width === 390 ? 285 : 269);
        for (const row of geometry.rows)
          expect.soft(Math.abs(row.height - 76)).toBeLessThanOrEqual(0.5);
        for (const expand of geometry.expandBounds) {
          expect.soft(expand.button.width).toBeLessThanOrEqual(24.5);
          expect.soft(expand.button.height).toBeLessThanOrEqual(28.5);
          expect.soft(expand.button.right).toBeLessThanOrEqual(expand.destination.left - 4);
          expect.soft(expand.icon.right).toBeLessThanOrEqual(expand.destination.left - 4);
        }
        expect.soft(geometry.pageWidth).toBe(width);
        await info.attach("requests-initial", {
          body: await page.screenshot(),
          contentType: "image/png",
        });
        const choices = main.getByRole("group", { name: "Request status", exact: true });
        for (const status of ["New", "Preparing", "On the way"]) {
          const count = before.requests.filter(
            (request: { status: string }) => request.status === status,
          ).length;
          const option = choices.getByRole("button", { name: status, exact: true });
          expect.soft(await option.getAttribute("aria-description")).toBe(`${count} requests`);
          expect
            .soft(
              await option
                .locator(".golf-ops-choice-count")
                .textContent()
                .catch(() => null),
            )
            .toBe(String(count));
          await option.click();
          await expect(option).toHaveAttribute("aria-pressed", "true");
          await expect(main.locator(".golf-ops-request-row")).toHaveCount(count);
        }
        for (const label of ["All", "Done"])
          expect
            .soft(
              await choices
                .getByRole("button", { name: label, exact: true })
                .locator(".golf-ops-choice-count")
                .count(),
            )
            .toBe(0);
        await choices.getByRole("button", { name: "All", exact: true }).click();
        await expect(main.locator(".golf-ops-request-row")).toHaveCount(before.requests.length);
        await main.locator(".golf-ops-request-line").first().scrollIntoViewIfNeeded();
        await info.attach("requests-list", {
          body: await page.screenshot(),
          contentType: "image/png",
        });
        await choices.getByRole("button", { name: "New", exact: true }).click();
        const newCount = before.requests.filter(
          (request: { status: string }) => request.status === "New",
        ).length;
        await main
          .locator(".golf-ops-request-row")
          .first()
          .getByRole("button", { name: "Accept", exact: true })
          .click();
        await expect(main.locator(".golf-ops-request-row")).toHaveCount(newCount - 1);
        await expect(choices.getByRole("button", { name: "New", exact: true })).toHaveAttribute(
          "aria-description",
          `${newCount - 1} requests`,
        );
        await main.getByRole("button", { name: "Undo club change", exact: true }).click();
        await expect(choices.getByRole("button", { name: "New", exact: true })).toHaveAttribute(
          "aria-description",
          `${newCount} requests`,
        );
        expect(
          await page.evaluate(() =>
            JSON.parse(localStorage.getItem("bricklane.golf-robot-fleet.v1")!),
          ),
        ).toEqual(before);
        expect(errors).toEqual([]);
      });
