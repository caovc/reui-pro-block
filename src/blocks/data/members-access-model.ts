import { merchCsv } from "./grid-advanced-merch-review-model.ts";
import { checkAddresses, type Person } from "./members-people-model.ts";

export const accountLimit = 15;
export const userRoles = ["Admin", "Member", "Billing"] as const;
export const guestRoles = ["Viewer", "Editor"] as const;
export type SeatRole = (typeof userRoles)[number];
export type GuestRole = (typeof guestRoles)[number];
export type AccessMember = Person & {
  role: SeatRole | "Owner";
  auth: "Okta SSO" | "Password and 2FA" | "No 2FA";
  activity: string;
};
export type Guest = Person & { company: string; ends: number; role: GuestRole };
export type InviteRole = SeatRole | `Guest ${GuestRole}`;
export type AccessInvite = {
  id: string;
  email: string;
  role: InviteRole;
  sender: string;
  sent: number;
  resends: number;
};
export type AccessList = { members: AccessMember[]; guests: Guest[]; invites: AccessInvite[] };

function staff(
  name: string,
  role: AccessMember["role"],
  activity: string,
  auth: AccessMember["auth"] = "Okta SSO",
): AccessMember {
  const id = name.split(" ")[1].toLowerCase();
  return { id, name, email: id + "@birch.example", role, activity, auth };
}

function guest(name: string, email: string, company: string, ends: number, role: GuestRole): Guest {
  return { id: email, name, email, company, ends, role };
}

function invite(email: string, role: InviteRole, sender: string, sent: number): AccessInvite {
  return { id: email, email, role, sender, sent, resends: 0 };
}

export const accessTeam: AccessList = {
  members: [
    staff("Sara Choi", "Owner", "28m"),
    staff("Milo Rivera", "Admin", "3h"),
    staff("Leo Garner", "Admin", "20h"),
    staff("Priya Park", "Billing", "3d", "Password and 2FA"),
    staff("Eliza Walton", "Member", "18m"),
    staff("Kei Tanaka", "Member", "6h"),
    staff("Omar Hayes", "Member", "19d", "No 2FA"),
    staff("Mira Soto", "Member", "2d"),
    staff("Noah Vale", "Member", "5d"),
  ],
  guests: [
    guest("Hana Larson", "hana@linden.example", "Linden Audit", 4, "Viewer"),
    guest("Marco Bruni", "marco@pine.example", "Pine Studio", 63, "Editor"),
    guest("Tori Reed", "tori@fieldwork.example", "Fieldwork Data", 21, "Editor"),
    guest("Grace Owusu", "grace@harbor.example", "Harbor Legal", -8, "Viewer"),
  ],
  invites: [
    invite("finance-ops@birch.example", "Billing", "Priya Park", -1),
    invite("jordan.byrd@birch.example", "Member", "Sara Choi", -2),
    invite("alex.miller@birch.example", "Admin", "Milo Rivera", -6),
    invite("r.ito@linden.example", "Guest Viewer", "Leo Garner", -11),
  ],
};

// Store signed whole-day offsets from Oct 17. A one-day window must show
// the same date and seat usage regardless of local daylight saving rules.
export function accessDate(offset: number) {
  return new Date(Date.UTC(2026, 9, 17 + offset)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
export const daysLeft = (row: AccessInvite) => row.sent + 7;
export const requiresSeat = (row: AccessInvite) => !row.role.startsWith("Guest ");
export function usage(list: AccessList) {
  const reserved = list.invites.filter((row) => requiresSeat(row) && daysLeft(row) > 0).length;
  const used = reserved + list.members.length;
  return {
    reserved,
    used,
    remaining: accountLimit - used,
    total: list.members.length + list.guests.length + list.invites.length,
  };
}
export function filterAccess(list: AccessList, query: string) {
  const text = query.trim().toLowerCase();
  const person = (row: Person) =>
    [row.name, row.email].some((field) => field.toLowerCase().includes(text));
  return {
    members: list.members.filter(person),
    guests: list.guests.filter((row) => person(row) || row.company.toLowerCase().includes(text)),
    invites: list.invites.filter((row) => row.email.toLowerCase().includes(text)),
  };
}

export type AccessChange =
  | { kind: "invite"; emails: string; role: InviteRole }
  | { kind: "resend"; ids: string[] }
  | { kind: "member"; id: string; role: SeatRole }
  | { kind: "guest"; id: string; role: GuestRole }
  | { kind: "extend"; id: string; days: 90 }
  | { kind: "remove"; id: string; section: keyof AccessList };
type AccessResult = { ok: false; error: string } | { ok: true; list: AccessList; count: number };

export function changeAccess(previous: AccessList, change: AccessChange): AccessResult {
  const sender = previous.members.find((row) => row.role === "Owner")?.name ?? "Workspace owner";
  const list = { ...previous };
  let count = 0;
  const error = "This person is unavailable for this action.";
  switch (change.kind) {
    case "invite": {
      const existing = [...list.members, ...list.guests, ...list.invites].map((row) => row.email);
      const checked = checkAddresses(change.emails, existing);
      if (checked.error) return { ok: false, error: checked.error };
      const roles: string[] = [...userRoles, ...guestRoles.map((role) => "Guest " + role)];
      if (!roles.includes(change.role)) return { ok: false, error: "Choose a valid role." };
      const added = checked.people.map(({ email }) => invite(email, change.role, sender, 0));
      count = added.length;
      list.invites = [...added, ...list.invites];
      break;
    }
    case "resend": {
      const resend = new Set(change.ids);
      list.invites = list.invites.map((row) => {
        if (!resend.has(row.id)) return row;
        count++;
        return { ...row, sent: 0, sender, resends: row.resends + 1 };
      });
      break;
    }
    case "member": {
      if (!userRoles.includes(change.role))
        return { ok: false, error: "Choose a valid member role." };
      list.members = list.members.map((row) => {
        if (row.id !== change.id || row.role === "Owner") return row;
        count++;
        return { ...row, role: change.role };
      });
      break;
    }
    case "guest":
    case "extend": {
      if (change.kind === "guest" ? !guestRoles.includes(change.role) : change.days !== 90)
        return { ok: false, error: "Choose a valid guest option." };
      list.guests = list.guests.map((row) => {
        if (row.id !== change.id) return row;
        count++;
        return change.kind === "guest"
          ? { ...row, role: change.role }
          : { ...row, ends: Math.max(0, row.ends) + change.days };
      });
      break;
    }
    case "remove": {
      const { section, id } = change;
      if (section === "members")
        list.members = list.members.filter((row) => row.id !== id || row.role === "Owner");
      else if (section === "guests") list.guests = list.guests.filter((row) => row.id !== id);
      else list.invites = list.invites.filter((row) => row.id !== id);
      count = previous[section].length - list[section].length;
      break;
    }
  }
  if (!count) return { ok: false, error };
  if (usage(list).remaining < 0)
    return {
      ok: false,
      error: "Not enough seats. Remove a member or revoke a pending invitation first.",
    };
  return { ok: true, list, count };
}

export function accessCsv(list: AccessList, section: "members" | "guests") {
  return section === "members"
    ? merchCsv(
        ["Name", "Email", "Role", "Authentication", "Last active"],
        list.members.map((row) => [row.name, row.email, row.role, row.auth, row.activity + " ago"]),
      )
    : merchCsv(
        ["Name", "Email", "Company", "Role", "Access ends"],
        list.guests.map((row) => [
          row.name,
          row.email,
          row.company,
          row.role,
          accessDate(row.ends),
        ]),
      );
}
