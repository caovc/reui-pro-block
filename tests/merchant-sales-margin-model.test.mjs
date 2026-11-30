import assert from "node:assert/strict";
import test from "node:test";
import {
  createPnlBook,
  reducePnlBook,
} from "../src/blocks/data/grid-advanced-retail-pnl-outlook-book.ts";
import { computePnl } from "../src/blocks/data/grid-advanced-retail-pnl-outlook-model.ts";
import { pnlSections } from "../src/blocks/data/grid-advanced-retail-pnl-outlook-data.ts";

const project = (book) => computePnl(book.lines, "budget", 5);
test("Merchant labels preserve the independent statement's names and accounting", () => {
  const book = createPnlBook();
  const original = project(book);
  const merchant = computePnl(book.lines, "budget", 5, {
    revenue: "Net Sales",
    fulfilment: "Distribution",
  });
  assert.equal(merchant.rows[0].name, "Net Sales");
  assert.equal(merchant.rows[3].name, "Distribution");
  assert.equal(project(book).rows[0].name, "Net Revenue");
  assert.equal(pnlSections[0].name, "Net Revenue");
  for (let index = 0; index < original.rows.length; index++) {
    assert.deepEqual(merchant.rows[index].values, original.rows[index].values);
    assert.equal(merchant.rows[index].outlook, original.rows[index].outlook);
  }
  assert.deepEqual(merchant.profit, original.profit);
});

test("a mid-year line adds only its three forecasts, with no invented budget or closed actuals", () => {
  const before = createPnlBook();
  const original = JSON.stringify(before);
  const next = reducePnlBook(before, {
    type: "add",
    id: "merchant-new-line",
    line: {
      name: "Seasonal shops",
      owner: "Mara Ellis",
      section: "revenue",
      confidence: "high",
      forecast: { 9: 25.5, 10: 30, 11: 40 },
    },
  });
  const line = next.lines.find((item) => item.id === "merchant-new-line");
  assert.ok(line);
  assert.deepEqual(line.actual, Array(12).fill(0));
  assert.deepEqual(line.budget, Array(12).fill(0));
  assert.deepEqual(line.prior, Array(12).fill(0));
  assert.deepEqual(line.forecast, [...Array(9).fill(0), 25.5, 30, 40]);
  assert.equal(line.confidence, "high");
  assert.equal(project(next).profit.outlook, project(before).profit.outlook + 95.5);
  assert.equal(JSON.stringify(before), original);
});

test("signed sales deductions reduce the same totals without creating a second ledger", () => {
  const before = createPnlBook();
  const next = reducePnlBook(before, {
    type: "add",
    id: "merchant-promo",
    line: {
      name: "Seasonal promotion",
      owner: "Mara Ellis",
      section: "revenue",
      forecast: { 9: -12, 10: -20, 11: -30 },
    },
  });
  assert.equal(project(next).rows[0].outlook, project(before).rows[0].outlook - 62);
  assert.equal(project(next).profit.outlook, project(before).profit.outlook - 62);
});

test("the shared reducer rejects September edits and accepts October edits on new lines", () => {
  const added = reducePnlBook(createPnlBook(), {
    type: "add",
    id: "new-line",
    line: { name: "A new line", owner: "Mara Ellis", section: "revenue" },
  });
  const written = reducePnlBook(added, {
    type: "write",
    details: {
      changes: [
        { rowId: "new-line", columnId: "month-8", value: 90 },
        { rowId: "new-line", columnId: "month-9", value: 12.5 },
      ],
      rejected: [],
    },
  });
  const line = written.lines.find((item) => item.id === "new-line");
  assert.deepEqual(line.actual, Array(12).fill(0));
  assert.equal(line.forecast[8], 0);
  assert.equal(line.forecast[9], 12.5);
  assert.equal(written.feedback.error, true);
  assert.equal(project(written).profit.outlook, project(added).profit.outlook + 12.5);
});

test("new-line admission rejects historical forecasts, nonfinite amounts and colliding IDs atomically", () => {
  const book = createPnlBook();
  const line = { name: "Invalid line", owner: "Mara Ellis", section: "revenue" };
  for (const forecast of [{ 8: 50 }, { 9: Infinity }, { 9: "12" }, { 12: 1 }]) {
    assert.equal(
      reducePnlBook(book, { type: "add", id: "invalid", line: { ...line, forecast } }),
      book,
    );
  }
  assert.equal(reducePnlBook(book, { type: "add", id: book.lines[0].id, line }), book);
  assert.equal(book.lines.length, 18);
});

test("reset creates a fresh sample and discards route-local edits and additions", () => {
  const book = createPnlBook();
  const changed = reducePnlBook(book, {
    type: "add",
    id: "new-line",
    line: { name: "Temporary line", owner: "Mara Ellis", section: "revenue", forecast: { 9: 123 } },
  });
  const reset = reducePnlBook(changed, { type: "reset" });
  assert.deepEqual(reset, book);
  assert.notEqual(reset.lines, book.lines);
  assert.notEqual(reset.lines[0].forecast, book.lines[0].forecast);
});
