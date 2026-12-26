import assert from "node:assert/strict";
import test from "node:test";
import {
  checkDraft,
  cleanDraft,
  duplicateJob,
  finishRun,
  jobStatus,
  makeJobs,
  newJobDraft,
  offsetLabel,
  previewTimes,
  relativeTime,
  runLog,
  scheduleLabel,
  startRun,
  zoneLabel,
} from "../src/blocks/application/technical-cron-model.ts";

test("city schedules use IANA offsets, skip missing minutes and include both fall occurrences", () => {
  const ny = "America/New_York",
    dublin = "Europe/Dublin";
  assert.equal(zoneLabel(ny), "New York (UTC-4)");
  assert.equal(zoneLabel(dublin), "Dublin (UTC+1)");
  assert.equal(offsetLabel(ny, Date.UTC(2026, 11, 1)), "UTC-5");
  assert.equal(offsetLabel(dublin, Date.UTC(2026, 11, 1)), "UTC");
  assert.ok(!checkDraft({ ...newJobDraft(), timeZone: ny }).timeZone);
  assert.ok(checkDraft({ ...newJobDraft(), timeZone: "Unknown" }).timeZone);
  assert.equal(relativeTime(previewTimes("0 11 * * *", 1, false, ny)[0]), "in 40m");
  assert.deepEqual(previewTimes("30 2 * * *", 2, false, ny, Date.UTC(2026, 2, 8)), [
    Date.UTC(2026, 2, 9, 6, 30),
    Date.UTC(2026, 2, 10, 6, 30),
  ]);
  assert.deepEqual(previewTimes("30 1 * * *", 3, false, ny, Date.UTC(2026, 10, 1)), [
    Date.UTC(2026, 10, 1, 5, 30),
    Date.UTC(2026, 10, 1, 6, 30),
    Date.UTC(2026, 10, 2, 6, 30),
  ]);
  assert.deepEqual(previewTimes("30 1 * * *", 2, false, dublin, Date.UTC(2026, 9, 25)), [
    Date.UTC(2026, 9, 25, 0, 30),
    Date.UTC(2026, 9, 25, 1, 30),
  ]);
  assert.deepEqual(previewTimes("* * * * *", 2, false, dublin, Date.UTC(2026, 9, 25, 0, 59)), [
    Date.UTC(2026, 9, 25, 1, 0),
    Date.UTC(2026, 9, 25, 1, 1),
  ]);
});

test("cron form rejects invalid fields, impossible dates, missing numeric values and blank text", () => {
  const draft = {
    ...newJobDraft(),
    name: "   ",
    command: " \t",
    cron: "0 0 31 2 *",
    timeout: null,
    retries: -1,
  };
  assert.deepEqual(Object.keys(checkDraft(draft)).sort(), [
    "command",
    "cron",
    "name",
    "retries",
    "timeout",
  ]);
  for (const cron of [
    "62 * * * *",
    "0 24 * * *",
    "0 0 32 * *",
    "0 0 * 13 *",
    "0 0 * * 8",
    "*/0 * * * *",
    "x y z a b",
  ]) {
    assert.ok(checkDraft({ ...draft, cron }).cron, cron);
  }
  const cleaned = cleanDraft({
    ...draft,
    name: " Job ",
    command: " preview  only ",
    cron: " 30   *  * * * ",
    timeout: 1,
    retries: 0,
  });
  assert.deepEqual(checkDraft(cleaned), {});
  assert.equal(cleaned.command, "preview  only");
  assert.equal(scheduleLabel(cleaned.cron), "Hourly at :30");
});

test("first run, skips, and following occurrences use the preview clock and UTC calendar", () => {
  const newJob = newJobDraft();
  const dates = previewTimes(newJob.cron);
  assert.equal(relativeTime(dates[0]), "in 40m");
  assert.equal(relativeTime(previewTimes("30 * * * *")[0]), "in 10m");
  assert.deepEqual(previewTimes(newJob.cron, 2, true), dates.slice(1));
  assert.deepEqual(
    previewTimes("0 9 * * 1-5").map((time) => new Date(time).toISOString()),
    ["2026-09-30T09:00:00.000Z", "2026-10-01T09:00:00.000Z", "2026-10-02T09:00:00.000Z"],
  );
  assert.equal(new Date(previewTimes("0 0 29 2 *")[0]).toISOString(), "2028-02-29T00:00:00.000Z");
});

test("manual runs and retries retain prior logs, reject stale completions and respect pause", () => {
  const original = makeJobs()[1];
  assert.equal(jobStatus(original), "Failing");
  const priorLog = runLog(original.id, original.runs[0]);
  const settings = { ...original.settings, command: "new demo", enabled: false };
  const edited = { ...original, settings };
  const active = startRun(edited, original.runs[0].number);
  assert.equal(active.runs[0].trigger, "Retry");
  assert.equal(jobStatus(active), "Running");
  assert.equal(startRun(active), active);
  assert.equal(finishRun(active, original.runs[0].number), active);
  const finished = finishRun(active, active.runs[0].number);
  assert.equal(jobStatus(finished), "Paused");
  assert.equal(finished.runs[0].status, "Succeeded");
  assert.match(runLog(finished.id, finished.runs[0]), /new demo/);
  assert.equal(runLog(finished.id, finished.runs[1]), priorLog);
  assert.equal(jobStatus(original), "Failing");
  const copy = duplicateJob({ ...original, skipNext: true }, "new");
  assert.equal(jobStatus(copy), "Paused");
  assert.equal(copy.runs.length, 0);
  assert.ok(!copy.skipNext);
  assert.equal(startRun(copy).runs[0].trigger, "Manual");
});
