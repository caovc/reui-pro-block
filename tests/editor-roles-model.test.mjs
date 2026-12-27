import assert from "node:assert/strict";
import test from "node:test";
import {
  findRoles,
  initialInvite,
  invitationErrors,
  toggleRole,
} from "../src/blocks/application/editor-roles-model.ts";

test("Directory invitations preserve seven groups and distinct roles under risk and function searches", () => {
  const groups = findRoles("");
  assert.equal(groups.length, 7);
  const names = groups.flatMap((group) => group.roles.map((r) => r.name));
  assert.equal(names.length, 16);
  assert.equal(new Set(names).size, names.length);
  assert.deepEqual(
    findRoles(" MFA  ").flatMap((group) => group.roles.map((r) => r.name)),
    ["Secret manager", "Identity admin"],
  );
  assert.equal(findRoles("Finance roles")[0].roles.length, 3);
  assert.deepEqual(
    findRoles("Privileged")[0].roles.map((r) => r.name),
    ["Organization owner"],
  );
  assert.deepEqual(findRoles("unknown"), []);
  assert.deepEqual(findRoles(" "), groups);
});

test("Role selections survive filtering, removing a role leaves previous drafts intact", () => {
  const before = initialInvite.roles;
  const next = toggleRole(before, "Secret manager");
  assert.deepEqual(toggleRole(next, "Secret manager"), before);
  assert.deepEqual(toggleRole(next, "Finance analyst"), [
    "Developer",
    "Workspace viewer",
    "Secret manager",
  ]);
  assert.deepEqual(before, ["Developer", "Finance analyst", "Workspace viewer"]);
});

test("Invitations require a known recipient and at least one valid permission", () => {
  assert.deepEqual(invitationErrors(initialInvite), {});
  assert.deepEqual(Object.keys(invitationErrors({ ...initialInvite, recipients: [], roles: [] })), [
    "recipients",
    "roles",
  ]);
  assert.ok(invitationErrors({ ...initialInvite, recipients: ["other@example.test"] }).recipients);
  assert.ok(invitationErrors({ ...initialInvite, roles: ["Unknown"] }).roles);
});
