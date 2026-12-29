import { test } from "node:test";
import assert from "node:assert/strict";
import {
  weighted,
  addJournal,
  closed,
  history,
  shortCurrency,
  salesStages,
} from "../src/blocks/data/pipeline-record-model.ts";
test("CRM deal stages use the saved value for weighted dollars", () => {
  assert.equal(salesStages.length, 6);
  assert.equal(shortCurrency(weighted(4800000, "Negotiation")), "$36K");
  assert.equal(weighted(4770000, "Negotiation"), 3577500);
  assert.equal(shortCurrency(weighted(4800000, "Discovery")), "$16.8K");
  assert.deepEqual(
    salesStages.filter(closed).map((s) => weighted(123450, s)),
    [123450, 0],
  );
});
test("Local logs reject empty and oversized entries and preserve the previous history", () => {
  const entries = addJournal(history, "Note", "  Next step   ");
  assert.equal(entries[0].content, "Next step");
  assert.deepEqual(entries.slice(1), history);
  assert.equal(addJournal(entries, "Note", "  "), entries);
  assert.equal(addJournal(entries, "Email", "X".repeat(1001)), entries);
});
