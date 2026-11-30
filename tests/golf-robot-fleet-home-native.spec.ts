import { expect, test } from "@playwright/test";
for (const primitive of ["radix", "base"] as const)
  for (const style of ["nova", "sera"] as const)
    for (const width of [390, 1440])
      test(`Golf ${primitive} ${style} ${width} native homepage and local club`, async ({
        page,
      }, info) => {
        const errors: string[] = [];
        const referenceMedia: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("console", (m) => {
          if (["error", "warning"].includes(m.type())) errors.push(m.text());
        });
        page.on("request", (r) => {
          if (
            ["image", "font", "media"].includes(r.resourceType()) &&
            new URL(r.url()).hostname.endsWith("reui.io")
          )
            referenceMedia.push(r.url());
        });
        await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
        const media = page.waitForResponse((r) =>
          /golf-robot-fleet-course-.*\.webp$/.test(r.url()),
        );
        const preset = new URLSearchParams({
          preset: JSON.stringify({ primitive, style, mode: "dark" }),
        });
        await page.goto(
          `${primitive === "base" ? "/base/" : "/"}?style=${style}#/template-preview/golf-robot-fleet/dashboard?${preset}`,
        );
        const response = await media;
        expect((await response.body()).byteLength).toBe(598164);
        expect(response.headers()["content-type"]).toContain("image/webp");
        const root = page.locator(".golf-robot-fleet");
        await expect(root).toBeVisible();
        await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
        await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
        await expect(root).toHaveCSS("font-family", /Inter/);
        await expect(root.getByRole("tab", { name: "Live", exact: true })).toHaveCSS(
          "background-color",
          "rgb(200, 244, 70)",
        );
        await page.locator(".golf-map-world img").evaluate((img: HTMLImageElement) => img.decode());
        expect(
          await page
            .locator(".golf-map-world img")
            .evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight]),
        ).toEqual([1672, 941]);
        await expect(
          root.getByRole("region", { name: "Around the club", exact: true }),
        ).toContainText("60");
        const snapshot = () =>
          page.evaluate(() => JSON.parse(localStorage.getItem("bricklane.golf-robot-fleet.v1")!));
        const before = await snapshot();
        expect(before.robots).toHaveLength(54);
        expect(before.shopSales).toHaveLength(65);
        expect(before.teeTimes).toHaveLength(69);
        await page.screenshot({ path: info.outputPath("01-live.png") });
        const accept = root.getByRole("button", {
          name: "Accept JD-5201 for Rowan Hale",
          exact: true,
        });
        await accept.click();
        await expect(accept).toHaveCount(0);
        expect((await snapshot()).requests[0].status).toBe("Preparing");
        await root.getByRole("button", { name: "Undo club change", exact: true }).click();
        await expect(accept).toBeVisible();
        expect(await snapshot()).toEqual(before);
        for (const view of ["Operations", "Service", "Course"]) {
          await root.getByRole("tab", { name: view, exact: true }).click();
          await expect(root.getByRole("tab", { name: view, exact: true })).toHaveAttribute(
            "aria-selected",
            "true",
          );
          const expanded = root.locator(".golf-expanded-panel");
          await expect(expanded).toHaveAttribute("aria-label", view);
          await expect(expanded).toContainText(
            view === "Operations"
              ? "Pace of play"
              : view === "Service"
                ? "Service points"
                : "Course conditions",
          );
          await page.screenshot({ path: info.outputPath(`02-${view.toLowerCase()}.png`) });
        }
        await root.getByRole("tab", { name: "Live", exact: true }).click();
        if (width === 390) {
          await root
            .locator(".golf-dashboard-tabs")
            .evaluate((el) => el.scrollTo(0, el.scrollHeight));
          await expect(
            root.getByRole("region", { name: "Juniper Dunes live course map", exact: true }),
          ).toBeVisible();
          const hole = root.getByRole("button", { name: "Hole 14, +14 min", exact: true });
          await expect(hole).toBeInViewport();
          await page.screenshot({ path: info.outputPath("03-phone-map.png") });
        }
        const next = root.getByRole("button", { name: "Next hole", exact: true });
        await next.click();
        await expect(
          root.getByRole("group", { name: "Selected hole 15", exact: true }),
        ).toBeVisible();
        await root.getByRole("button", { name: "Previous hole", exact: true }).click();
        await expect(
          root.getByRole("group", { name: "Selected hole 14", exact: true }),
        ).toBeVisible();
        const oldTransform = await page
          .locator(".golf-map-world")
          .evaluate((el) => getComputedStyle(el).transform);
        await root.getByRole("button", { name: "Zoom in", exact: true }).click();
        expect(
          await page.locator(".golf-map-world").evaluate((el) => getComputedStyle(el).transform),
        ).not.toBe(oldTransform);
        await root.getByRole("button", { name: "Zoom out", exact: true }).click();
        const layer = root
          .getByRole("group", { name: "Course map layers", exact: true })
          .getByRole("button", { name: "Caddies 22", exact: true });
        await layer.click();
        await expect(layer).toHaveAttribute("aria-pressed", "true");
        await expect(
          root
            .locator(".golf-map")
            .getByRole("button", { name: "Caddie 01, Caddie, Working", exact: true }),
        ).toHaveCount(1);
        await layer.click();
        await expect(
          root
            .locator(".golf-map")
            .getByRole("button", { name: "Caddie 01, Caddie, Working", exact: true }),
        ).toHaveCount(0);
        await root.getByRole("button", { name: /^Beacon Ask about/ }).click();
        const beacon = page.getByRole("dialog", { name: "Beacon", exact: true });
        await expect(beacon).toBeVisible();
        await beacon
          .getByRole("textbox", { name: "Ask Beacon", exact: true })
          .fill("Which robot is stuck?");
        await beacon.getByRole("button", { name: "Send to Beacon", exact: true }).click();
        await expect(
          beacon.getByRole("log", { name: "Club assistant conversation", exact: true }),
        ).toContainText("Dunelet");
        await page.screenshot({ path: info.outputPath("04-beacon.png") });
        await page.keyboard.press("Escape");
        await expect(beacon).toHaveCount(0);
        const search = root.getByRole("button", {
          name: "Search members, tee times, robots",
          exact: true,
        });
        await search.click();
        const command = page.getByRole("dialog", { name: "Search the club", exact: true });
        await command.getByRole("combobox").fill("Dunelet");
        await command.getByRole("option", { name: /Dunelet/ }).click();
        const robot = page.getByRole("dialog", { name: "Dunelet", exact: true });
        await expect(robot).toBeVisible();
        await expect(robot).toContainText("Track inspection required");
        await page.keyboard.press("Escape");
        await expect(robot).toHaveCount(0);
        await expect(search).toBeFocused();
        if (width === 390)
          await root
            .locator(".golf-dashboard-tabs")
            .evaluate((element) => element.scrollTo(0, element.scrollHeight));
        const markerLabel = await root.locator(".golf-map .golf-marker").evaluateAll(
          (elements, names: string[]) => {
            for (const element of elements) {
              const label = element.getAttribute("aria-label") ?? "";
              if (!names.some((name) => label.startsWith(`${name},`))) continue;
              const rect = element.getBoundingClientRect();
              if (
                rect.x >= 0 &&
                rect.y >= 0 &&
                rect.right <= innerWidth &&
                rect.bottom <= innerHeight &&
                element.contains(
                  document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2),
                )
              )
                return label;
            }
            return null;
          },
          before.robots.map((robot: { name: string }) => robot.name),
        );
        expect(markerLabel).not.toBeNull();
        const markerName = markerLabel!.split(",")[0];
        await root.getByRole("button", { name: markerLabel!, exact: true }).click();
        const openRobot = page.getByRole("link", { name: `Open ${markerName}`, exact: true });
        await expect(openRobot).toHaveAttribute("href", /\/robots\/golf-robot-\d+/);
        await openRobot.click();
        await expect(
          page.locator(".golf-ops").getByRole("heading", { name: markerName, exact: true }),
        ).toBeVisible();
        await root.getByRole("link", { name: "Juniper Dunes home", exact: true }).click();
        await expect(
          root.getByRole("region", { name: "Around the club", exact: true }),
        ).toBeVisible();
        expect(await snapshot()).toEqual(before);
        const account = root.getByRole("button", {
          name: "Account menu for Ada Cypress",
          exact: true,
        });
        await account.click();
        await expect(
          page.getByRole("menuitem", { name: "Juniper Dunes club profile", exact: true }),
        ).toHaveAttribute("href", /\/settings\/profile(?:\?|$)/);
        await page.keyboard.press("Escape");
        await expect(account).toBeFocused();
        await page.reload();
        await expect(
          root.getByRole("heading", { name: "Juniper Dunes today", exact: true }),
        ).toHaveCount(1);
        expect(await snapshot()).toEqual(before);
        expect(errors).toEqual([]);
        expect(referenceMedia).toEqual([]);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
        ).toBeLessThanOrEqual(0.5);
        await info.attach("golf-proof", {
          body: JSON.stringify({
            primitive,
            style,
            width,
            before,
            errors,
            referenceMedia,
            bytes: 598164,
          }),
          contentType: "application/json",
        });
      });
