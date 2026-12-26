import { test, expect, type Page } from "@playwright/test";
import catalog from "../src/data/catalog.json" with { type: "json" };
const items = catalog.flatMap((c) => c.blocks);
function route(category: string, name?: RegExp) {
  const block = items.find((b) => b.category === category && (!name || name.test(b.name)))!;
  return `./#/preview/${block.group}/${block.category}/${block.id}`;
}
async function nativeBoard(page: Page, kind: number) {
  const read = () =>
    page.evaluate(
      (id) => JSON.parse(localStorage.getItem(`bricklane:whiteboard:whiteboard-${id}`) || "null"),
      kind,
    );
  await expect.poll(async () => Boolean((await read())?.elements.length)).toBe(true);
  return read();
}
async function nativeObject(page: Page, kind: number, id: string) {
  const scene = await nativeBoard(page, kind);
  const element = scene.elements.find((item: { id: string }) => item.id === id);
  const canvas = (await page
    .locator(".bricklane-whiteboard-engine canvas.interactive")
    .boundingBox())!;
  return {
    x: canvas.x + (element.x + scene.appState.scrollX) * scene.appState.zoom.value,
    y: canvas.y + (element.y + scene.appState.scrollY) * scene.appState.zoom.value,
    width: element.width * scene.appState.zoom.value,
    height: element.height * scene.appState.zoom.value,
    scale: scene.appState.zoom.value,
  };
}
async function selectNativeObject(page: Page, kind: number, id: string) {
  const bounds = await nativeObject(page, kind, id);
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
}
test("magic link form validates and changes to sent state", async ({ page }) => {
  await page.goto(route("auth", /Centered Magic Link/));
  await page.getByLabel("Work email", { exact: true }).fill("preview@example.com");
  await page.getByRole("button", { name: "Send magic link", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
  await expect(
    page.getByText("We sent a secure sign-in link to preview@example.com."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back to sign in" }).click();
  await expect(page.getByLabel("Work email", { exact: true })).toBeVisible();
});
test("label grid validates inline creation and preserves the new label", async ({ page }) => {
  await page.goto(route("editing"));
  await page.getByRole("button", { name: "Add label", exact: true }).click();
  await page.getByLabel("Label name", { exact: true }).fill("Engineering");
  await page.getByRole("button", { name: "Create label", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("already exists");
  await page.getByLabel("Label name", { exact: true }).fill("QA preview label");
  await page.getByRole("button", { name: "Create label", exact: true }).click();
  await expect(page.getByText("QA preview label", { exact: true })).toBeVisible();
});
test("calendar creates a visible event", async ({ page }) => {
  await page.goto(route("event-calendar"));
  await page
    .getByRole("toolbar", { name: "Calendar actions" })
    .getByRole("button", { name: "Add event", exact: true })
    .click();
  await page.getByLabel("Event title", { exact: true }).fill("QA release review");
  await page.getByLabel("Start date", { exact: true }).fill("2026-07-22");
  await page.getByRole("button", { name: "Create event", exact: true }).click();
  await expect(page.getByRole("button", { name: /QA release review/ })).toBeVisible();
});
test("AI composer sends a message and renders a demo answer", async ({ page }) => {
  await page.goto(route("ai-chat"));
  await page
    .getByRole("textbox", { name: "Message the assistant", exact: true })
    .fill("Summarize the release checklist");
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  const transcript = page.getByRole("region", { name: "Chat transcript", exact: true });
  await expect(
    transcript.getByText("Summarize the release checklist", { exact: true }),
  ).toBeVisible();
  await expect(transcript.getByText("Reply ready", { exact: true })).toHaveCount(1);
  await expect(
    transcript.getByText(/Release 4.2 focuses on everyday workspace reliability\./),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Message the assistant", exact: true }),
  ).toBeEmpty();
});
test("cart quantities update the order total", async ({ page }) => {
  await page.goto(route("shopping-cart"));
  const before = await page.locator(".isolated-preview").innerText();
  const increase = page.getByRole("button", { name: /Increase|Add one/ }).first();
  await increase.click();
  await expect
    .poll(async () => await page.locator(".isolated-preview").innerText())
    .not.toBe(before);
});
test("FAQ categories and accordion expose selected answers", async ({ page }) => {
  await page.goto(route("faq"));
  await page.getByRole("tab", { name: "Licensing", exact: true }).click();
  await expect(
    page.getByRole("button", {
      name: "Can one team use ReUI across multiple products?",
    }),
  ).toBeVisible();
  const question = page.getByRole("button", {
    name: "Can one team use ReUI across multiple products?",
  });
  await expect(question).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.getByRole("region", {
      name: "Can one team use ReUI across multiple products?",
    }),
  ).toContainText(/license|products|projects/i);
  await question.click();
  await expect(question).toHaveAttribute("aria-expanded", "false");
  await question.click();
  await expect(question).toHaveAttribute("aria-expanded", "true");
});

test("payment grid windows rows and loads another batch on scroll", async ({ page }) => {
  await page.goto(route("virtualization"));
  await expect(page.getByText("25 of 10,000 loaded", { exact: true })).toBeVisible();
  expect(await page.locator("tbody tr[data-row-id]").count()).toBeLessThan(28);
  await page.locator('[data-slot="data-grid-table-viewport"]').evaluate((element) => {
    element.scrollTop = element.scrollHeight;
    element.dispatchEvent(new Event("scroll"));
  });
  await expect(page.getByText("50 of 10,000 loaded", { exact: true })).toBeVisible();
  expect(await page.locator("tbody tr[data-row-id]").count()).toBeLessThan(28);
});

test("whiteboard draws shapes with undo, redo and SVG export", async ({ page }) => {
  await page.goto(route("whiteboard", /Design Review/));
  const canvas = page.getByRole("application", {
    name: "Checkout Review drawing canvas",
  });
  await expect(canvas).toBeVisible();
  const count = async () =>
    (await nativeBoard(page, 1)).elements.filter((item: { isDeleted: boolean }) => !item.isDeleted)
      .length;
  const before = await count();
  await page.getByRole("radio", { name: "Rectangle", exact: true }).click();
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.6, {
    steps: 5,
  });
  await page.mouse.up();
  await expect.poll(count).toBe(before + 1);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect.poll(count).toBe(before);
  await page.getByRole("button", { name: "Redo", exact: true }).click();
  await expect.poll(count).toBe(before + 1);
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Export SVG", exact: true }).click();
  expect((await download).suggestedFilename()).toBe("Checkout Review.svg");
});

test("sprint planning updates capacity, linked decisions and presentation", async ({ page }) => {
  await page.goto(route("whiteboard", /Sprint Planning/));
  await expect(page.getByText("26 of 31 pts", { exact: true })).toBeVisible();
  const beforePan = (await nativeBoard(page, 2)).appState;
  const nativeCanvas = page.locator(".bricklane-whiteboard-engine canvas.interactive");
  const area = (await nativeCanvas.boundingBox())!;
  await page.getByRole("radio", { name: "Hand", exact: true }).click();
  await page.mouse.move(area.x + area.width / 2, area.y + area.height * 0.8);
  await page.mouse.down();
  await page.mouse.move(area.x + area.width / 2 + 240, area.y + area.height * 0.8, { steps: 8 });
  await page.mouse.up();
  await expect
    .poll(async () => (await nativeBoard(page, 2)).appState.scrollX)
    .toBeCloseTo(beforePan.scrollX + 240 / beforePan.zoom.value, 1);
  await page.getByRole("radio", { name: "Selection", exact: true }).click();
  const card = "story-0-0";
  await selectNativeObject(page, 2, card);
  await page.getByRole("button", { name: "Estimate", exact: true }).click();
  await page.getByRole("radio", { name: "8", exact: true }).click();
  await page.getByRole("button", { name: "Reveal votes", exact: true }).click();
  await page.getByRole("button", { name: "Use 8 points", exact: true }).click();
  await expect(page.getByText("29 of 31 pts", { exact: true })).toBeVisible();
  await expect
    .poll(
      async () =>
        (await nativeBoard(page, 2)).elements.find(
          (item: { type: string; containerId?: string }) =>
            item.type === "text" && item.containerId === card,
        )?.text,
    )
    .toContain("8 pts");
  await expect(page.getByRole("dialog", { name: "Planning poker", exact: true })).toBeHidden();
  const zoomField = page.getByLabel("Zoom percentage", { exact: true });
  await zoomField.fill("40%");
  await zoomField.press("Tab");
  await expect.poll(async () => (await nativeObject(page, 2, card)).scale).toBe(0.4);
  await selectNativeObject(page, 2, card);
  const bounds = await nativeObject(page, 2, card);
  const parked = await nativeObject(page, 2, "lane3");
  const targetX = parked.x + parked.width / 2;
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await page.mouse.move(targetX, bounds.y + bounds.height / 2, {
    steps: 12,
  });
  await page.mouse.up();
  await expect(page.getByText("21 of 31 pts", { exact: true })).toBeVisible();
  await expect(page.getByText("19 pts parked", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Add to log", exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Apple Pay sheet · 8 pts");
  await page.getByRole("button", { name: "Mark done", exact: true }).last().click();
  await expect(page.getByRole("button", { name: "Done", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("tab", { name: "Plan", exact: true }).click();
  await page.getByRole("button", { name: "Add a card to Receipts", exact: true }).click();
  await page.getByLabel("Shape text", { exact: true }).fill("Tax receipt\n3 pts");
  await page.getByRole("button", { name: "Save text", exact: true }).click();
  await expect(page.getByText("24 of 31 pts", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Present", exact: true }).click();
  await expect(page.locator(".wb-root")).toHaveAttribute("data-presenting", "true");
  await expect(page.getByText("Presenting · Sprint Goal, 1 of 6", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Next frame", exact: true }).click();
  await expect(page.getByText("Presenting · Risks, 2 of 6", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "End", exact: true }).click();
  await expect(page.locator(".wb-root")).toHaveAttribute("data-presenting", "false");
});

for (const [id, name, panelLabel, cardId] of [
  ["whiteboard-1", "Checkout Review", "Board panel", "goal0"],
  ["whiteboard-2", "Sprint 42 Planning", "Planning panel", "story-0-0"],
]) {
  test(`${id} keeps notes readable and supports panning on a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 720 });
    await page.goto(`./#/preview/application/whiteboard/${id}`);
    await page.getByRole("button", { name: panelLabel, exact: true }).click();
    const canvas = page.getByRole("application", {
      name: `${name} drawing canvas`,
    });
    const kind = Number(id.slice(-1));
    // The reference's native 240-unit notes and 20px text stay at 60% on phones.
    await expect.poll(async () => (await nativeObject(page, kind, cardId)).scale).toBe(0.6);
    await expect
      .poll(async () => (await nativeObject(page, kind, cardId)).width)
      .toBeCloseTo(144, 1);
    expect((await nativeObject(page, kind, cardId)).width).toBeGreaterThan(130);
    await page.getByRole("radio", { name: "Hand", exact: true }).click();
    for (let attempt = 0; attempt < 4; attempt++) {
      const bounds = await nativeObject(page, kind, cardId);
      const delta = Math.max(-300, Math.min(300, 40 - bounds.x));
      if (Math.abs(delta) < 2) break;
      const previousX = bounds.x;
      const startX = delta > 0 ? 45 : 345;
      await page.mouse.move(startX, 590);
      await page.mouse.down();
      await page.mouse.move(startX + delta, 590, { steps: 6 });
      await page.mouse.up();
      await expect.poll(async () => (await nativeObject(page, kind, cardId)).x).not.toBe(previousX);
    }
    await page.getByRole("radio", { name: "Selection", exact: true }).click();
    const scene = await nativeBoard(page, kind);
    const note = scene.elements.find((item: { id: string }) => item.id === cardId);
    const label = scene.elements.find(
      (item: { type: string; containerId: string }) =>
        item.type === "text" && item.containerId === note.id,
    );
    expect(label.text.length).toBeGreaterThan(0);
    expect(label.fontSize * scene.appState.zoom.value).toBeGreaterThanOrEqual(12);
    await selectNativeObject(page, kind, cardId);
    await page.keyboard.press("Enter");
    const textEditor = page.locator(".excalidraw-wysiwyg");
    await expect(textEditor).toHaveValue(label.text);
    await textEditor.fill(`${label.text} · edited`);
    await page.keyboard.press("Escape");
    await expect
      .poll(
        async () =>
          (await nativeBoard(page, kind)).elements.find(
            (item: { id: string }) => item.id === label.id,
          ).originalText,
      )
      .toBe(`${label.text} · edited`);
    const before = await nativeObject(page, kind, cardId);
    await page.getByRole("radio", { name: "Hand", exact: true }).click();
    await page.mouse.move(230, 590);
    await page.mouse.down();
    await page.mouse.move(280, 620, { steps: 6 });
    await page.mouse.up();
    await expect
      .poll(async () => (await nativeObject(page, Number(id.slice(-1)), cardId)).x - before.x)
      .toBeGreaterThan(45);
    await expect(canvas).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
}
