import { expect, test } from "@playwright/test";
for (const primitive of ["radix", "base"] as const)
  for (const style of ["nova", "sera"] as const)
    for (const width of [390, 1440])
      test(`Golf overlay ${primitive} ${style} ${width} releases a closed layer and preserves its open neighbour`, async ({
        page,
      }, info) => {
        await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        const preset = new URLSearchParams({
          preset: JSON.stringify({ primitive, style, mode: "dark" }),
        });
        await page.goto(
          `${primitive === "base" ? "/base/" : "/"}#/template-preview/golf-robot-fleet/dashboard?${preset}`,
        );
        const root = page.locator(".golf-robot-fleet");
        const search = root.getByRole("button", {
          name: "Search members, tee times, robots",
          exact: true,
        });
        await expect(search).toBeVisible();
        const holdSearchExit = primitive === "base" && style === "sera" && width === 390;
        if (holdSearchExit) {
          // Reproduce a search exit that completes after the user reopens a map marker.
          await page.addStyleTag({
            content:
              ".golf-search-dialog[data-closed] { animation-play-state: paused !important; }",
          });
        }
        await page.evaluate(() => {
          const proof = {
            armed: false,
            searchFocusCount: 0,
            focus: null as null | {
              closed: { slot: string | null; pointerEvents: string; portal: string | null }[];
            },
            stack: [] as {
              openPointerEvents: string;
              openPortal: string | null;
              closedPortal: string | null;
            }[],
          };
          Object.defineProperty(window, "__golfOverlayProof", { value: proof });
          const snapshotStack = () => {
            const sheet = document.querySelector("[data-base-ui-portal] > .golf-sheet[data-open]");
            const closedSearch = document.querySelector(
              "[data-base-ui-portal] > .golf-search-dialog[data-closed]",
            );
            if (!sheet || !closedSearch || proof.stack.length >= 50) return;
            const overlay = sheet.parentElement?.querySelector(
              ':scope > [data-slot="sheet-overlay"]',
            );
            if (overlay)
              proof.stack.push({
                openPointerEvents: getComputedStyle(overlay).pointerEvents,
                openPortal: sheet.parentElement?.id ?? null,
                closedPortal: closedSearch.parentElement?.id ?? null,
              });
          };
          new MutationObserver(snapshotStack).observe(document.body, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ["data-open", "data-closed", "data-state"],
          });
          document.addEventListener(
            "focusin",
            (event) => {
              if (
                !proof.armed ||
                (event.target as Element).getAttribute("aria-label") !==
                  "Search members, tee times, robots"
              )
                return;
              proof.searchFocusCount++;
              const closed = [
                ...document.querySelectorAll(
                  "[data-base-ui-portal] > .golf-sheet[data-closed], [data-base-ui-portal] > .golf-search-dialog[data-closed]",
                ),
              ].flatMap((popup) => {
                const overlay = popup.parentElement?.querySelector(
                  popup.classList.contains("golf-sheet")
                    ? ':scope > [data-slot="sheet-overlay"][data-closed]'
                    : ':scope > [data-slot="dialog-overlay"][data-closed]',
                );
                return overlay
                  ? [
                      {
                        slot: overlay.getAttribute("data-slot"),
                        pointerEvents: getComputedStyle(overlay).pointerEvents,
                        portal: popup.parentElement?.id ?? null,
                      },
                    ]
                  : [];
              });
              proof.focus = { closed };
            },
            true,
          );
        });
        await search.click();
        const command = page.getByRole("dialog", { name: "Search the club", exact: true });
        await command.getByRole("combobox").fill("Dunelet");
        await command.getByRole("option", { name: /Dunelet/ }).click();
        const sheet = page
          .locator('.golf-sheet[data-state="open"]')
          .filter({ has: page.locator('[data-slot="sheet-title"]', { hasText: "Dunelet" }) });
        await expect(sheet).toBeVisible();
        // The real Search -> robot handoff leaves a closing search portal beside the open sheet.
        const openGuard = await sheet.evaluate((element) => {
          const overlay = element.parentElement?.querySelector(
            ':scope > [data-slot="sheet-overlay"]',
          );
          return overlay
            ? {
                open: overlay.hasAttribute("data-open"),
                closed: overlay.hasAttribute("data-closed"),
                pointerEvents: getComputedStyle(overlay).pointerEvents,
              }
            : null;
        });
        if (primitive === "base")
          expect(openGuard).toEqual({ open: true, closed: false, pointerEvents: "auto" });
        if (style === "sera" && width === 1440) {
          await expect(page.locator(".golf-search-dialog")).toHaveCount(0);
          const sheetAction = sheet.getByRole("button", { name: "Send to barn", exact: true });
          await sheetAction.focus();
          await page.keyboard.press("Control+k");
          await expect(command.getByRole("combobox")).toBeFocused();
          await page.keyboard.press("Escape");
          await expect(sheetAction).toBeFocused();
        }
        await page.evaluate(() => {
          (
            window as unknown as { __golfOverlayProof: { armed: boolean } }
          ).__golfOverlayProof.armed = true;
        });
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog", { name: "Dunelet", exact: true })).toHaveCount(0);
        await expect(search).toBeFocused();
        const proof = await page.evaluate(
          () =>
            (
              window as unknown as {
                __golfOverlayProof: {
                  searchFocusCount: number;
                  focus: { closed: { pointerEvents: string }[] } | null;
                  stack: { openPointerEvents: string; openPortal: string; closedPortal: string }[];
                };
              }
            ).__golfOverlayProof,
        );
        await info.attach("Golf closed and open portal proof", {
          body: JSON.stringify({ openGuard, proof }, null, 2),
          contentType: "application/json",
        });
        expect(proof.focus).not.toBeNull();
        for (const closed of proof.focus!.closed) expect.soft(closed.pointerEvents).toBe("none");
        if (primitive === "base") expect(proof.stack.length).toBeGreaterThan(0);
        for (const stack of proof.stack) {
          expect(stack.openPointerEvents).toBe("auto");
          expect(stack.openPortal).not.toBe(stack.closedPortal);
        }
        if (width === 390)
          await root
            .locator(".golf-dashboard-tabs")
            .evaluate((element) => element.scrollTo(0, element.scrollHeight));
        const marker = await root
          .locator(".golf-map .golf-marker:not(.golf-request-marker)")
          .evaluateAll((elements) => {
            for (const element of elements) {
              const rect = element.getBoundingClientRect();
              const x = rect.x + rect.width / 2,
                y = rect.y + rect.height / 2;
              if (
                rect.x >= 0 &&
                rect.y >= 0 &&
                rect.right <= innerWidth &&
                rect.bottom <= innerHeight &&
                element.contains(document.elementFromPoint(x, y))
              )
                return { label: element.getAttribute("aria-label")!, x, y };
            }
            return null;
          });
        expect(marker).not.toBeNull();
        await page.mouse.click(marker!.x, marker!.y);
        const name = marker!.label.split(",")[0];
        const link = page.getByRole("link", { name: `Open ${name}`, exact: true });
        await expect(link).toHaveAttribute("href", /\/robots\/golf-robot-\d+/);
        if (holdSearchExit) {
          await expect(link).toBeFocused();
          const outgoingSearch = page.locator(".golf-search-dialog[data-closed]");
          await outgoingSearch.evaluate((element) => {
            for (const animation of element.getAnimations()) animation.finish();
          });
          await expect(outgoingSearch).toHaveCount(0);
          await expect(link).toBeFocused();
        }
        await link.click();
        await expect(
          page.locator(".golf-ops").getByRole("heading", { name, exact: true }),
        ).toBeVisible();
        if (holdSearchExit) {
          const searchFocusCount = await page.evaluate(
            () =>
              (window as unknown as { __golfOverlayProof: { searchFocusCount: number } })
                .__golfOverlayProof.searchFocusCount,
          );
          expect(searchFocusCount).toBe(proof.searchFocusCount);
        }
        expect(errors).toEqual([]);
        await info.attach("native marker destination", {
          body: await page.screenshot(),
          contentType: "image/png",
        });
      });
