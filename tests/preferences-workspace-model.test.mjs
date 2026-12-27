import assert from "node:assert/strict";
import test from "node:test";
import {
  activeTeam,
  collaborators,
  publishingHost,
  workspaceAccess,
  workspaceOwner,
} from "../src/blocks/application/preferences-workspace-model.ts";

test("Publishing drafts contain normalized hostnames, never URLs or credentials", () => {
  assert.equal(publishingHost("  Studio-5 ", "subdomain"), "studio-5");
  assert.equal(publishingHost("West.Studio.EXAMPLE ", "domain"), "west.studio.example");
  assert.equal(publishingHost("x".repeat(63), "subdomain"), "x".repeat(63));
  for (const label of ["", "-abc", "a-", "site.example", "x".repeat(64), ".", "a/b"]) {
    assert.equal(publishingHost(label, "subdomain"), null, label);
  }
  for (const host of [
    "",
    "localhost",
    "https://studio.example",
    "name@studio.test",
    "site.example:443",
    "127.0.0.1",
    "a.example/path",
    "example.test.",
    "blog..example",
    "a-.example",
    "a.".repeat(126) + "test",
  ]) {
    assert.equal(publishingHost(host, "domain"), null, host);
  }
});

test("A draft team change updates the count, keeps the owner and can be discarded", () => {
  const previous = workspaceAccess();
  const next = { ...previous, [collaborators[0]]: "No access" };
  assert.equal(activeTeam(next).length, 11);
  assert.equal(activeTeam(previous).length, 12);
  assert.deepEqual(activeTeam({}), [workspaceOwner]);
  assert.deepEqual(activeTeam({ ...next, [collaborators[0]]: "Viewer" }), activeTeam(previous));
});
