import { expect, test, type Locator, type Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });

const examples = [
  {
    id: 1,
    name: "Bug Triage",
    action: "New task",
    noun: "task",
    label: "Issue title",
    visible: 14,
  },
  {
    id: 2,
    name: "Collapsible Columns",
    action: "New card",
    noun: "card",
    label: "Card title",
    visible: 7,
  },
  {
    id: 3,
    name: "Sales Pipeline",
    action: "New deal",
    noun: "deal",
    label: "Account",
    visible: 10,
  },
  {
    id: 4,
    name: "Feature Roadmap Votes",
    action: "New feature",
    noun: "feature",
    label: "Feature",
    visible: 15,
  },
  {
    id: 5,
    name: "Progress Ring Workflow",
    action: "New task",
    noun: "task",
    label: "Task title",
    visible: 8,
  },
  {
    id: 6,
    name: "Support Escalations",
    action: "Ticket",
    noun: "ticket",
    label: "Subject",
    visible: 13,
  },
  {
    id: 7,
    name: "Renewals Risk",
    action: "New renewal",
    noun: "renewal",
    label: "Account",
    visible: 12,
  },
  {
    id: 8,
    name: "Release Readiness",
    action: "New change",
    noun: "change",
    label: "Change title",
    visible: 15,
  },
  {
    id: 9,
    name: "Recruiting Pipeline",
    action: "Add candidate",
    noun: "candidate",
    label: "Candidate name",
    visible: 15,
  },
  {
    id: 10,
    name: "Access Review",
    action: "New review",
    noun: "review",
    label: "Application",
    visible: 10,
  },
] as const;

type Example = (typeof examples)[number];

async function fits(board: Locator) {
  expect(await board.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
  expect(await board.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  const viewport = board.getByRole("region", { name: / columns$/ });
  if (await viewport.evaluate((node) => node.clientWidth < 700))
    expect(await viewport.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
}

async function openBoard(page: Page, primitive: "base" | "radix", width: number, example: Example) {
  const style = width < 640 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: width === 320 ? "dark" : "light" }),
  });
  await page.setViewportSize({ width, height: width === 320 ? 680 : width === 390 ? 844 : 1000 });
  const root = primitive === "base" ? "./base/" : "./";
  await page.goto(
    root + "#/preview/application/kanban-board/kanban-board-" + example.id + "?" + preset,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const board = page.getByRole("region", { name: example.name, exact: true });
  const lanes = board.locator('[data-slot="kanban-column"]');
  await expect(lanes).toHaveCount(example.id === 2 ? 8 : 6);
  await expect(board.getByRole("article")).toHaveCount(example.visible);
  await fits(board);
  if (width === 1440) {
    const viewport = board.getByRole("region", { name: / columns$/ });
    const bounds = await viewport.boundingBox();
    if (!bounds) throw new Error("Missing board viewport");
    const expected = [1180, 1180, 1240, 1240, 1180, 1280, 1240, 1280, 1392, 1280][example.id - 1];
    expect(bounds.width).toBe(expected);
    expect(bounds.x).toBe((width - expected) / 2);
    if (example.id === 9) {
      const fifth = await lanes.nth(4).boundingBox();
      if (!fifth) throw new Error("Missing recruiting lane");
      const visible = bounds.x + bounds.width - fifth.x;
      expect(visible).toBeGreaterThan(100);
      expect(visible).toBeLessThan(fifth.width);
    }
  }
  if (width === 390 && example.id === 6) {
    const title = await board.getByRole("heading", { level: 1 }).boundingBox();
    const controls = await button(board, "Filters").boundingBox();
    if (!title || !controls) throw new Error("Missing ticket controls");
    expect(controls.y).toBeGreaterThan(title.y + title.height);
  }
  return { board, lanes };
}

function button(scope: Locator, name: string) {
  return scope.getByRole("button", { name, exact: true });
}

async function drag(page: Page, board: Locator, from: Locator, to: Locator) {
  await from.hover();
  const source = await from.boundingBox();
  const destination = await to.boundingBox();
  if (!source || !destination) throw new Error("No drag target");
  const x = source.x + source.width / 2;
  const y = source.y + source.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 17, y, { steps: 3 });
  await expect(board.locator('[data-slot="kanban"]')).toHaveAttribute("data-dragging", "true");
  await page.mouse.move(
    destination.x + destination.width / 2,
    destination.y + destination.height / 2,
    { steps: 14 },
  );
  await page.mouse.up();
  await expect(board.locator('[data-slot="kanban"]')).toHaveAttribute("data-dragging", "false");
}

async function exerciseOrder(page: Page, board: Locator, lanes: Locator, width: number) {
  const first = lanes.nth(0);
  const second = lanes.nth(1);
  const initialCard = first.getByRole("article").first();
  const title = await initialCard.getAttribute("aria-label");
  if (!title) throw new Error("Missing title");
  const card = board.getByRole("article", { name: title, exact: true });
  const handle = button(card, "Edit " + title);
  const moved = second.getByRole("article", { name: title, exact: true });
  const undo = button(board, "Undo change");
  if (width === 1440) {
    await drag(page, board, handle, second.getByRole("article").first());
  } else {
    await handle.press("Alt+ArrowRight");
  }
  await expect(moved).toBeVisible();
  await undo.click();
  await expect(moved).toHaveCount(0);
  await button(board, "Redo change").click();
  await expect(moved).toBeVisible();
  await undo.click();
  await expect(first.getByRole("article", { name: title, exact: true })).toBeVisible();
  const name = await first.getAttribute("aria-label");
  const col = first.locator('[data-slot="kanban-column-handle"]');
  if (width === 1440)
    await drag(page, board, col, second.locator('[data-slot="kanban-column-handle"]'));
  else await col.press("Alt+ArrowRight");
  await expect(second).toHaveAttribute("aria-label", name!);
  await undo.click();
  await expect(first).toHaveAttribute("aria-label", name!);
}

async function choose(page: Page, editor: Locator, label: string, choice: string) {
  await editor.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: choice, exact: true }).click();
}

async function editExample(page: Page, board: Locator, example: Example) {
  const { id, noun, action, label } = example;
  await button(board, action).click();
  const editor = page.getByRole("dialog", { name: action, exact: true });
  const create = button(editor, "Create " + noun);
  const title = editor.getByRole("textbox", { name: label, exact: true });
  await create.click();
  await expect(title).toBeFocused();
  await title.fill("Atlas review");
  const numeric = (name: string) => editor.getByRole("spinbutton", { name, exact: true });
  if (id === 1) await choose(page, editor, "Priority", "P3");
  if (id === 2) await numeric("Contract value (USD)").fill("33000");
  if (id === 3) await button(editor, "Rate 5 out of 5 stars").click();
  if (id === 4) await numeric("Votes").fill("22");
  if (id === 5) await numeric("Progress (%)").fill("74");
  if (id === 6) await choose(page, editor, "Priority", "Urgent");
  if (id === 7) await numeric("Health (%)").fill("38");
  if (id === 8) {
    await numeric("Completed checks").fill("6");
    await create.click();
    await expect(editor.getByRole("alert")).toContainText("cannot exceed");
    await numeric("Completed checks").fill("3");
  }
  if (id === 9) await choose(page, editor, "Scorecard", "Ready");
  if (id === 10) await choose(page, editor, "Risk", "Critical");
  await create.click();
  await expect(editor).toHaveCount(0);
  const result = board.getByRole("article", { name: "Atlas review", exact: true });
  await expect(result).toBeVisible();
  const expected = [
    "P3",
    "$33,000.00",
    "",
    "22 votes",
    "74",
    "Urgent",
    "Critical",
    "60%",
    "Ready",
    "Critical",
  ][id - 1];
  if (expected) await expect(result).toContainText(expected);
  if (id === 3)
    await expect(result.getByRole("img", { name: "Account fit 5 out of 5" })).toBeVisible();
  await button(board, "Filters").click();
  const filters = page.getByRole("dialog", { name: "Filters" });
  await filters.getByRole("textbox", { name: "Search" }).fill("atlas REVIEW");
  await button(filters, "Apply filters").click();
  await expect(filters).toHaveCount(0);
  await expect(button(board, "Filters")).toBeFocused();
  await expect(board.getByRole("article")).toHaveCount(1);
  const editTrigger = button(result, "Edit Atlas review");
  await editTrigger.focus();
  await expect(editTrigger).toBeFocused();
  await page.keyboard.press("Enter");
  const edit = page.getByRole("dialog", { name: "Edit " + noun, exact: true });
  await edit.getByRole("textbox", { name: label, exact: true }).fill("Atlas confirmed");
  await button(edit, "Save changes").click();
  await expect(board.getByRole("article")).toHaveCount(example.visible + 1);
  await expect(board.getByRole("article", { name: "Atlas confirmed", exact: true })).toBeVisible();
  await button(board, "Edit Atlas confirmed").click();
  await button(edit, "Delete").click();
  await expect(board.getByRole("article")).toHaveCount(example.visible);
  await button(board, "Undo change").click();
  await expect(board.getByRole("article")).toHaveCount(example.visible + 1);
}

async function specificActions(page: Page, board: Locator, lanes: Locator, example: Example) {
  const id = example.id;
  if (id === 1) {
    await button(board, "Share").click();
    const share = page.getByRole("dialog", { name: "Share issue board" });
    const link = await share.getByRole("textbox", { name: "Board link" }).inputValue();
    await button(share, "Copy board link").click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(link);
    await button(share, "Done").click();
  }
  if (id === 2 || id === 5) {
    await button(board, "Collapse Backlog").click();
    await expect(lanes.first().getByRole("article")).toHaveCount(0);
    await button(board, "Expand Backlog").click();
    await expect(lanes.first().getByRole("article")).toHaveCount(id === 2 ? 2 : 3);
    await button(board, "Columns").click();
    const panel = page.getByRole("dialog", { name: "Columns" });
    await button(panel, "Expand all").click();
    await button(panel, "Save changes").click();
    await expect(board.getByRole("article")).toHaveCount(id === 2 ? 16 : 15);
    await button(board, "Undo change").click();
  }
  if (id === 3 || id === 7 || id === 10) {
    const add =
      id === 3 ? "Add pipeline stage" : id === 7 ? "Add renewal stage" : "Add access review stage";
    await button(board, add).click();
    const editor = page.getByRole("dialog", { name: "Add stage" });
    await editor.getByRole("textbox", { name: "Stage name" }).fill("Future review");
    await button(editor, "Add stage").click();
    await expect(lanes.last()).toHaveAttribute("aria-label", "Future review");
    await button(board, "Undo change").click();
    await expect(lanes).toHaveCount(6);
  }
  if (id === 4) {
    const vote = button(board, "Vote for Route incoming ideas");
    await vote.click();
    await expect(vote).toHaveAttribute("aria-pressed", "true");
    await expect(vote).toContainText("87 votes");
    await vote.click();
    await expect(vote).toContainText("86 votes");
  }
  if (id === 6) {
    await expect(board.getByText("Paused", { exact: true })).toHaveCount(2);
    const card = lanes.nth(2).getByRole("article").first();
    const title = await card.getAttribute("aria-label");
    await card.locator("[data-board-card]").press("Alt+ArrowRight");
    await expect(lanes.nth(3).getByRole("article", { name: title!, exact: true })).toContainText(
      "Paused",
    );
    await button(board, "Undo change").click();
  }
  if (id === 8) {
    await button(board, "Windows").click();
    const schedule = page.getByRole("dialog", { name: "Release windows" });
    await schedule.getByRole("button", { name: /Show delivery estimates before payment/ }).click();
    const edit = page.getByRole("dialog", { name: "Edit change" });
    await expect(edit.getByLabel("Launch window (UTC)")).toHaveValue(/T20:00$/);
    await button(edit, "Cancel").click();
  }
  if (id === 9) {
    await button(board, "Filters").click();
    const filters = page.getByRole("dialog", { name: "Filters" });
    await choose(page, filters, "Scorecard", "Submitted");
    await button(filters, "Apply filters").click();
    await expect(board.getByRole("article")).toHaveCount(5);
    await button(board, "Clear filters").click();
  }
}

for (const primitive of ["radix", "base"] as const) {
  for (const example of examples) {
    for (const width of [390, 1440]) {
      test(
        "Kanban " +
          example.id +
          " " +
          primitive +
          " " +
          width +
          "px moves, edits and checks " +
          example.name,
        async ({ page, context }) => {
          if (example.id === 1)
            await context.grantPermissions(["clipboard-read", "clipboard-write"]);
          const { board, lanes } = await openBoard(page, primitive, width, example);
          await exerciseOrder(page, board, lanes, width);
          await specificActions(page, board, lanes, example);
          await editExample(page, board, example);
          await fits(board);
        },
      );
    }
  }
  test(
    "Kanban " + primitive + " 320px dark cancels an active keyboard drag and validates stage names",
    async ({ page }) => {
      const { board, lanes } = await openBoard(page, primitive, 320, examples[2]);
      const handle = lanes.first().locator("[data-board-card]").first();
      await handle.press("Space");
      await expect(board.locator('[data-slot="kanban"]')).toHaveAttribute("data-dragging", "true");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Escape");
      await expect(board.locator('[data-slot="kanban"]')).toHaveAttribute("data-dragging", "false");
      await expect(lanes.first().getByRole("article").first()).toHaveAttribute(
        "aria-label",
        "Hearth Labs",
      );
      await button(board, "Add pipeline stage").click();
      const editor = page.getByRole("dialog", { name: "Add stage" });
      await editor.getByRole("textbox", { name: "Stage name" }).fill(" prospecting ");
      await button(editor, "Add stage").click();
      await expect(editor.getByRole("alert")).toContainText("unique stage name");
      await page.keyboard.press("Escape");
      await expect(lanes).toHaveCount(6);
      await fits(board);
    },
  );
}
