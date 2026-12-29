import assert from "node:assert/strict";
import { test } from "node:test";
import {
  commitOrder,
  historyFor,
  locate,
  record,
  rewind,
  addStage,
} from "../src/blocks/application/board-model.ts";
import {
  daysRemaining,
  draftRisk,
  noFilter,
  riskBoard,
  saveRisk,
  severity,
  visibleRisk,
} from "../src/blocks/data/pipeline-risk-model.ts";
test("Risk fixtures match the six board stages and fixed close horizon", () => {
  const board = riskBoard();
  assert.deepEqual(
    Object.values(board.columns).map((items) => items.length),
    [3, 2, 2, 3, 2, 0],
  );
  const rows = Object.values(board.columns).flat();
  assert.deepEqual(
    rows.map((row) => daysRemaining(row.date)),
    [15, 21, 34, 6, 10, 13, 22, 8, 18, 27, 19, 33],
  );
  assert.deepEqual(
    ["Clear", "Risk", "Blocked"].map(
      (choice) => Object.values(visibleRisk(board, { ...noFilter, choice })).flat().length,
    ),
    [4, 6, 2],
  );
  const visible = visibleRisk(board, { ...noFilter, choice: "Risk", period: "Next 14 days" });
  assert.deepEqual(
    Object.values(visible)
      .flat()
      .map((row) => row.title),
    ["OpenAI", "GitHub"],
  );
  assert.deepEqual([44, 45, 69, 70].map(severity), ["Blocked", "Risk", "Risk", "Clear"]);
});
test("A filtered move keeps hidden cards and is fully reversible", () => {
  const before = riskBoard();
  const view = visibleRisk(before, { ...noFilter, owner: "Mira Stone" });
  const [first] = view["lane-1"];
  const after = commitOrder(before, view, {
    ...view,
    "lane-1": [],
    "lane-2": [first, ...view["lane-2"]],
  });
  assert.equal(locate(after.columns, first.id).lane, "lane-2");
  assert.deepEqual(
    after.columns["lane-1"].map((row) => row.title),
    ["Zoom", "Dropbox"],
  );
  const history = record(historyFor(before), after);
  assert.equal(rewind(history).current, before);
  assert.equal(rewind(rewind(history), true).current, after);
});
test("Only valid edits commit and confidence changes refresh the risk label", () => {
  const board = riskBoard();
  const next = addStage(board, "Evaluation");
  assert.equal(addStage(next, " evaluation "), next);
  const row = { ...draftRisk(next), title: " Local example ", amount: "16500", confidence: "85" };
  assert.equal(saveRisk(next, "lane-7", { ...row, amount: "0" }), next);
  assert.equal(saveRisk(next, "lane-7", { ...row, confidence: "101" }), next);
  assert.equal(saveRisk(next, "lane-7", { ...row, date: "2026-02-30" }), next);
  assert.equal(saveRisk(next, "lane-7", { ...row, owner: "" }), next);
  const saved = saveRisk(next, "lane-7", row);
  assert.deepEqual(saved.columns["lane-7"][0], { ...row, title: "Local example", risk: "Clear" });
  const lower = saveRisk(saved, "lane-3", { ...row, confidence: "20" });
  assert.equal(locate(lower.columns, row.id).card.risk, "Blocked");
  assert.equal(lower.columns["lane-7"].length, 0);
});
