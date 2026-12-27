import test from "node:test";
import assert from "node:assert/strict";
import { connections } from "../src/blocks/application/preferences-connections-model.ts";
import {
  deliveryIntegrations,
  followSummary,
  initialFollow,
  notificationModes,
  sampleNotice,
} from "../src/blocks/application/preferences-delivery-model.ts";

test("turning off the auto-follow master keeps the individual preferences intact", () => {
  assert.equal(followSummary(initialFollow), "Created work");
  const state = { ...initialFollow, edit: true, enabled: false };
  assert.equal(followSummary(state), "Off");
  assert.equal(followSummary({ ...state, enabled: true }), "Created work, Edited work");
  assert.equal(followSummary({ ...state, enabled: true, comment: true }), "All active work");
  assert.equal(followSummary({ ...initialFollow, create: false }), "No work selected");
});

test("delivery previews offer the four actual modes and isolate mock integrations", () => {
  const previous = structuredClone(connections);
  const services = deliveryIntegrations();
  assert.deepEqual(
    services.map((service) => service.name),
    ["Slack", "Zoom", "Google Meet"],
  );
  assert.ok(services.every((service) => service.status === "Disconnected"));
  assert.deepEqual(connections, previous);
  assert.equal(new Set(Object.keys(notificationModes).map(sampleNotice)).size, 4);
  assert.match(sampleNotice("Muted"), /muted/);
});
