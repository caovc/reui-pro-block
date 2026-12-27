import assert from "node:assert/strict";
import test from "node:test";
import {
  initialRoutes,
  restoreRoutes,
  routeName,
  saveRoutes,
} from "../src/blocks/application/preferences-digest-model.ts";

const sample = [
  {
    title: "Team",
    alerts: [
      { name: "Mention", delivery: ["Slack"] },
      { name: "Reply", delivery: ["Email"] },
    ],
  },
];

test("route defaults stay attached to event and channel names when columns reorder", () => {
  const routes = initialRoutes(sample, ["Email", "Slack", "In-app"]);
  assert.equal(Object.keys(routes).length, 6);
  assert.equal(routes[routeName("Mention", "Slack")], true);
  assert.equal(routes[routeName("Reply", "Slack")], false);
  assert.deepEqual(initialRoutes(sample, ["In-app", "Email", "Slack"]), routes);
});

test("a digest session accepts known booleans only and cannot overwrite the channels preview", () => {
  const store = new Map();
  const storage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  };
  const initial = { digest: true, mail: true };
  saveRoutes("profile-5", { digest: false, mail: true }, storage);
  assert.deepEqual(restoreRoutes("profile-5", initial, storage), { digest: false, mail: true });
  assert.deepEqual(restoreRoutes("settings-11", initial, storage), initial);
  const key = store.keys().next().value;
  store.set(key, JSON.stringify({ digest: "no", mail: false, unrelated: "untrusted" }));
  assert.deepEqual(restoreRoutes("profile-5", initial, storage), { digest: true, mail: false });
  store.set(key, "broken");
  assert.deepEqual(restoreRoutes("profile-5", initial, storage), initial);
  const denied = () => {
    throw new Error("storage unavailable");
  };
  assert.doesNotThrow(() => saveRoutes("settings-11", initial, { setItem: denied }));
  assert.equal(restoreRoutes("settings-11", initial, { getItem: denied }), initial);
});
