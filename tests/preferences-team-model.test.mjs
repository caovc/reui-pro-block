import assert from "node:assert/strict";
import test from "node:test";
import {
  reviewWorkspace,
  reviewTeamBilling,
  teamPreviewMembers,
} from "../src/blocks/application/preferences-team-model.ts";
import {
  driveBillingInitial,
  driveWorkspaceInitial,
  driveMembersInitial,
} from "../src/templates/collaboration/drive-settings-data.ts";

test("Workspace saves one DNS label and a normalized contact without mutating Drive defaults", () => {
  const result = reviewWorkspace({
    workspaceName: "  Studio  ",
    subdomain: "  STUDIO-4 ",
    supportEmail: "  HELLO@Brick.test  ",
  });
  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.value, {
    workspaceName: "Studio",
    subdomain: "studio-4",
    supportEmail: "hello@brick.test",
  });
  for (const subdomain of ["", "a b", "www.example.org", "-desk", "desk-", "a".repeat(64)]) {
    assert.ok(reviewWorkspace({ ...driveWorkspaceInitial, subdomain }).errors.subdomain);
  }
  assert.deepEqual(
    Object.keys(
      reviewWorkspace({ ...driveWorkspaceInitial, workspaceName: "", supportEmail: "invalid" })
        .errors,
    ),
    ["workspaceName", "supportEmail"],
  );
  assert.deepEqual(reviewWorkspace({ ...driveWorkspaceInitial, subdomain: "a" }).errors, {});
});

test("Team billing only retains current approvers and never mutates the nine-person template", () => {
  assert.equal(teamPreviewMembers.length, 6);
  assert.equal(driveMembersInitial.length, 9);
  const candidate = {
    ...driveBillingInitial,
    approverIds: [teamPreviewMembers[0].id, "removed-member"],
    costCenter: "  Support  ",
  };
  const result = reviewTeamBilling(candidate, teamPreviewMembers);
  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.value.approverIds, [teamPreviewMembers[0].id]);
  assert.equal(result.value.costCenter, "Support");
  assert.equal(candidate.approverIds.length, 2);
  const invalid = reviewTeamBilling(
    { ...candidate, billingOwner: "a@", invoiceEmail: "blank", costCenter: " " },
    [],
  );
  assert.deepEqual(Object.keys(invalid.errors), [
    "billingOwner",
    "approverIds",
    "invoiceEmail",
    "costCenter",
  ]);
});
