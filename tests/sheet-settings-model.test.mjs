import assert from "node:assert/strict";
import test from "node:test";
import {
  defaults,
  layouts,
  loadPreferences,
  metricSummary,
  relayOptions,
  savePreferences,
  viewToggles,
} from "../src/blocks/application/sheet-settings-model.ts";

function sessionStore() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test("roadmap and relay sessions preserve independent saved values without mutating defaults", () => {
  const store = sessionStore();
  const view = { layout: layouts[1].title };
  for (const { key } of viewToggles) view[key] = !defaults.view[key];
  const relay = { label: "Support relay", workdays: false, retry: false, escalation: false };
  for (const [key, options] of Object.entries(relayOptions)) relay[key] = options.at(-1);
  assert.equal(Object.keys(view).length, 5);
  assert.equal(Object.keys(relay).length, 11);
  assert.deepEqual(
    [relayOptions.start[0], relayOptions.end.at(-1), relayOptions.start.length],
    ["00:00", "23:30", 48],
  );
  savePreferences("view", view, store);
  assert.deepEqual(loadPreferences("relay", store), defaults.relay);
  savePreferences("relay", relay, store);
  assert.deepEqual(loadPreferences("view", store), view);
  assert.deepEqual(loadPreferences("relay", store), relay);
  assert.deepEqual(loadPreferences("view", sessionStore()), defaults.view);
  assert.equal(defaults.view.layout, "Command Deck");
  assert.equal(defaults.relay.start, "18:30");
  assert.equal(defaults.relay.end, "08:00");
});

test("invalid JSON, stale menu items, wrong types and incomplete settings reset safely", () => {
  for (const kind of ["view", "relay"]) {
    for (const raw of ["", "{", "null", "[1]", "false", JSON.stringify({})]) {
      assert.deepEqual(loadPreferences(kind, { getItem: () => raw }), defaults[kind]);
    }
  }
  const store = sessionStore();
  for (const patch of [{ layout: "Unknown" }, { autoSave: 1 }]) {
    savePreferences("view", { ...defaults.view, ...patch }, store);
    assert.deepEqual(loadPreferences("view", store), defaults.view);
  }
  for (const patch of [
    { label: "   " },
    { workdays: "yes" },
    ...Object.keys(relayOptions).map((key) => ({ [key]: "Unknown" })),
  ]) {
    savePreferences("relay", { ...defaults.relay, ...patch }, store);
    assert.deepEqual(loadPreferences("relay", store), defaults.relay);
  }
  savePreferences("relay", { ...defaults.relay, other: "not a relay field" }, store);
  assert.deepEqual(loadPreferences("relay", store), defaults.relay);
});

test("denied storage retains local changes only for that sheet, then recovers", () => {
  const denied = () => {
    throw new Error("Storage unavailable");
  };
  const store = { getItem: denied, setItem: denied };
  assert.deepEqual(loadPreferences("view", store), defaults.view);
  const previous = { ...defaults.view, pinnedColumns: false };
  savePreferences("view", previous, store);
  assert.deepEqual(loadPreferences("view", store), previous);
  assert.deepEqual(loadPreferences("relay", store), defaults.relay);
  const next = sessionStore();
  savePreferences("view", defaults.view, next);
  assert.deepEqual(loadPreferences("view", next), defaults.view);
});

test("metric rounds activation, change versus the prior period, and target readiness", () => {
  assert.deepEqual(metricSummary(801, 1284, 59.3, 70), {
    percent: 62.4,
    delta: 3.1,
    readiness: 89,
  });
  assert.deepEqual(metricSummary(35, 50, 76.5, 70), { percent: 70, delta: -6.5, readiness: 100 });
});
