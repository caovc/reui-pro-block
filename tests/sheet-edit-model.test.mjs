import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  closeTicketEdits,
  newTicket,
  pendingFields,
  ticketError,
  ticketFields,
} from "../src/blocks/application/sheet-edit-model.ts";

test("ticket row saves and discards leave other rows in progress", () => {
  const before = {
    saved: newTicket(),
    edits: { status: "Resolved", channel: "  design-queue  ", updates: false },
    updated: false,
  };
  const saved = closeTicketEdits(before, ["channel"], true);
  assert.equal(saved.saved.channel, "design-queue");
  assert.equal(saved.saved.status, "Open");
  assert.equal(saved.updated, true);
  assert.deepEqual(saved.edits, { status: "Resolved", updates: false });
  const discarded = closeTicketEdits(saved, ["status"], false);
  assert.deepEqual(pendingFields(discarded), ["updates"]);
  assert.equal(discarded.saved.status, "Open");
  assert.equal(before.saved.channel, "identity-access");
  assert.equal(before.updated, false);
});

test("save all refuses invalid channels without partially saving edits", () => {
  for (const channel of ["  ", "-invalid", "bad channel", "#duplicate-hash", "x".repeat(65)]) {
    const state = { saved: newTicket(), edits: { status: "Pending", channel }, updated: false };
    assert.match(ticketError("channel", state.edits), /channel name/);
    assert.equal(closeTicketEdits(state, ticketFields, true), state);
    assert.equal(closeTicketEdits(state, ["status"], true).saved.status, "Pending");
  }
});

test("cleared multiselects and false toggles persist, equivalent draft values stay clean", () => {
  const saved = newTicket();
  const edits = {
    tags: [...saved.tags].reverse(),
    owners: [],
    updates: false,
    sla: false,
    due: new Date(saved.due),
    channel: " " + saved.channel + " ",
  };
  const state = { saved, edits, updated: false };
  assert.deepEqual(pendingFields(state), ["sla", "owners", "updates"]);
  const result = closeTicketEdits(state, ticketFields, true);
  assert.deepEqual(result.edits, {});
  assert.equal(result.saved.sla, false);
  assert.equal(result.saved.updates, false);
  assert.deepEqual(result.saved.owners, []);
});
