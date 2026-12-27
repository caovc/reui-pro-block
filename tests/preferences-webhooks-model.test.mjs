import test from "node:test";
import assert from "node:assert/strict";
import {
  initialEndpoints,
  deliveryHints,
  deliveryState,
  changeEndpoint,
  endpointIssue,
  saveEndpoint,
} from "../src/blocks/application/preferences-webhooks-model.ts";

test("webhook warnings distinguish rotation age, delay, paused routes and pending events", () => {
  const levels = (row) => deliveryHints(row).map((item) => item.level);
  assert.deepEqual(initialEndpoints.map(levels), [
    ["Healthy"],
    ["Warning"],
    ["Critical", "Warning"],
    ["Warning"],
    ["Warning"],
  ]);
  const pending = initialEndpoints[2];
  const paused = changeEndpoint(pending, "toggle");
  assert.equal(deliveryState(paused), "Paused");
  assert.equal(changeEndpoint(paused, "retry"), paused);
  const active = changeEndpoint(paused, "toggle");
  assert.equal(deliveryState(active), "Retrying");
  const rotated = changeEndpoint(active, "rotate");
  assert.deepEqual(levels(rotated), ["Critical"]);
  assert.equal(rotated.revision, active.revision + 1);
  const delivered = changeEndpoint(rotated, "retry");
  assert.equal(deliveryState(delivered), "Delivering");
  assert.deepEqual(levels(delivered), ["Healthy"]);
  assert.equal(delivered.lastMinutes, 0);
  assert.equal(pending.rotationDays, 25);
});

test("endpoints use normalized local addresses, with unique names and no embedded credentials", () => {
  const current = initialEndpoints[0];
  const draft = {
    event: current.event,
    name: "New event",
    url: "https://EVENTS.bricklane.example/log",
  };
  assert.equal(endpointIssue(draft, initialEndpoints), "");
  const added = saveEndpoint(draft, initialEndpoints);
  assert.equal(added.url, "https://events.bricklane.example/log");
  assert.equal(added.id, 6);
  assert.equal(added.lastMinutes, null);
  for (const url of [
    "",
    "javascript:void(0)",
    "ftp://demo.example",
    "https://user:pass@example.org",
    "https://events.example/callback?token=demo",
    "https://example.org#frag",
    "https://a b.example",
    "https:///test",
  ])
    assert.match(endpointIssue({ ...draft, url }, initialEndpoints), /HTTPS/);
  assert.match(endpointIssue({ ...draft, url: current.url }, initialEndpoints), /already exists/);
  assert.match(
    endpointIssue({ ...draft, name: "  billing pipeline " }, initialEndpoints),
    /unique/,
  );
  const updated = saveEndpoint(draft, initialEndpoints, initialEndpoints[2]);
  assert.equal(updated.id, 3);
  assert.equal(updated.retry, true);
  assert.equal(updated.rotationDays, 25);
});
