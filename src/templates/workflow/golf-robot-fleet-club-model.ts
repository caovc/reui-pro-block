import { golfMembers, golfAsOf, golfNowMinute } from "./golf-robot-fleet-seed.ts";
import type { GolfBook, GolfTeeTime } from "./golf-robot-fleet-model.ts";
import type { GolfClubShopBook } from "./golf-robot-fleet-club-shop-model.ts";

export interface GolfClubPlayer {
  id: string;
  name: string;
  memberId: string | null;
  handicap: number | null;
}

/** The parent ledger persists and undoes these fields with the same raw book. */
export interface GolfClubBook {
  teeParties: Record<string, GolfClubPlayer[]>;
  futureTeeTimes: Record<string, GolfTeeTime[]>;
  members?: GolfClubMember[];
  accountEntries?: GolfHouseAccountEntry[];
  shop?: GolfClubShopBook;
}

export interface GolfHouseAccountEntry {
  id: string;
  memberId: string;
  kind: "Charge" | "Payment";
  amountCents: number;
  description: string;
  date: string;
  minute: number;
}

export interface GolfClubMember {
  id: string;
  name: string;
  number: string;
  email: string;
  phone: string;
  tier: "Full" | "Weekday" | "Senior" | "Junior" | "Corporate";
  status: "Active" | "On hold" | "Lapsed";
  handicap: number | null;
  rounds: number;
  balanceCents: number;
  locker: string;
  joined: string;
}

export function createGolfClubMembers(): GolfClubMember[] {
  const tiers: GolfClubMember["tier"][] = ["Full", "Weekday", "Senior", "Junior", "Corporate"];
  return golfMembers.map((name, index) => ({
    id: `golf-member-${index + 1}`,
    name,
    number: String(1400 + index * 7),
    email: `${name.toLowerCase().replaceAll(" ", ".")}@juniper.test`,
    phone: `+1 (202) 555-${String(100 + index).padStart(4, "0")}`,
    tier: tiers[index % tiers.length],
    status: index === 58 ? "On hold" : [16, 33, 59].includes(index) ? "Lapsed" : "Active",
    handicap: Math.round((3 + ((index * 13) % 245) / 10) * 10) / 10,
    rounds: 2 + ((index * 17) % 78),
    balanceCents: [0, 12400, 118500, -8000, 64200, 151700][index % 6],
    locker: index % 3 ? `${["A", "B", "C"][index % 3]}${String(20 + index).padStart(3, "0")}` : "",
    joined: `${2013 + (index % 12)}-04-15`,
  }));
}

export function readGolfClubMembers(book: GolfBook) {
  return book.club?.members ?? createGolfClubMembers();
}

function applyGolfHouseAccount(
  book: GolfBook,
  memberKey: string,
  amountCents: number,
  transactionId: string,
  description: string,
  kind: GolfHouseAccountEntry["kind"],
): GolfBook {
  if (!transactionId.trim()) throw new Error("A transaction reference is required.");
  if (book.club?.accountEntries?.some((entry) => entry.id === transactionId)) return book;
  if (!Number.isSafeInteger(amountCents) || amountCents < 0)
    throw new Error("Enter a valid whole-cent amount.");
  if (amountCents === 0) return book;
  const members = readGolfClubMembers(book);
  const member = members.find((row) => row.id === memberKey || row.name === memberKey);
  if (!member) throw new Error("Choose a club member for this house account.");
  if (!description.trim()) throw new Error("A transaction description is required.");
  const balanceCents = member.balanceCents + (kind === "Charge" ? amountCents : -amountCents);
  if (!Number.isSafeInteger(balanceCents))
    throw new Error("This amount exceeds the account limit.");
  const entry: GolfHouseAccountEntry = {
    id: transactionId,
    memberId: member.id,
    kind,
    amountCents,
    description: description.trim(),
    date: golfClubToday,
    minute: golfNowMinute,
  };
  return {
    ...book,
    club: {
      ...createGolfClubBook(),
      ...book.club,
      members: members.map((row) => (row.id === member.id ? { ...row, balanceCents } : row)),
      accountEntries: [...(book.club?.accountEntries ?? []), entry],
    },
  };
}

export function chargeGolfHouseAccount(
  book: GolfBook,
  memberIdOrName: string,
  amountCents: number,
  transactionId: string,
  description: string,
) {
  return applyGolfHouseAccount(
    book,
    memberIdOrName,
    amountCents,
    transactionId,
    description,
    "Charge",
  );
}

export function recordGolfHousePayment(
  book: GolfBook,
  memberIdOrName: string,
  amountCents: number,
  transactionId: string,
  description: string,
) {
  if (amountCents <= 0) throw new Error("Enter a payment greater than zero.");
  return applyGolfHouseAccount(
    book,
    memberIdOrName,
    amountCents,
    transactionId,
    description,
    "Payment",
  );
}

export function createGolfClubBook(): GolfClubBook {
  return { teeParties: {}, futureTeeTimes: {}, members: createGolfClubMembers() };
}

export function golfMemberId(name: string, book?: GolfBook) {
  if (book) return readGolfClubMembers(book).find((member) => member.name === name)?.id ?? null;
  const index = golfMembers.indexOf(name);
  return index < 0 ? null : `golf-member-${index + 1}`;
}

export function golfInitialParty(
  time: GolfTeeTime,
  index: number,
  book?: GolfBook,
): GolfClubPlayer[] {
  return Array.from({ length: time.players }, (_, player) => {
    const name =
      player === 0 ? time.member : golfMembers[(index + player * 7) % golfMembers.length];
    const guest = player > 0 && index % 3 === 0 && player % 2 === 1;
    return {
      id: `${time.id}-player-${player + 1}`,
      name: guest ? `${name.split(" ")[0]} Grey` : name,
      memberId: guest ? null : golfMemberId(name, player === 0 ? book : undefined),
      handicap: Math.round((3 + ((index * 3 + player * 7) % 240) / 10) * 10) / 10,
    };
  });
}

export function golfTeeDisplayStatus(time: GolfTeeTime) {
  return time.status === "On course" && time.minute < golfNowMinute - 255
    ? "Finished"
    : time.status;
}

export const golfClubToday = golfAsOf.slice(0, 10);
export function golfClubDay(offset: number) {
  const day = new Date(`${golfClubToday}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + offset);
  return day.toISOString().slice(0, 10);
}

export function golfClubTeeTimes(book: GolfBook, date = golfClubToday): GolfTeeTime[] {
  if (date === golfClubToday) return book.teeTimes;
  const saved = book.club?.futureTeeTimes;
  if (saved && Object.hasOwn(saved, date)) return saved[date];
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  const course = date > golfClubToday ? book.admin?.course : undefined;
  const first = course?.firstTee ?? book.teeTimes[0].minute;
  const last = course?.lastTee ?? book.teeTimes.at(-1)!.minute;
  const interval = course?.teeInterval ?? 8;
  const count = Math.floor((last - first) / interval) + 1;
  const members = readGolfClubMembers(book);
  return Array.from({ length: Math.max(0, count) }, (_, index) => {
    const time = book.teeTimes[index % book.teeTimes.length];
    const available = (index + day) % 3 === 0 || index % 7 === 0;
    const memberIndex = (index + day * 3) % golfMembers.length;
    const member = members.find((row) => row.id === `golf-member-${memberIndex + 1}`);
    return {
      ...time,
      id: `${date}-golf-tee-${index + 1}`,
      minute: first + index * interval,
      member: available ? "" : (member?.name ?? golfMembers[memberIndex]),
      players: available ? 0 : [2, 3, 4][index % 3],
      caddies: available ? 0 : index % 3,
      status: available ? "Available" : "Booked",
    };
  });
}

export function golfTeeParty(book: GolfBook, time: GolfTeeTime, date = golfClubToday) {
  const parties = book.club?.teeParties;
  const party =
    parties && Object.hasOwn(parties, time.id)
      ? parties[time.id]
      : golfInitialParty(
          time,
          golfClubTeeTimes(book, date).findIndex((row) => row.id === time.id),
          book,
        );
  const members = readGolfClubMembers(book);
  return party.map((player) => {
    const member = members.find((row) => row.id === player.memberId);
    return member ? { ...player, name: member.name, handicap: member.handicap } : player;
  });
}

export interface GolfClubChange {
  book: GolfBook;
  notice: string;
}

function saveGolfTeeTime(
  book: GolfBook,
  time: GolfTeeTime,
  date: string,
  party?: GolfClubPlayer[],
): GolfBook {
  const club = { ...createGolfClubBook(), ...book.club };
  if (party) club.teeParties = { ...club.teeParties, [time.id]: party };
  const times = golfClubTeeTimes(book, date).map((row) => (row.id === time.id ? time : row));
  if (date === golfClubToday) return { ...book, club, teeTimes: times };
  club.futureTeeTimes = { ...club.futureTeeTimes, [date]: times };
  return { ...book, club };
}

function findGolfTeeTime(book: GolfBook, id: string, date: string) {
  const time = golfClubTeeTimes(book, date).find((row) => row.id === id);
  if (!time) throw new Error("That tee time is no longer available.");
  return time;
}

export function addGolfTeePlayer(
  book: GolfBook,
  id: string,
  player: GolfClubPlayer,
  date = golfClubToday,
): GolfClubChange {
  const time = findGolfTeeTime(book, id, date);
  const party = golfTeeParty(book, time, date);
  if (party.length >= 4) throw new Error("This group already has four players.");
  if (!player.id || !player.name.trim()) throw new Error("Enter the player's name.");
  if (
    (player.handicap === null && !player.memberId) ||
    (player.handicap !== null &&
      (!Number.isFinite(player.handicap) || player.handicap < -10 || player.handicap > 54))
  )
    throw new Error("Enter a handicap between -10 and 54.");
  if (
    party.some(
      (row) => row.id === player.id || (player.memberId && row.memberId === player.memberId),
    )
  )
    throw new Error("That player is already in this group.");
  const nextParty = [...party, { ...player, name: player.name.trim() }];
  const next = {
    ...time,
    member: nextParty[0].name,
    players: nextParty.length,
    status: time.status === "Available" ? ("Booked" as const) : time.status,
  };
  return {
    book: saveGolfTeeTime(book, next, date, nextParty),
    notice: `${player.name.trim()} added to the group.`,
  };
}

export function removeGolfTeePlayer(
  book: GolfBook,
  id: string,
  playerId: string,
  date = golfClubToday,
): GolfClubChange {
  const time = findGolfTeeTime(book, id, date);
  const party = golfTeeParty(book, time, date);
  const removed = party.find((row) => row.id === playerId);
  if (!removed) throw new Error("That player is no longer in this group.");
  const nextParty = party.filter((row) => row.id !== playerId);
  return {
    book: saveGolfTeeTime(
      book,
      {
        ...time,
        member: nextParty[0]?.name ?? "",
        players: nextParty.length,
        caddies: Math.min(time.caddies, nextParty.length),
        status: nextParty.length ? time.status : "Available",
      },
      date,
      nextParty,
    ),
    notice: `${removed.name} removed from the group.`,
  };
}

export function cancelGolfTeeTime(
  book: GolfBook,
  id: string,
  date = golfClubToday,
): GolfClubChange {
  const time = findGolfTeeTime(book, id, date);
  if (!time.players) throw new Error("This tee time is already available.");
  return {
    book: saveGolfTeeTime(
      book,
      { ...time, players: 0, caddies: 0, member: "", status: "Available" },
      date,
      [],
    ),
    notice: "Booking cancelled. All four places are available again.",
  };
}

export function advanceGolfTeeTime(book: GolfBook, id: string): GolfClubChange {
  const time = findGolfTeeTime(book, id, golfClubToday);
  if (time.status === "On the tee") return departGolfTeeTime(book, id);
  const departures: Partial<Record<GolfTeeTime["status"], GolfTeeTime["status"]>> = {
    Booked: "Checked in",
    "Checked in": "On the tee",
  };
  const next = departures[time.status];
  if (!next) throw new Error("This group has no further departure step.");
  return {
    book: saveGolfTeeTime(book, { ...time, status: next }, golfClubToday),
    notice: `${time.member}'s group is ${next.toLowerCase()}.`,
  };
}

export function departGolfTeeTime(book: GolfBook, id: string): GolfClubChange {
  const time = findGolfTeeTime(book, id, golfClubToday);
  if (!time.players) throw new Error("Book a group before sending it to the course.");
  if (time.status === "On course") return { book, notice: "This group is already on the course." };
  const ready = book.robots.filter(
    (robot) => robot.group === "Caddies" && robot.status === "Ready",
  );
  if (ready.length < time.caddies)
    throw new Error(
      `This group needs ${time.caddies} caddies, but only ${ready.length} are ready. Release caddies from the barn first.`,
    );
  const ids = new Set(ready.slice(0, time.caddies).map((robot) => robot.id));
  const next = saveGolfTeeTime(book, { ...time, status: "On course" }, golfClubToday);
  return {
    book: {
      ...next,
      robots: book.robots.map((robot) =>
        ids.has(robot.id)
          ? { ...robot, status: "Working", bay: null, hole: 1, task: `Following ${time.member}` }
          : robot,
      ),
    },
    notice: `${time.member}'s group is on the course with ${time.caddies} follow caddies.`,
  };
}

export function bookGolfTeeTime(
  book: GolfBook,
  id: string,
  draft: { member: string; players: number; holes: 9 | 18; caddies: number },
  date = golfClubToday,
): GolfClubChange {
  const time = findGolfTeeTime(book, id, date);
  if (time.players) throw new Error("This tee time has already been booked.");
  if (!readGolfClubMembers(book).some((member) => member.name === draft.member))
    throw new Error("Choose a club member to lead the group.");
  if (!Number.isInteger(draft.players) || draft.players < 1 || draft.players > 4)
    throw new Error("Choose between one and four players.");
  if (![9, 18].includes(draft.holes)) throw new Error("Choose a nine- or eighteen-hole round.");
  if (!Number.isInteger(draft.caddies) || draft.caddies < 0 || draft.caddies > draft.players)
    throw new Error("Caddies cannot exceed the number of players.");
  const next = { ...time, ...draft, status: "Booked" as const };
  const party = golfInitialParty(next, 0).map((player, index) =>
    index === 0
      ? { ...player, memberId: golfMemberId(draft.member, book) }
      : { ...player, name: `Guest ${index} of ${draft.member.split(" ")[0]}`, memberId: null },
  );
  return {
    book: saveGolfTeeTime(book, next, date, party),
    notice: "Tee time booked for your group.",
  };
}

export function golfTeeNextAction(time: GolfTeeTime) {
  switch (time.status) {
    case "Booked":
      return "Check in";
    case "Checked in":
      return "Send to tee";
    case "On the tee":
      return "Tee off";
    default:
      return null;
  }
}
