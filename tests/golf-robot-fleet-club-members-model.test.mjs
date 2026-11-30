import assert from "node:assert/strict";
import test from "node:test";
import { createGolfBook } from "../src/templates/workflow/golf-robot-fleet-model.ts";
import {
  chargeGolfHouseAccount,
  recordGolfHousePayment,
  readGolfClubMembers,
  golfTeeParty,
  bookGolfTeeTime,
  golfClubDay,
  golfClubTeeTimes,
} from "../src/templates/workflow/golf-robot-fleet-club-model.ts";
import {
  addGolfClubMember,
  updateGolfClubMember,
  removeGolfClubMember,
  setGolfClubMemberStatus,
  parseGolfPayment,
  golfMemberStatement,
  golfMemberRounds,
  golfMemberCsv,
} from "../src/templates/workflow/golf-robot-fleet-club-members-model.ts";

const draft = {
  name: "Morgan Ash",
  email: "morgan@juniper.test",
  phone: "(202) 555-0180",
  tier: "Full",
  handicap: null,
  locker: "c028",
};

test("a new member starts active with a unique number, no recorded index, no rounds and zero balance", () => {
  const book = createGolfBook();
  const original = JSON.stringify(book);
  const next = addGolfClubMember(book, draft, "new-member").book;
  const added = readGolfClubMembers(next).at(-1);
  assert.equal(readGolfClubMembers(next).length, 61);
  assert.equal(added.status, "Active");
  assert.equal(added.handicap, null);
  assert.equal(added.rounds, 0);
  assert.equal(added.balanceCents, 0);
  assert.equal(added.locker, "C028");
  assert.equal(new Set(readGolfClubMembers(next).map((member) => member.number)).size, 61);
  assert.deepEqual(golfMemberRounds(added), []);
  assert.equal(JSON.stringify(book), original);
});

test("invalid member fields and duplicate email leave every ledger unchanged", () => {
  const book = createGolfBook();
  const original = JSON.stringify(book);
  for (const patch of [
    { name: " " },
    { email: "broken" },
    { email: readGolfClubMembers(book)[0].email.toUpperCase() },
    { tier: "Unknown" },
    { handicap: NaN },
    { handicap: 54.1 },
    { handicap: -10.1 },
  ]) {
    assert.throws(() => addGolfClubMember(book, { ...draft, ...patch }, "new-member"));
    assert.equal(JSON.stringify(book), original);
  }
});

test("a recorded member index rejects extra decimals before it can block event entry", () => {
  const book = createGolfBook();
  const before = JSON.stringify(book);
  assert.throws(
    () => addGolfClubMember(book, { ...draft, handicap: 12.34 }, "new-member"),
    /one decimal/,
  );
  const member = readGolfClubMembers(book)[0];
  assert.throws(
    () => updateGolfClubMember(book, member.id, { ...member, handicap: -0.15 }),
    /one decimal/,
  );
  assert.equal(JSON.stringify(book), before);
});

test("member edits propagate their name and index into the same tee party and legacy core links", () => {
  const book = createGolfBook();
  const member = readGolfClubMembers(book).find((member) =>
    book.teeTimes.some((time) => time.member === member.name),
  );
  const time = book.teeTimes.find((time) => time.member === member.name);
  const before = golfTeeParty(book, time);
  const next = updateGolfClubMember(book, member.id, {
    ...member,
    name: "River Ash",
    handicap: null,
  }).book;
  assert.equal(readGolfClubMembers(next).find((row) => row.id === member.id).handicap, null);
  assert.equal(next.teeTimes.find((row) => row.id === time.id).member, "River Ash");
  const player = golfTeeParty(
    next,
    next.teeTimes.find((row) => row.id === time.id),
  ).find((player) => player.memberId === member.id);
  assert.equal(player.name, "River Ash");
  assert.equal(player.handicap, null);
  assert.equal(before[0].name, member.name);
  assert.equal(readGolfClubMembers(book).find((row) => row.id === member.id).name, member.name);
});

test("membership hold and reactivation preserve balances, member identity and linked records", () => {
  const book = createGolfBook();
  const member = readGolfClubMembers(book)[1];
  const held = setGolfClubMemberStatus(book, member.id, "On hold").book;
  assert.deepEqual(readGolfClubMembers(held)[1], { ...member, status: "On hold" });
  const active = setGolfClubMemberStatus(held, member.id, "Active").book;
  assert.deepEqual(readGolfClubMembers(active)[1], member);
  assert.equal(active.requests, book.requests);
  assert.equal(active.teeTimes, book.teeTimes);
});

test("renaming a member keeps the original identity in generated future tee sheets", () => {
  const book = createGolfBook();
  const date = golfClubDay(1);
  const time = golfClubTeeTimes(book, date).find((time) => time.players > 0);
  const member = readGolfClubMembers(book).find((member) => member.name === time.member);
  const next = updateGolfClubMember(book, member.id, { ...member, name: "River Ashwood" }).book;
  const future = golfClubTeeTimes(next, date).find((row) => row.id === time.id);
  assert.equal(future.member, "River Ashwood");
  assert.equal(golfTeeParty(next, future, date)[0].memberId, member.id);
});

test("unused new members can be removed; account and future booking history protects the roster", () => {
  const book = addGolfClubMember(createGolfBook(), draft, "new-member").book;
  assert.equal(readGolfClubMembers(removeGolfClubMember(book, "new-member").book).length, 60);
  const charged = chargeGolfHouseAccount(book, "new-member", 1200, "charge-new", "Club purchase");
  assert.throws(() => removeGolfClubMember(charged, "new-member"), /Settle/);
  const settled = recordGolfHousePayment(charged, "new-member", 1200, "pay-new", "Card payment");
  assert.throws(() => removeGolfClubMember(settled, "new-member"), /club activity/);
  const date = golfClubDay(1);
  const time = golfClubTeeTimes(book, date).find((time) => !time.players);
  const booked = bookGolfTeeTime(
    book,
    time.id,
    { member: draft.name, players: 1, holes: 18, caddies: 0 },
    date,
  ).book;
  assert.throws(() => removeGolfClubMember(booked, "new-member"), /club activity/);
});

test("payment parsing preserves cents and rejects partial numbers, exponents and zero", () => {
  assert.equal(parseGolfPayment("12.34"), 1234);
  assert.equal(parseGolfPayment(" 8.1 "), 810);
  for (const input of ["", "0", "-1", "1.234", "1e3", "12 dollars", "Infinity", "9007199254740991"])
    assert.throws(() => parseGolfPayment(input));
});

test("statements reconcile opening balance, exactly once charges and payments to the member balance", () => {
  const book = createGolfBook();
  const member = readGolfClubMembers(book)[1];
  const charged = chargeGolfHouseAccount(book, member.id, 1234, "charge-1", "Pro shop");
  const next = recordGolfHousePayment(charged, member.id, 500, "payment-1", "Check payment");
  const updated = readGolfClubMembers(next)[1];
  const rows = golfMemberStatement(next, updated);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].balanceCents, updated.balanceCents);
  assert.equal(rows.at(-1).balanceCents, member.balanceCents);
  assert.equal(rows[1].chargeCents, 1234);
  assert.equal(rows[0].paymentCents, 500);
  assert.equal(rows[0].balanceCents, member.balanceCents + 734);
});

test("statement CSV escapes member content and leaves real line boundaries", () => {
  assert.equal(
    golfMemberCsv([
      ["Name", "Balance"],
      ['Morgan "Ash", Jr', 1200],
    ]),
    '"Name","Balance"\r\n"Morgan ""Ash"", Jr","1200"',
  );
});
