import assert from "node:assert/strict";
import { test } from "node:test";
import {
  invitationIssue,
  newBatch,
  reviewBatch,
} from "../src/blocks/application/wizard-invites-model.ts";

test("The original invitation batch has separate editable roles and independent resets", () => {
  const batch = newBatch();
  const review = reviewBatch(batch);
  assert.equal(review.ready, 3);
  assert.equal(review.canQueue, true);
  assert.deepEqual(
    review.mix.map(({ count }) => count),
    [2, 1, 0],
  );
  batch.members[1].role = "Admin";
  assert.deepEqual(
    reviewBatch(batch).mix.map(({ count }) => count),
    [1, 1, 1],
  );
  assert.equal(newBatch().members[1].role, "Viewer");
  assert.equal(invitationIssue(batch, 3), null);
});

test("Email validation flags both rows in a duplicate pair without changing typed text", () => {
  const batch = newBatch();
  batch.members[1].email = "  REA@bricklane.example ";
  const review = reviewBatch(batch);
  assert.equal(review.ready, 1);
  assert.equal(review.validAddresses, false);
  assert.equal(review.assigned, true);
  assert.deepEqual(
    review.members.map(({ status }) => status),
    ["Duplicate email", "Duplicate email", "Ready"],
  );
  assert.equal(batch.members[1].email, "  REA@bricklane.example ");
  assert.equal(invitationIssue(batch, 3).field, "email-1");
  batch.members[1].email = "river.dale+test@bricklane.example";
  const corrected = reviewBatch(batch);
  assert.equal(corrected.members[1].initials, "RD");
  assert.equal(corrected.members[1].name, "River Dale");
  assert.equal(corrected.canQueue, true);
});

test("Incomplete invitees must be fixed before queuing, even if Members was skipped", () => {
  const batch = newBatch();
  batch.members = [];
  assert.equal(reviewBatch(batch).canQueue, false);
  assert.equal(invitationIssue(batch, 3).field, "add");
  const entry = { id: 14, email: "", role: "" };
  batch.members.push(entry);
  for (const address of [
    "",
    "bad",
    ".name@org.example",
    "me@invalid",
    "me@two..example",
    "me@@org.example",
    "a@b.example,other",
  ]) {
    entry.email = address;
    assert.equal(invitationIssue(batch, 3).field, "email-14");
    assert.equal(reviewBatch(batch).members[0].status, "Invalid email");
  }
  entry.email = "new@org.example";
  assert.equal(reviewBatch(batch).members[0].status, "Needs role");
  assert.equal(invitationIssue(batch, 3).field, "role-14");
  entry.role = "Owner";
  assert.equal(reviewBatch(batch).canQueue, false);
  entry.role = "Admin";
  assert.equal(reviewBatch(batch).canQueue, true);
});

test("Delivery requires a sender and a known expiry, but an invite note is optional", () => {
  const draft = { ...newBatch(), sender: " ", expires: "No expiry" };
  assert.equal(invitationIssue(draft, 1), null);
  assert.equal(invitationIssue(draft, 2).field, "sender");
  draft.sender = "Studio admin";
  assert.equal(invitationIssue(draft, 3).field, "expires");
  assert.equal(reviewBatch(draft).canQueue, false);
  draft.expires = "30 days";
  assert.equal(invitationIssue(draft, 3), null);
  assert.equal(reviewBatch(draft).canQueue, true);
});
