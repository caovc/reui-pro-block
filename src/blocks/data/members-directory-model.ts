import { type Person, checkAddresses } from "./members-people-model.ts";

export const memberRoles = ["Admin", "Member", "Billing", "Guest"] as const;
export const allTeams = [
  "Design",
  "Engineering",
  "Finance",
  "IT/Security",
  "Marketing",
  "Product",
  "Sales",
] as const;
export const memberStates = ["Active", "Invited", "Suspended", "Deactivated"] as const;
export const identityProviders = [
  "Microsoft Entra ID",
  "Google Workspace",
  "Okta",
  "Password",
] as const;
export const secondFactors = ["Authenticator", "Passkey", "Security key", "SMS", "No 2FA"] as const;
export type MemberRole = (typeof memberRoles)[number];
export type TeamName = (typeof allTeams)[number];
export type Member = Person & {
  role: MemberRole | "Owner";
  teams: TeamName[];
  status: (typeof memberStates)[number];
  provider: (typeof identityProviders)[number];
  factor: (typeof secondFactors)[number];
  active: string;
  minutes: number | null;
  created: string;
  resends: number;
};
function seed(
  name: string,
  role: Member["role"],
  teams: TeamName[],
  status: Member["status"],
  provider: Member["provider"],
  factor: Member["factor"],
  active: string,
  minutes: number | null,
  created: string,
): Member {
  const id = name.toLowerCase().replaceAll(" ", ".");
  return {
    id,
    name,
    email: id + "@birch.example",
    role,
    teams,
    status,
    provider,
    factor,
    active,
    minutes,
    created,
    resends: 0,
  };
}
export const directory: Member[] = [
  seed(
    "Ada Jordan",
    "Member",
    ["Engineering"],
    "Deactivated",
    "Password",
    "No 2FA",
    "97 days ago",
    97 * 1440,
    "Feb 12, 2025",
  ),
  seed(
    "Devon Keir",
    "Member",
    ["Engineering", "IT/Security"],
    "Active",
    "Microsoft Entra ID",
    "Security key",
    "Yesterday",
    1440,
    "May 7, 2025",
  ),
  seed(
    "Eliza Walton",
    "Member",
    ["Marketing"],
    "Invited",
    "Password",
    "No 2FA",
    "Invite sent",
    null,
    "Oct 16, 2026",
  ),
  seed(
    "Kei Tanaka",
    "Guest",
    ["Design"],
    "Suspended",
    "Google Workspace",
    "SMS",
    "14 days ago",
    14 * 1440,
    "Aug 19, 2026",
  ),
  seed(
    "Leo Garner",
    "Admin",
    ["Engineering", "IT/Security"],
    "Active",
    "Microsoft Entra ID",
    "Authenticator",
    "18 min ago",
    18,
    "Apr 4, 2025",
  ),
  seed(
    "Milo Rivera",
    "Member",
    ["Sales"],
    "Active",
    "Password",
    "SMS",
    "Yesterday",
    1570,
    "Jan 17, 2026",
  ),
  seed(
    "Mira Soto",
    "Owner",
    ["Product", "IT/Security"],
    "Active",
    "Okta",
    "Passkey",
    "2 min ago",
    2,
    "Jan 8, 2025",
  ),
  seed(
    "Noah Vale",
    "Member",
    ["Design", "Product"],
    "Active",
    "Google Workspace",
    "Authenticator",
    "3 hours ago",
    180,
    "Aug 18, 2025",
  ),
  seed(
    "Omar Hayes",
    "Member",
    ["Product"],
    "Invited",
    "Password",
    "No 2FA",
    "Expires in 3 days",
    null,
    "Oct 13, 2026",
  ),
  seed(
    "Priya Park",
    "Billing",
    ["Finance"],
    "Active",
    "Google Workspace",
    "Authenticator",
    "2 days ago",
    2880,
    "Jul 4, 2025",
  ),
  seed(
    "Sara Choi",
    "Admin",
    ["Product"],
    "Active",
    "Okta",
    "Passkey",
    "1 hour ago",
    60,
    "Jan 15, 2025",
  ),
  seed(
    "Zara Taylor",
    "Guest",
    ["Design"],
    "Active",
    "Password",
    "SMS",
    "5 days ago",
    7200,
    "Sep 2, 2026",
  ),
];

export const planSeats = 80;
// The console counts the entire demo tenant. The directory starts with a
// 12-person working set including two pending members and two guests.
const seats = (rows: Member[]) =>
  rows.filter((row) => row.role !== "Guest" && row.status !== "Deactivated").length;
const pending = (rows: Member[]) => rows.filter((row) => row.status === "Invited").length;
const otherSeats = 68 - seats(directory);
const otherInvites = 5 - pending(directory);
export function rosterSummary(rows: Member[]) {
  return { occupied: otherSeats + seats(rows), invitations: otherInvites + pending(rows) };
}

export type MemberOperation =
  | { kind: "invite"; emails: string; role: MemberRole; teams: TeamName[] }
  | { kind: "role"; ids: string[]; role: MemberRole }
  | { kind: "resend" | "suspend" | "restore" | "deactivate" | "remove"; ids: string[] };

type RosterChange = { ok: true; rows: Member[]; count: number } | { ok: false; error: string };
export function changeMembers(rows: Member[], op: MemberOperation): RosterChange {
  let changed: Member[];
  let count = 0;
  if (op.kind === "invite") {
    const { error, people } = checkAddresses(
      op.emails,
      rows.map((row) => row.email),
    );
    if (error) return { ok: false, error };
    if (!memberRoles.includes(op.role) || op.teams.some((team) => !allTeams.includes(team)))
      return { ok: false, error: "Choose a role and valid teams." };
    count = people.length;
    const invited = people.map(({ name, email }): Member => ({
      id: "new-" + email,
      email,
      name,
      teams: [...new Set(op.teams)],
      role: op.role,
      status: "Invited",
      provider: "Password",
      factor: "No 2FA",
      active: "Invite sent",
      minutes: null,
      created: "Oct 17, 2026",
      resends: 0,
    }));
    changed = [...invited, ...rows];
  } else {
    const selected = new Set(op.ids);
    if (op.kind === "role" && !memberRoles.includes(op.role))
      return { ok: false, error: "Choose a valid role." };
    // Do not partially commit a destructive action if the selection contains
    // the owner. Resending only operates on pending invitations.
    if (op.kind !== "resend" && rows.some((row) => selected.has(row.id) && row.role === "Owner"))
      return { ok: false, error: "Deselect the workspace owner to continue." };
    changed = rows.flatMap((row): Member[] => {
      if (!selected.has(row.id)) return [row];
      switch (op.kind) {
        case "remove":
          count++;
          return [];
        case "role":
          if (row.role === op.role) return [row];
          count++;
          return [{ ...row, role: op.role }];
        case "resend":
          if (row.status !== "Invited") return [row];
          count++;
          return [{ ...row, active: "Invite resent", resends: row.resends + 1 }];
        case "restore":
          if (row.status !== "Suspended" && row.status !== "Deactivated") return [row];
          count++;
          return [{ ...row, status: "Active" }];
        case "suspend":
          if (row.status !== "Active") return [row];
          count++;
          return [{ ...row, status: "Suspended" }];
        case "deactivate":
          if (row.status === "Deactivated") return [row];
          count++;
          return [{ ...row, status: "Deactivated" }];
      }
    });
  }
  if (!count)
    return {
      ok: false,
      error:
        op.kind === "resend"
          ? "Select a pending invitation."
          : "No eligible changes for this selection.",
    };
  if (rosterSummary(changed).occupied > planSeats)
    return { ok: false, error: "Not enough seats on the plan." };
  return { ok: true, rows: changed, count };
}

export function seatLabel(row: Member) {
  return row.status === "Deactivated"
    ? "Seat released"
    : row.role === "Guest"
      ? "No seat"
      : row.status === "Invited"
        ? "Seat reserved"
        : "Seat in use";
}
