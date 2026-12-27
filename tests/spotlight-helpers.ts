import { expect, type Locator } from "@playwright/test";

export async function closeAndRestore(trigger: Locator, title: string) {
  const page = trigger.page();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: title, exact: true })).toBeHidden();
  await expect(trigger).toBeFocused();
}

export async function readRatings(root: Locator) {
  const reviews = root.getByRole("button", { name: "4 reviews" });
  await expect(root.getByRole("img", { name: "4.5 out of 5 stars" })).toBeVisible();
  await reviews.click();
  const modal = root.page().getByRole("dialog", { name: "Sample reviews" });
  await expect(modal.getByRole("listitem")).toHaveCount(4);
  await closeAndRestore(reviews, "Sample reviews");
}

export async function quickStart(root: Locator, name: string) {
  const trigger = root.getByRole("button", { name, exact: true });
  await trigger.click();
  const modal = root.page().getByRole("dialog", { name: "Bricklane quick start" });
  await expect(modal.getByRole("heading", { name: "Choose a starting point" })).toBeVisible();
  await closeAndRestore(trigger, "Bricklane quick start");
}

export async function useRegistry(root: Locator, name: string) {
  const trigger = root.getByRole("button", { name, exact: true });
  await trigger.click();
  const modal = root.page().getByRole("dialog", { name: "Bricklane registry" });
  await modal.getByRole("tab", { name: "Badge" }).click();
  await expect(modal.getByText("Approved")).toBeVisible();
  await modal.getByRole("tab", { name: "Switch" }).click();
  const toggle = modal.getByRole("switch", { name: "Show previews" });
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(toggle).toBeChecked();
  await closeAndRestore(trigger, "Bricklane registry");
}

export async function openDemo(root: Locator, people = false) {
  const page = root.page();
  const button = root.getByRole("button", { name: "Open interactive console", exact: true });
  await button.click();
  const modal = page.getByRole("dialog", { name: "Interactive console" });
  await expect(modal.getByText(people ? "Team members" : "Revenue", { exact: true })).toBeVisible();
  await modal.getByRole("button", { name: "Period 1, 28 events" }).click();
  await expect(modal.getByRole("status")).toContainText("28 events recorded");
  await modal.getByRole("button", { name: "Dismiss console message" }).click();
  await expect(modal.getByRole("status")).toHaveCount(0);
  await closeAndRestore(button, "Interactive console");
}

type TourSlide = readonly [title: string, caption: string, detail: string];

export async function verifyTour(root: Locator, slides: readonly TourSlide[], side = false) {
  const page = root.page();
  const tour = root.locator(".spotlight-tour");
  const tabs = tour
    .getByRole("tablist", { name: side ? "Registry features" : "Registry tour" })
    .getByRole("tab");
  const playing = (on: boolean) => expect(tour).toHaveAttribute("data-playing", String(on));
  const active = async ([title, caption, detail]: TourSlide) => {
    const tab = tour.getByRole("tab", { name: title, exact: true });
    await expect(tab).toHaveAttribute("aria-selected", "true");
    const panel = tour.getByRole("tabpanel");
    await expect(panel).toHaveCount(1);
    const figure = panel.getByRole("img", { name: caption, exact: true });
    await expect(figure).toBeVisible();
    await expect(figure).toContainText(detail);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  };
  const first = slides[0];
  const last = slides[slides.length - 1];
  await expect(tabs).toHaveCount(slides.length);
  await expect(tour).toHaveAttribute("data-orientation", side ? "vertical" : "horizontal");
  await expect(tour).toHaveAttribute("data-motion", "reduce");
  await expect(root.getByRole("button", { name: "Pause slideshow" })).toHaveCount(0);
  await playing(false);
  await page.clock.install();
  await page.clock.fastForward(10000);
  await active(first);
  await page.mouse.move(1, 1);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await playing(true);
  await page.clock.fastForward(5001);
  await active(slides[1]);
  await tour.getByRole("tabpanel").hover();
  await playing(false);
  await page.clock.fastForward(10000);
  await active(slides[1]);
  await page.mouse.move(1, 1);
  await playing(true);
  await page.clock.fastForward(5001);
  await active(slides[2]);

  await tabs.first().focus();
  await playing(false);
  await tabs.first().press("Enter");
  await active(first);
  for (const [index, slide] of slides.entries()) {
    if (!index) continue;
    await page.keyboard.press(side ? "ArrowDown" : "ArrowRight");
    await expect(tabs.nth(index)).toBeFocused();
    await active(slide);
  }
  await page.clock.fastForward(10000);
  await active(last);
  const pause = root.getByRole("button", { name: "Pause slideshow" });
  await pause.click();
  await page.mouse.move(1, 1);
  await playing(false);
  await page.clock.fastForward(10000);
  await active(last);
  await root.getByRole("button", { name: "Resume slideshow" }).click();
  await page.mouse.move(1, 1);
  await playing(true);
  await page.clock.fastForward(side ? 5001 : 2001);
  await active(first);
  await pause.click();
  await tabs.nth(1).click();
  await openDemo(root, side);
  await page.clock.fastForward(10000);
  await playing(false);
  await active(slides[1]);
}
