import assert from "node:assert/strict";
import test from "node:test";
import {
  directory,
  changeMembers,
  rosterSummary,
  planSeats,
} from "../src/blocks/data/members-directory-model.ts";
import {
  checkAddresses,
  matchesDirectory,
  matchPeople,
} from "../src/blocks/data/members-people-model.ts";
import {
  accessTeam,
  accessDate,
  accessCsv,
  changeAccess,
  usage,
  filterAccess,
  daysLeft,
} from "../src/blocks/data/members-access-model.ts";
import {
  initialDelivery,
  alertChoice,
  toggleChannel,
} from "../src/blocks/data/members-access-alerts-model.ts";

test("ReUI directory query preserves nested disjunctions, exact team membership and incomplete chips", () => {
  const item = { name: "Ada Jordan", teams: ["Engineering", "Design"], status: "Active" };
  const rule = (key, operator, value, negated = false) => ({
    type: "rule",
    operator,
    path: [key],
    value,
    negated,
  });
  const group = (combinator, ...rules) => ({ type: "group", combinator, rules });
  const matches = (query) => matchesDirectory(item, query);
  const engineering = rule("teams", "has_all_of", ["Engineering", "Design"]);
  assert.equal(
    matches(
      group(
        "and",
        engineering,
        rule("teams", "has_none_of", ["Eng"]),
        rule("status", "is_any_of", ["Active", "Pending"]),
      ),
    ),
    true,
  );
  assert.equal(
    matches(
      group(
        "or",
        rule("teams", "has_any_of", []),
        rule("teams", "has_all_of", ["Engineering", "Sales"]),
        rule("status", "is", "Pending"),
      ),
    ),
    false,
  );
  assert.equal(
    matches(
      group(
        "and",
        rule("teams", "has_all_of", ["Engineering", "Sales"], true),
        group("or", rule("name", "contains", "JORD"), rule("status", "is", "Off")),
      ),
    ),
    true,
  );
  assert.equal(matches(rule("teams", "empty")), false);
  assert.equal(matchesDirectory({ teams: [] }, rule("teams", "empty")), true);
  assert.equal(matches(rule("teams", "has_all_of", ["Design"], true)), false);
  assert.equal(matches(rule("name", "not_contains", "ada")), false);
  assert.equal(matches(rule("name", "contains", undefined)), true);
});

test("the invitation wizard normalizes complete batches and catches existing or repeated addresses", () => {
  assert.equal(
    checkAddresses("  Jules@Birch.EXAMPLE,\njules@birch.example ").error,
    "This email is already in the list.",
  );
  assert.equal(
    checkAddresses("ava@test.example", ["  AVA@test.example "]).error,
    "This email is already in the list.",
  );
  for (const value of [" ; ", "a@b", "a..b@host.example", "person@test.example,second-email"])
    assert.ok(checkAddresses(value).error);
  const { people } = checkAddresses("  JULES.Rivera@Birch.Example,\naru@partner.example");
  assert.deepEqual(
    people.map((row) => row.email),
    ["jules.rivera@birch.example", "aru@partner.example"],
  );
});

test("workspace role changes are ID based, cannot demote the owner and return accurate seat totals", () => {
  assert.deepEqual(rosterSummary(directory), { occupied: 68, invitations: 5 });
  const [a, b, c] = directory;
  const owner = directory.find((row) => row.role === "Owner");
  assert.deepEqual(matchPeople(directory, [b.id, "gone", b.id, a.id]), [a, b]);
  for (const kind of ["role", "remove", "deactivate", "suspend"]) {
    const result = changeMembers(directory, { kind, ids: [owner.id, b.id], role: "Admin" });
    assert.equal(result.ok, false);
    assert.match(result.error, /owner/);
  }
  const role = changeMembers(directory, { kind: "role", ids: [b.id], role: "Guest" });
  assert.equal(role.ok, true);
  assert.equal(role.rows[1].role, "Guest");
  assert.equal(rosterSummary(role.rows).occupied, 67);
  assert.equal(directory[1].role, "Member");
  const send = changeMembers(directory, { kind: "resend", ids: [a.id, b.id, c.id] });
  assert.equal(send.count, 1);
  assert.equal(send.rows[2].resends, 1);
  const removed = changeMembers(send.rows, { kind: "remove", ids: [c.id] });
  assert.deepEqual(rosterSummary(removed.rows), { occupied: 67, invitations: 4 });
  const paused = changeMembers(directory, { kind: "suspend", ids: [b.id] });
  assert.equal(paused.rows[1].status, "Suspended");
  assert.equal(rosterSummary(paused.rows).occupied, 68);
  const off = changeMembers(paused.rows, { kind: "deactivate", ids: [b.id] });
  assert.equal(rosterSummary(off.rows).occupied, 67);
  assert.deepEqual(changeMembers(off.rows, { kind: "restore", ids: [b.id] }).rows, directory);
});

test("the member directory admits guests at capacity and rejects transfers that require another seat", () => {
  const emails = Array.from({ length: 12 }, (_, i) => "member" + i + "@test.example").join(",");
  const full = changeMembers(directory, {
    kind: "invite",
    emails,
    teams: ["Product", "Product"],
    role: "Member",
  });
  assert.equal(rosterSummary(full.rows).occupied, planSeats);
  assert.deepEqual(full.rows[0].teams, ["Product"]);
  const invite = { kind: "invite", emails: "guest@birch.example", teams: [], role: "Member" };
  assert.equal(changeMembers(full.rows, invite).ok, false);
  const guest = changeMembers(full.rows, { ...invite, role: "Guest" });
  assert.equal(guest.ok, true);
  assert.equal(
    changeMembers(guest.rows, { kind: "role", role: "Member", ids: [guest.rows[0].id] }).ok,
    false,
  );
  assert.equal(changeMembers(full.rows, { kind: "restore", ids: [directory[0].id] }).ok, false);
});

test("expired access restarts today, live access extends from its end date, dates use the workspace clock", () => {
  assert.equal(accessDate(0), "Oct 17");
  assert.equal(accessDate(63), "Dec 19");
  const expired = accessTeam.guests.at(-1);
  const renew = (id) => changeAccess(accessTeam, { kind: "extend", id, days: 90 }).list;
  assert.equal(renew(expired.id).guests.at(-1).ends, 90);
  assert.equal(renew(accessTeam.guests[0].id).guests[0].ends, 94);
  const owner = accessTeam.members[0];
  assert.equal(
    changeAccess(accessTeam, { kind: "remove", section: "members", id: owner.id }).ok,
    false,
  );
  assert.equal(
    changeAccess(accessTeam, { kind: "member", role: "Member", id: owner.id }).ok,
    false,
  );
});

test("team access counts live reservations, rejects an over-capacity batch atomically, and releases revoked seats", () => {
  assert.deepEqual(usage(accessTeam), { reserved: 3, used: 12, remaining: 3, total: 17 });
  const emails = "one@test.example,two@test.example,three@test.example";
  const add = changeAccess(accessTeam, { kind: "invite", emails, role: "Admin" });
  assert.equal(usage(add.list).remaining, 0);
  const op = { kind: "invite", emails: "extra@test.example", role: "Member" };
  assert.equal(changeAccess(add.list, op).ok, false);
  assert.equal(changeAccess(accessTeam, { ...op, emails: emails + "," + op.emails }).ok, false);
  assert.equal(changeAccess(accessTeam, { ...op, emails: "GARNER@BIRCH.EXAMPLE" }).ok, false);
  assert.equal(changeAccess(add.list, { ...op, role: "Guest Viewer" }).ok, true);
  const old = accessTeam.invites.at(-1);
  assert.ok(daysLeft(old) <= 0);
  const sent = changeAccess(add.list, { kind: "resend", ids: [old.id, old.id] });
  assert.equal(sent.count, 1);
  assert.equal(daysLeft(sent.list.invites.at(-1)), 7);
  assert.equal(usage(sent.list).remaining, 0);
  const revoked = changeAccess(sent.list, {
    kind: "remove",
    section: "invites",
    id: "one@test.example",
  });
  assert.equal(usage(revoked.list).remaining, 1);
  assert.equal(usage(accessTeam).remaining, 3);
});

test("search feeds company and person exports, with CSV escaping and formula protection", () => {
  const visible = filterAccess(accessTeam, "LiNden");
  assert.equal(visible.guests.length, 1);
  assert.equal(visible.invites.length, 1);
  assert.equal(visible.members.length, 0);
  const data = accessCsv(
    { ...visible, guests: [{ ...visible.guests[0], name: '=A"1' }] },
    "guests",
  );
  assert.equal(data.split("\r\n").length, 2);
  assert.match(data, /"'=A""1"/);
  assert.match(data, /Linden Audit/);
});

test("pausing routine alert delivery preserves its matrix and never removes a security event’s last channel", () => {
  const paused = { ...initialDelivery, paused: true };
  assert.equal(toggleChannel(paused, "Member joined", "Email"), paused);
  assert.equal(toggleChannel(paused, "SCIM sync failed", "Email"), paused);
  const added = toggleChannel(paused, "SCIM sync failed", "Slack");
  assert.equal(alertChoice(added, "SCIM sync failed", "Email").disabled, false);
  const switched = toggleChannel(added, "SCIM sync failed", "Email");
  assert.deepEqual(switched.alerts["SCIM sync failed"], ["Slack"]);
  assert.equal(alertChoice(switched, "SCIM sync failed", "Slack").last, true);
  assert.deepEqual(initialDelivery.alerts["SCIM sync failed"], ["Email"]);
});
