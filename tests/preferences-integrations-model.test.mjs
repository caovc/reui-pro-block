import assert from "node:assert/strict";
import test from "node:test";
import { importPreview, selectSource } from "../src/blocks/application/preferences-import-model.ts";
import {
  connections,
  updateConnection,
} from "../src/blocks/application/preferences-connections-model.ts";
import {
  appState,
  connectorNameError,
  workspaceApps,
} from "../src/blocks/application/preferences-apps-model.ts";
import {
  apiRows,
  assignPosition,
  integrationError,
  visibleIntegrations,
} from "../src/blocks/application/preferences-integrations-model.ts";

test("Two chosen services block a third without replacing the original sample tasks", () => {
  const first = selectSource([], "Stripe", true);
  const both = selectSource(first, "Anthropic", true);
  assert.equal(importPreview(first).needsReview, false);
  assert.equal(importPreview(both).needsReview, true);
  assert.equal(selectSource(both, "OpenAI", true), null);
  assert.equal(selectSource(both, "Stripe", true), both);
  assert.deepEqual(both, ["Stripe", "Anthropic"]);
  const replacement = selectSource(selectSource(both, "Anthropic", false), "OpenAI", true);
  assert.deepEqual(
    importPreview(replacement).sources.map((source) => source.name),
    ["Stripe", "OpenAI"],
  );
});

test("Connections preserve review choices through disconnection and clear them on removal", () => {
  const original = connections.find((row) => row.name === "Slack");
  assert.equal(original.status, "Needs review");
  const reviewed = updateConnection(original, "connect", false);
  assert.equal(reviewed.status, "Connected");
  const saved = updateConnection(reviewed, "sync");
  const offline = updateConnection(saved, "disconnect");
  assert.equal(updateConnection(offline, "sync"), offline);
  assert.deepEqual(updateConnection(offline, "connect"), saved);
  const removed = updateConnection(saved, "remove");
  assert.equal(removed.status, "Available");
  assert.equal(removed.syncs, 0);
  assert.equal(removed.updates, true);
  assert.equal(original.status, "Needs review");
});

test("Preview status is independent of installation and custom connector names are unique", () => {
  const preview = workspaceApps.filter((app) => app.preview);
  assert.deepEqual(preview.map(appState), [
    { status: "Preview", action: "Configure" },
    { status: "Preview", action: "Install" },
  ]);
  assert.ok(connectorNameError("  ", workspaceApps));
  assert.ok(connectorNameError(" sLacK ", workspaceApps));
  assert.ok(connectorNameError("C".repeat(41), workspaceApps));
  assert.equal(connectorNameError("Support archive", workspaceApps), "");
});

test("Pausing all 31 sample APIs leaves each enabled state recoverable across pages", () => {
  assert.equal(apiRows.length, 31);
  assert.equal(new Set(apiRows.map((row) => row.id)).size, apiRows.length);
  const active = apiRows.filter((row) => row.enabled).length;
  assert.ok(active > 0 && active < apiRows.length);
  assert.equal(
    visibleIntegrations(apiRows, true).some((row) => row.enabled),
    false,
  );
  assert.equal(visibleIntegrations(apiRows, false).filter((row) => row.enabled).length, active);
});

test("Team assignment only changes selected rows and name validation ignores the edited row", () => {
  const edited = assignPosition(apiRows, [1, 15, 31], "Support");
  for (const row of edited) {
    const original = apiRows[row.id - 1];
    if ([1, 15, 31].includes(row.id)) assert.deepEqual(row, { ...original, owner: "Support" });
    else assert.equal(row, original);
  }
  assert.equal(integrationError(apiRows, 1, "AI Meeting Notes"), "");
  assert.ok(integrationError(apiRows, 1, " async feedback "));
  assert.ok(integrationError(apiRows, 1, "  "));
});
