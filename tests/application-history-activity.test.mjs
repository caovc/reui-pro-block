import assert from "node:assert/strict";
import { test } from "node:test";
import { financeEvents, financeStatus } from "../src/blocks/application/history-finance-model.ts";
import {
  activityLink,
  initialTeam,
  teamEvents,
  teamItems,
} from "../src/blocks/application/history-team-model.ts";
import { updateThread } from "../src/blocks/application/sheet-activity-model.ts";

test("Finance activity keeps transfer and evidence decisions independent", () => {
  assert.equal(financeEvents.length, 12);
  assert.equal(new Set(financeEvents.map((item) => item.id)).size, 12);
  const transfer = financeEvents.find((item) => item.id === "TX-9041");
  const dispute = financeEvents.find((item) => item.id === "CASE-427");
  const evidence = new File(["Sample"], "receipt.txt");
  assert.equal(financeStatus(transfer, {}), "High");
  assert.equal(financeStatus(transfer, { reviewed: true }), "Reviewed");
  assert.equal(financeStatus(transfer, { reviewed: true, cleared: true }), "Cleared");
  assert.equal(financeStatus(dispute, { reviewed: true, cleared: true }), "Needs Evidence");
  assert.equal(financeStatus(dispute, { evidence }), "Attached");
  assert.equal(financeStatus(transfer, { evidence }), "High");
});

test("Archiving a team item never pulls a sheet-only item into the page feed", () => {
  assert.equal(teamItems(initialTeam, true).length, 12);
  assert.equal(new Set(teamEvents.map((item) => item.id)).size, 12);
  const page = teamItems(initialTeam, false);
  assert.equal(page.length, 5);
  const launch = updateThread(
    { comments: [], sequence: 1 },
    { type: "post", body: "  Confirm launch date.  " },
  );
  const state = { threads: { launch }, archived: ["launch"] };
  assert.deepEqual(teamItems(state, false), page.slice(1));
  assert.equal(teamItems(state, true).length, 11);
  const restored = { ...state, archived: [] };
  assert.deepEqual(teamItems(restored, false), page);
  assert.equal(restored.threads.launch.comments[0].body, "Confirm launch date.");
  assert.equal(
    teamItems({ ...restored, archived: page.map((entry) => entry.id) }, false).length,
    0,
  );
});

test("Copied activity links point to the same primitive, page and preview theme", () => {
  const page =
    "https://example.org/base/?lang=en&activity=old#/preview/application/timeline/timeline-8?preset=paper";
  const url = new URL(activityLink(page, "retro"));
  assert.equal(url.pathname, "/base/");
  assert.equal(url.hash, new URL(page).hash);
  assert.equal(url.searchParams.get("lang"), "en");
  assert.deepEqual(url.searchParams.getAll("activity"), ["retro"]);
});
