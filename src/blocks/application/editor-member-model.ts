import { newBatch, reviewBatch } from "./wizard-invites-model.ts";

export const memberId = "usr_8R4mvM1p3DQKX92";
export const memberSections = ["Profile", "Organizations", "Security"] as const;
export const activityYears = ["2026", "2025", "2024"];
export const memberOptions = {
  role: ["Product operations lead", "Product manager", "Design lead", "Support specialist"],
  country: [
    "Australia",
    "Canada",
    "France",
    "Germany",
    "India",
    "Japan",
    "Singapore",
    "United Kingdom",
    "United States",
  ],
  locale: [
    "English (Canada)",
    "English (US)",
    "English (UK)",
    "French (Canada)",
    "French (France)",
    "German (Germany)",
  ],
  zone: [
    "Eastern Time (UTC-5)",
    "Pacific Time (UTC-8)",
    "Central Time (UTC-6)",
    "UTC",
    "Central Europe (UTC+1)",
    "Singapore (UTC+8)",
  ],
  visibility: ["Visible to workspace", "Visible to team", "Admins only"],
  membership: ["Workspace owner", "Workspace admin", "Workspace member", "Workspace guest"],
  mfa: ["Passkey and authenticator", "Passkey only", "Authenticator only"],
  duration: ["30 days", "14 days", "7 days", "24 hours", "8 hours"],
};
export function initialMember() {
  return {
    first: "Iris",
    last: "Kwon",
    handle: "iris-kwon",
    role: memberOptions.role[0],
    country: memberOptions.country[1],
    locale: memberOptions.locale[0],
    zone: memberOptions.zone[0],
    bio: "Coordinates launch approvals, customer handoffs, and product readiness across the Bricklane workspace.",
    visibility: memberOptions.visibility[0],
    emails: ["iris.kwon@bricklane.example", "launches@bricklane.example"],
    sso: true,
    portal: true,
    organization: "Bricklane",
    membership: memberOptions.membership[0],
    council: true,
    recovery: "recovery.iris@bricklane.example",
    mfa: memberOptions.mfa[0],
    duration: memberOptions.duration[0],
    passkey: true,
    notify: true,
    privateEmail: false,
  };
}

export type Member = ReturnType<typeof initialMember>;
export type MemberSection = (typeof memberSections)[number];

export function reviewAddress(value: string, existing: string[] = []) {
  const entries = reviewBatch({
    ...newBatch(),
    members: [...existing, value].map((email, id) => ({ id, email, role: "Viewer" })),
  }).members;
  const { email, emailIssue } = entries[existing.length];
  return {
    email,
    error:
      emailIssue === "Duplicate email"
        ? "This email is already linked."
        : emailIssue
          ? "Enter a valid email address."
          : undefined,
  };
}

export type MemberIssues = Partial<
  Record<"first" | "last" | "handle" | "organization" | "recovery", string>
>;

export function memberIssues(member: Member) {
  const errors: MemberIssues = {};
  if (!member.first.trim()) errors.first = "Enter a first name.";
  if (!member.last.trim()) errors.last = "Enter a last name.";
  if (!/^[a-z0-9](?:[a-z0-9_-]{0,38}[a-z0-9])?$/i.test(member.handle.trim()))
    errors.handle =
      "Use up to 40 letters, numbers, hyphens or underscores. Start and end with a letter or number.";
  if (!member.organization.trim()) errors.organization = "Enter a default organization.";
  const recovery = reviewAddress(member.recovery);
  if (recovery.error) errors.recovery = recovery.error;
  return errors;
}

export function normalizeMember(values: Member): Member {
  return {
    ...values,
    first: values.first.trim(),
    last: values.last.trim(),
    handle: values.handle.trim().toLowerCase(),
    bio: values.bio.trim(),
    organization: values.organization.trim(),
    recovery: values.recovery.trim().toLowerCase(),
  };
}

export function memberProgress(member: Member, hasPhoto: boolean, synced: boolean) {
  const errors = memberIssues(member);
  const checks = [
    !errors.first,
    !errors.last,
    !errors.handle,
    hasPhoto,
    member.bio.trim(),
    member.role,
    member.country,
    member.locale,
    member.zone,
    !errors.organization,
    !errors.recovery,
    member.emails.length,
    synced,
  ];
  return Math.round((100 * checks.filter(Boolean).length) / checks.length);
}

// A reproducible local activity sample. Keep whole Sunday–Saturday columns and
// count only the target year's days within the 52 week window.
export function memberActivity(year: number) {
  const cells = Array.from({ length: 52 * 7 }, (_, index) => ({
    date: new Date(year, 0, 1 - new Date(year, 0, 1).getDay() + index),
    count: 0,
  }));
  const highlight = cells.find(({ date }) => date.getMonth() === 3 && date.getDate() === 22)!;
  highlight.count = 14;
  const pool = cells.filter((cell) => cell !== highlight && cell.date.getFullYear() === year);
  let seed = year;
  const active = year === 2026 ? 41 : year === 2025 ? 57 : 32;
  for (let index = 1; index < active; index++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const [cell] = pool.splice(seed % pool.length, 1);
    cell.count = [3, 3, 7, 8, 14][(seed >>> 12) % 5];
  }
  return cells;
}
