import type { GolfBook } from "./golf-robot-fleet-model.ts";
import { golfNowMinute } from "./golf-robot-fleet-seed.ts";
import {
  createGolfClubBook,
  golfClubDay,
  golfClubToday,
  golfTeeParty,
  readGolfClubMembers,
  type GolfClubChange,
  type GolfClubMember,
} from "./golf-robot-fleet-club-model.ts";

export const golfMemberships: {
  name: GolfClubMember["tier"];
  places: number;
  duesCents: number;
}[] = [
  { name: "Full", places: 16, duesCents: 1280000 },
  { name: "Weekday", places: 14, duesCents: 760000 },
  { name: "Senior", places: 14, duesCents: 820000 },
  { name: "Junior", places: 14, duesCents: 290000 },
  { name: "Corporate", places: 14, duesCents: 1980000 },
];
export type GolfMemberDraft = Pick<
  GolfClubMember,
  "name" | "email" | "phone" | "tier" | "handicap" | "locker"
>;

export function golfMoney(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
    minimumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
}

export function parseGolfPayment(value: string) {
  const trimmed = value.trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed))
    throw new Error("Enter an amount in dollars and cents.");
  const cents = Math.round(Number(trimmed) * 100);
  if (!Number.isSafeInteger(cents) || cents <= 0)
    throw new Error("Enter a payment greater than zero.");
  return cents;
}

function validateDraft(book: GolfBook, draft: GolfMemberDraft, exceptId?: string): GolfMemberDraft {
  const next = {
    ...draft,
    name: draft.name.trim(),
    email: draft.email.trim(),
    phone: draft.phone.trim(),
    locker: draft.locker.trim().toUpperCase(),
  };
  if (!next.name || next.name.length > 100) throw new Error("Enter the member's full name.");
  if (next.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.email))
    throw new Error("Enter a valid email address.");
  if (
    next.email &&
    readGolfClubMembers(book).some(
      (member) => member.id !== exceptId && member.email.toLowerCase() === next.email.toLowerCase(),
    )
  )
    throw new Error("A member already uses this email address.");
  if (!golfMemberships.some((tier) => tier.name === next.tier))
    throw new Error("Choose a membership.");
  if (
    next.handicap !== null &&
    (!Number.isFinite(next.handicap) || next.handicap < -10 || next.handicap > 54)
  )
    throw new Error("Enter an index between -10 and 54, or leave it blank.");
  if (
    next.handicap !== null &&
    Math.abs(next.handicap * 10 - Math.round(next.handicap * 10)) > 1e-8
  )
    throw new Error("Enter a handicap index to one decimal place, or leave it blank.");
  if (next.phone.length > 40 || next.locker.length > 16)
    throw new Error("Check the phone number and locker number.");
  return next;
}

function withMembers(book: GolfBook, members: GolfClubMember[]): GolfBook {
  return { ...book, club: { ...createGolfClubBook(), ...book.club, members } };
}

export function addGolfClubMember(
  book: GolfBook,
  draft: GolfMemberDraft,
  id: string,
): GolfClubChange {
  const members = readGolfClubMembers(book);
  if (!id || members.some((member) => member.id === id))
    throw new Error("This member reference already exists.");
  const next = validateDraft(book, draft);
  const number = Math.max(1400, ...members.map((member) => Number(member.number) || 0)) + 7;
  const member: GolfClubMember = {
    ...next,
    id,
    number: String(number),
    status: "Active",
    rounds: 0,
    balanceCents: 0,
    joined: golfClubToday,
  };
  return {
    book: withMembers(book, [...members, member]),
    notice: `${member.name} added to the club with a $0 house account.`,
  };
}

export function updateGolfClubMember(
  book: GolfBook,
  id: string,
  draft: GolfMemberDraft,
): GolfClubChange {
  const members = readGolfClubMembers(book);
  const member = members.find((row) => row.id === id);
  if (!member) throw new Error("This member is no longer in the roster.");
  const next = validateDraft(book, draft, id);
  let updated = withMembers(
    book,
    members.map((row) => (row.id === id ? { ...row, ...next } : row)),
  );
  if (member.name !== next.name) {
    updated = {
      ...updated,
      teeTimes: book.teeTimes.map((time) =>
        time.member === member.name ? { ...time, member: next.name } : time,
      ),
      requests: book.requests.map((request) =>
        request.member === member.name ? { ...request, member: next.name } : request,
      ),
      shopSales: book.shopSales.map((sale) =>
        sale.member === member.name ? { ...sale, member: next.name } : sale,
      ),
      robots: book.robots.map((robot) =>
        robot.task === `Following ${member.name}`
          ? { ...robot, task: `Following ${next.name}` }
          : robot,
      ),
      club: {
        ...updated.club!,
        teeParties: Object.fromEntries(
          Object.entries(updated.club!.teeParties).map(([key, party]) => [
            key,
            party.map((player) =>
              player.memberId === id
                ? { ...player, name: next.name, handicap: next.handicap }
                : player,
            ),
          ]),
        ),
        futureTeeTimes: Object.fromEntries(
          Object.entries(updated.club!.futureTeeTimes).map(([date, times]) => [
            date,
            times.map((time) =>
              time.member === member.name ? { ...time, member: next.name } : time,
            ),
          ]),
        ),
      },
    };
  }
  return { book: updated, notice: `${next.name}'s details saved.` };
}

export function setGolfClubMemberStatus(
  book: GolfBook,
  id: string,
  status: GolfClubMember["status"],
): GolfClubChange {
  if (!["Active", "On hold", "Lapsed"].includes(status))
    throw new Error("Choose a valid membership status.");
  const members = readGolfClubMembers(book);
  const member = members.find((row) => row.id === id);
  if (!member) throw new Error("This member is no longer in the roster.");
  return {
    book: withMembers(
      book,
      members.map((row) => (row.id === id ? { ...row, status } : row)),
    ),
    notice: `${member.name} is now ${status.toLowerCase()}.`,
  };
}

export function removeGolfClubMember(book: GolfBook, id: string): GolfClubChange {
  const members = readGolfClubMembers(book);
  const member = members.find((row) => row.id === id);
  if (!member) throw new Error("This member is no longer in the roster.");
  if (member.balanceCents) throw new Error("Settle the house account before removing this member.");
  const linked =
    book.teeTimes.some((time) =>
      golfTeeParty(book, time).some((player) => player.memberId === id),
    ) ||
    book.requests.some((request) => request.member === member.name) ||
    book.shopSales.some((sale) => sale.member === member.name) ||
    Object.values(book.club?.teeParties ?? {}).some((party) =>
      party.some((player) => player.memberId === id),
    ) ||
    Object.values(book.club?.futureTeeTimes ?? {}).some((times) =>
      times.some((time) => time.member === member.name),
    ) ||
    book.club?.accountEntries?.some((entry) => entry.memberId === id) ||
    book.club?.shop?.sales.some((sale) => sale.memberId === id) ||
    book.club?.shop?.rentals.some((rental) => rental.memberId === id) ||
    book.club?.shop?.lessons.some((lesson) => lesson.memberId === id) ||
    book.admin?.events.some((event) => event.entries.some((entry) => entry.memberId === id));
  if (linked)
    throw new Error(
      "This member has club activity. Put them on hold to keep those records together.",
    );
  return {
    book: withMembers(
      book,
      members.filter((row) => row.id !== id),
    ),
    notice: `${member.name} removed from the roster.`,
  };
}

export function golfMemberStatement(book: GolfBook, member: GolfClubMember) {
  const entries = (book.club?.accountEntries ?? []).filter((entry) => entry.memberId === member.id);
  const delta = entries.reduce(
    (sum, entry) => sum + (entry.kind === "Charge" ? entry.amountCents : -entry.amountCents),
    0,
  );
  let balanceCents = member.balanceCents - delta;
  const rows = [
    {
      id: `opening-${member.id}`,
      date: member.joined > "2026-11-01" ? member.joined : "2026-11-01",
      description:
        member.joined === golfClubToday ? "House account opened" : "Opening house balance",
      kind: "Opening",
      chargeCents: 0,
      paymentCents: 0,
      balanceCents,
    },
  ];
  for (const entry of entries) {
    balanceCents += entry.kind === "Charge" ? entry.amountCents : -entry.amountCents;
    rows.push({
      id: entry.id,
      date: entry.date,
      description: entry.description,
      kind: entry.kind,
      chargeCents: entry.kind === "Charge" ? entry.amountCents : 0,
      paymentCents: entry.kind === "Payment" ? entry.amountCents : 0,
      balanceCents,
    });
  }
  return rows.reverse();
}

export function golfMemberRounds(member: GolfClubMember) {
  return Array.from({ length: Math.min(10, member.rounds) }, (_, index) => {
    const holes = index % 4 === 3 ? 9 : 18;
    const par = holes === 9 ? 36 : 72;
    const score =
      par + Math.round((member.handicap ?? 18) * (holes / 18) * 0.8) + ((index * 3) % 7) - 2;
    return {
      id: `${member.id}-round-${index}`,
      date: golfClubDay(-2 - index * 9),
      minute: 7 * 60 + ((index * 53) % (9 * 60)),
      holes,
      par,
      score,
      points: Math.max(
        0,
        36 * (holes / 18) - (score - par - Math.round((member.handicap ?? 18) * (holes / 18))),
      ),
    };
  });
}

export function golfMembersToday(book: GolfBook) {
  return new Set(
    book.teeTimes
      .filter((time) => time.players > 0 && time.minute <= golfNowMinute)
      .flatMap((time) =>
        golfTeeParty(book, time)
          .map((player) => player.memberId)
          .filter((id): id is string => Boolean(id)),
      ),
  );
}

export function golfMemberCsv(rows: (string | number)[][]) {
  return rows
    .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
    .join("\r\n");
}
