import { test, expect } from "@playwright/test";

const styles = ["nova", "vega", "maia", "lyra", "mira", "luma", "sera", "rhea"] as const;

test.use({ actionTimeout: 5000 });

for (const primitive of ["radix", "base"] as const) {
  for (const style of styles) {
    for (const width of [390, 1440]) {
      test(`meeting footer keeps complete labels and reachable actions in ${primitive}/${style} at ${width}px`, async ({
        page,
        baseURL,
      }, info) => {
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.setViewportSize({ width, height: 1000 });
        const entry = new URL(primitive === "base" ? "./base/" : "./", baseURL);
        const preset = encodeURIComponent(JSON.stringify({ primitive, style, mode: "light" }));
        entry.hash = `/preview/application/schedule/schedule-3?preset=${preset}`;
        await page.goto(entry.href);

        const frame = page.getByRole("region", { name: "Meeting scheduler" });
        const footer = frame.locator(".sr-meeting-footer");
        const schedule = footer.getByRole("button", { name: "Schedule meeting", exact: true });
        const cancel = footer.getByRole("button", { name: "Cancel", exact: true });
        await expect(frame).toHaveAttribute("data-slot", "frame");
        await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
        await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
        await expect(schedule).toBeVisible();
        await schedule.scrollIntoViewIfNeeded();

        const geometry = await footer.evaluate((element) => {
          const bounds = element.getBoundingClientRect();
          const computed = getComputedStyle(element);
          const left = bounds.left + parseFloat(computed.paddingLeft);
          const right = bounds.right - parseFloat(computed.paddingRight);
          return {
            width: bounds.width,
            scrollWidth: element.scrollWidth,
            left,
            right,
            buttons: [...element.querySelectorAll("button")].map((button) => {
              const box = button.getBoundingClientRect();
              const range = document.createRange();
              range.selectNodeContents(button);
              const text = range.getBoundingClientRect();
              const style = getComputedStyle(button);
              const middle = box.top + box.height / 2;
              const ownsPoint = (x: number) => {
                const hit = document.elementFromPoint(x, middle);
                return hit === button || (hit !== null && button.contains(hit));
              };
              return {
                label: button.textContent,
                left: box.left,
                right: box.right,
                textLeft: text.left,
                textRight: text.right,
                height: box.height,
                textTransform: style.textTransform,
                leftHit: ownsPoint(box.left + 3),
                rightHit: ownsPoint(box.right - 3),
              };
            }),
          };
        });
        await info.attach("meeting-footer-geometry", {
          body: JSON.stringify(geometry, null, 2),
          contentType: "application/json",
        });
        await info.attach("meeting-footer", {
          body: await footer.screenshot(),
          contentType: "image/png",
        });

        expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.width + 1);
        expect(geometry.buttons).toHaveLength(2);
        for (const button of geometry.buttons) {
          expect(button.left, `${button.label}: button left`).toBeGreaterThanOrEqual(
            geometry.left - 1,
          );
          expect(button.right, `${button.label}: button right`).toBeLessThanOrEqual(
            geometry.right + 1,
          );
          expect(button.textLeft, `${button.label}: complete label left`).toBeGreaterThanOrEqual(
            button.left,
          );
          expect(button.textRight, `${button.label}: complete label right`).toBeLessThanOrEqual(
            button.right,
          );
          expect(button.leftHit, `${button.label}: left edge hit`).toBe(true);
          expect(button.rightHit, `${button.label}: right edge hit`).toBe(true);
          if (style === "sera") {
            expect(button.height, "Sera keeps its actual button height").toBe(40);
            expect(button.textTransform, "Sera keeps its actual uppercase label").toBe("uppercase");
          }
        }

        await page.getByPlaceholder("e.g. Weekly standup").fill("Team check-in");
        const size = await schedule.boundingBox();
        expect(size).not.toBeNull();
        await schedule.click({ position: { x: size!.width - 3, y: size!.height / 2 } });
        await expect(footer.getByRole("button", { name: "Scheduled", exact: true })).toBeDisabled();
        await expect(page.getByPlaceholder("e.g. Weekly standup")).toHaveValue("Team check-in");
        await cancel.click();
        await expect(page.getByPlaceholder("e.g. Weekly standup")).toHaveValue("");
        await expect(schedule).toBeEnabled();
        await schedule.focus();
        await page.keyboard.press("Enter");
        await expect(footer.getByRole("button", { name: "Scheduled", exact: true })).toBeDisabled();
        expect(errors).toEqual([]);
      });
    }
  }
}
