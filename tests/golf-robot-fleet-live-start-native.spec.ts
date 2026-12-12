import { expect, test } from "@playwright/test";

for (const [foundation, mount] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  for (const [width, style] of [
    [390, "sera"],
    [1440, "nova"],
  ] as const) {
    test(`Golf ${foundation} ${style} ${width} applies the live start to each group, clock and scorecard`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      const query = new URLSearchParams({
        preset: JSON.stringify({ primitive: foundation, style, mode: "light" }),
      });
      await page.goto(`${mount}#/template-preview/golf-robot-fleet/events?${query}`);
      const main = page.locator('[data-golf-admin="events"]');
      const summary = main.getByRole("region", { name: "Club Stableford League", exact: true });
      const edit = summary.getByRole("button", { name: "Open event", exact: true });
      const groups = main.locator(".golf-admin-groups article");
      const startTimes = groups.locator("header strong");
      const elapsed = groups.locator(":scope > small");
      const regularStarts = [
        "11:04 AM",
        "11:12 AM",
        "11:20 AM",
        "11:28 AM",
        "11:36 AM",
        "11:44 AM",
        "11:52 AM",
      ];
      const scoreboard = main.getByRole("region", { name: "Leaderboard", exact: true });
      const scoreTasks = main.locator(".golf-admin-score-task strong");
      const lastScore = groups.last().getByRole("button", { name: "Record hole 12", exact: true });
      const editor = page.getByRole("dialog", { name: "Club Stableford League", exact: true });
      const start = editor.getByRole("combobox", { name: "How play starts", exact: true });
      async function changeStart(mode: "Shotgun" | "Tee times") {
        await edit.click();
        await start.click();
        await page.getByRole("option", { name: mode, exact: true }).click();
        await editor.getByRole("button", { name: "Save changes" }).click();
        await expect(edit).toBeFocused();
      }
      async function checkScorecard(time: string) {
        await lastScore.click();
        const card = page.getByRole("dialog", { name: `Hole 12, ${time} group`, exact: true });
        await expect(card.getByRole("textbox", { name: /^Gross strokes for/ })).toHaveCount(4);
        await card.getByRole("button", { name: "Cancel", exact: true }).click();
        await expect(lastScore).toBeFocused();
      }
      await expect(startTimes).toHaveText(regularStarts);
      await expect(elapsed.first()).toHaveText(/4\s*h\s*16m out/);
      await expect(elapsed.last()).toHaveText(/3\s*h\s*28m out/);
      await changeStart("Shotgun");
      await expect(startTimes).toHaveText(Array(7).fill("11:04 AM"));
      await expect(elapsed).toHaveText(Array(7).fill(/4\s*h\s*16m out/));
      await expect(summary).toContainText("Shotgun at 11:04 AM");
      if (width === 1440) {
        await expect(scoreboard.getByRole("cell", { name: "11:04 AM", exact: true })).toHaveCount(
          28,
        );
        await expect(scoreTasks).toHaveText(Array(7).fill("11:04 AM group"));
      }
      await checkScorecard("11:04 AM");

      await changeStart("Tee times");
      await expect(startTimes).toHaveText(regularStarts);
      await expect(summary).toContainText("Tee times from 11:04 AM");
      await expect(elapsed.nth(1)).toHaveText(/4\s*h\s*8m out/);
      await expect(elapsed.last()).toHaveText(/3\s*h\s*28m out/);
      if (width === 1440) {
        await expect(scoreboard.getByRole("cell", { name: "11:52 AM", exact: true })).toHaveCount(
          4,
        );
        await expect(scoreTasks).toHaveText(regularStarts.map((time) => `${time} group`));
      }
      await checkScorecard("11:52 AM");
    });
  }
}
