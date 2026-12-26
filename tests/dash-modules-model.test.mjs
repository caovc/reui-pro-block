import assert from "node:assert/strict";
import test from "node:test";
import {
  initialModules,
  moduleMatches,
  moduleMetrics,
  moduleReport,
  moduleTotal,
  newModule,
  progress,
  renameError,
  windowDates,
} from "../src/blocks/application/dash-modules-model.ts";

test("Module metrics total the two 28-day flows but use the final running license balance", () => {
  assert.deepEqual(
    moduleMetrics.map((metric) => metric.values.length),
    [28, 28, 28],
  );
  assert.deepEqual(moduleMetrics.map(moduleTotal), [62400, 4238, 3297]);
});

test("Module tasks, window dates, cross-field search and export share one source", () => {
  assert.equal(initialModules.length, 17);
  const selected = initialModules.filter((item) => moduleMatches(item, "NOra admin"));
  assert.equal(selected.length, 1);
  const [row] = selected;
  assert.equal(progress(row), 42);
  assert.equal(progress(initialModules[4]), 14);
  assert.equal(windowDates(row), "Apr 22 - May 06");
  const [report] = moduleReport(selected);
  assert.equal(report.Module, "Access Matrix");
  assert.equal(report.Favorite, "Yes");
  assert.equal(report["Progress (%)"], 42);
  assert.equal(report.Window, "Apr 22 - May 06");
  assert.equal(progress({ ...row, total: 0 }), 0);
});

test("New module identities stay unique when a prior edit already took the draft label", () => {
  const source = { ...initialModules[0], name: "Untitled module 18" };
  const records = [source, ...initialModules.slice(1)];
  const draft = newModule(records);
  assert.equal(draft.id, 18);
  assert.equal(draft.name, "Untitled module 19");
  assert.equal(progress(draft), 0);
  const copy = newModule([...records, draft], source);
  assert.equal(copy.id, 19);
  assert.equal(copy.favorite, false);
  assert.equal(copy.done, source.done);
  assert.equal(source.favorite, true);
  assert.ok(renameError(records, copy.id, "   "));
  assert.ok(renameError(records, copy.id, " API console  "));
  assert.equal(renameError(records, source.id, source.name), "");
  const longCopy = newModule(records, { ...source, name: "a".repeat(80) });
  assert.equal(renameError(records, longCopy.id, longCopy.name), "");
});
