import assert from "node:assert/strict";
import test from "node:test";
import {
  contacts,
  contactAccounts,
  contactLists,
  changeContacts,
  dealAmount,
  openValue,
} from "../src/blocks/data/deals-contacts-model.ts";
import { matchesDirectory } from "../src/blocks/data/members-people-model.ts";

test("contacts reject duplicate identities, normalize account names and never inherit another account's deals", () => {
  const person = {
    name: " Eva   Moss ",
    email: "  EVA@BIRCH.EXAMPLE ",
    account: "  ALPINE freight ",
    owner: "Noah Vale",
    stage: "Lead",
  };
  const add = (patch = {}) =>
    changeContacts(contacts, { kind: "new", person: { ...person, ...patch } });
  assert.equal(contactAccounts(contacts).length, 11);
  for (const patch of [
    { name: " " },
    { email: contacts[0].email.toUpperCase() },
    { email: "a@b.example,b@b.example" },
    { email: "a@b.example;" },
    { account: "" },
    { owner: "missing" },
    { stage: "missing" },
  ])
    assert.equal(add(patch).ok, false);
  const result = add();
  assert.equal(result.ok, true);
  const [row] = result.rows;
  assert.equal(row.name, "Eva Moss");
  assert.equal(row.account, "Alpine Freight");
  assert.equal(row.email, "eva@birch.example");
  assert.equal(contactAccounts(result.rows).length, 11);
  assert.equal(openValue(row), 0);
  assert.equal(openValue(contacts[7]), 84000);
  assert.equal(dealAmount(contacts[7]), "$84K");
});

test("bulk owner assignment uses exact stable IDs and fails stale selections before changing any row", () => {
  const [first, second, third] = contacts;
  const change = { kind: "owner", owner: "Noah Vale", ids: [third.id, first.id, first.id] };
  const result = changeContacts([...contacts].reverse(), change);
  assert.equal(result.rows.at(-1).owner, "Noah Vale");
  assert.equal(result.rows.at(-2), second);
  assert.equal(result.rows.at(-3).owner, "Noah Vale");
  assert.equal(changeContacts(contacts, { ...change, ids: [first.id, "gone"] }).ok, false);
  assert.equal(changeContacts(contacts, { ...change, owner: "No access" }).ok, false);
  assert.equal(first.owner, "Sana Quinn");
});

test("case-insensitive list insertion deduplicates memberships and feeds the real list filter", () => {
  const [a, b, c] = contacts;
  const add = (rows, ids, name) => changeContacts(rows, { kind: "list", ids, name });
  for (const name of [" ", "x".repeat(49)]) assert.equal(add(contacts, [a.id], name).ok, false);
  const result = add(contacts, [a.id, b.id], "  Field  Trip ");
  const updated = add(result.rows, [b.id, c.id], "field trip");
  assert.deepEqual(contactLists(updated.rows), ["Field Trip"]);
  assert.deepEqual(updated.rows[1].lists, ["Field Trip"]);
  assert.equal(add(updated.rows, [a.id, b.id], "FIELD TRIP").ok, false);
  const found = updated.rows.filter((row) =>
    matchesDirectory(
      { lists: row.lists },
      { type: "rule", operator: "has_any_of", path: ["lists"], value: ["Field Trip"] },
    ),
  );
  assert.deepEqual(
    found.map((row) => row.id),
    [a.id, b.id, c.id],
  );
});

test("logging an email changes only the local contact, keeps account value, and deletes by ID", () => {
  const [row] = contacts;
  const log = { kind: "log", id: row.id, subject: "  Follow   up ", note: "  Thursday\n10am  " };
  assert.equal(changeContacts(contacts, { ...log, subject: "\n" }).ok, false);
  const result = changeContacts(contacts, log);
  assert.deepEqual(result.rows[0].emails, [{ subject: "Follow up", note: "Thursday\n10am" }]);
  assert.equal(result.rows[0].activity, "Email");
  assert.equal(result.rows[0].when, "Just now");
  assert.deepEqual(result.rows[0].deals, row.deals);
  assert.equal(result.rows[1], contacts[1]);
  const deleted = changeContacts(result.rows, { kind: "delete", id: row.id });
  assert.deepEqual(deleted.rows, contacts.slice(1));
  assert.equal(changeContacts(deleted.rows, log).ok, false);
});
