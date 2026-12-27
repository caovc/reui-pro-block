import test from "node:test";
import assert from "node:assert/strict";
import {
  hubDefaults,
  hubSections,
  hubGroups,
} from "../src/blocks/application/preferences-hub-sections.ts";
import {
  changeHub,
  mergeHubSection,
  reviewHub,
} from "../src/blocks/application/preferences-hub-model.ts";

test("Three groups reach all 11 hub pages with valid independent controls and defaults", () => {
  const names = Object.values(hubGroups).flat();
  assert.equal(names.length, 11);
  assert.deepEqual(names, Object.keys(hubSections));
  for (const name of names) {
    const fields = hubSections[name].cards.flatMap((card) => card.fields);
    assert.equal(new Set(fields.map((field) => field.id)).size, fields.length);
    for (const field of fields) {
      assert.ok(Object.hasOwn(hubDefaults, field.id));
      if (field.options) assert.ok(field.options.includes(hubDefaults[field.id]));
    }
    assert.deepEqual(reviewHub(name, hubDefaults).errors, {});
  }
});
test("Save and cancel merge just one panel including shared session lifetime and scope choices", () => {
  const draft = {
    ...hubDefaults,
    read: false,
    admin: true,
    prefix: "brk_ops",
    lifetime: "8 Hours",
    trustedDevices: false,
    verification: "Verification Link",
  };
  const keys = mergeHubSection("API Keys", hubDefaults, draft);
  assert.equal(keys.read, false);
  assert.equal(keys.admin, true);
  assert.equal(keys.prefix, "brk_ops");
  assert.equal(keys.lifetime, hubDefaults.lifetime);
  const login = mergeHubSection("Authentication", keys, draft);
  assert.equal(login.trustedDevices, true);
  assert.equal(login.lifetime, "8 Hours");
  const sessions = mergeHubSection("Sessions", login, hubDefaults);
  assert.equal(sessions.lifetime, "24 Hours");
  assert.equal(sessions.verification, "Verification Link");
  assert.equal(sessions.prefix, "brk_ops");
  assert.equal(hubDefaults.admin, false);
});
test("Visibility and domain requests remain consistent when changed from either control", () => {
  const privateHub = changeHub(hubDefaults, "domainRequests", false);
  assert.equal(privateHub.visibility, "Invite Only");
  assert.equal(changeHub(privateHub, "domainRequests", true).visibility, "Verified Domain");
  assert.equal(changeHub(hubDefaults, "visibility", "Invite Only").domainRequests, false);
});
test("Key policies and contact forms reject invalid local drafts and allow unrelated panels to save", () => {
  const invalid = {
    ...hubDefaults,
    read: false,
    write: false,
    prefix: "0 bad",
    name: " ",
    email: "bad",
    username: "@invalid",
    support: "http://example.org",
    endpoint: "https://me:password@example.org/",
    slug: "one/two",
  };
  assert.deepEqual(Object.keys(reviewHub("API Keys", invalid).errors), ["prefix", "read"]);
  assert.deepEqual(Object.keys(reviewHub("Profile Details", invalid).errors), [
    "name",
    "email",
    "username",
  ]);
  assert.ok(reviewHub("Webhooks", invalid).errors.endpoint);
  assert.ok(reviewHub("Branding", invalid).errors.support);
  assert.ok(reviewHub("Organization", invalid).errors.slug);
  assert.deepEqual(reviewHub("Audit Log", invalid).errors, {});
  assert.equal(
    reviewHub("Branding", { ...invalid, support: " HTTPS://studio.example/help " }).value.support,
    "studio.example/help",
  );
});
