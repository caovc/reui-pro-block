export const inviteRoles = [
  { name: "Viewer", summary: "Read only", badge: "outline" },
  { name: "Editor", summary: "Default", badge: "primary-light" },
  { name: "Admin", summary: "Privileged", badge: "warning-light" },
] as const;

export const expirations = ["7 days", "14 days", "30 days"];

export type Invitee = { id: number; email: string; role: string };

export function newBatch() {
  return {
    members: [
      { id: 1, email: "rea@bricklane.example", role: "Editor" },
      { id: 2, email: "nico@bricklane.example", role: "Viewer" },
      { id: 3, email: "kami@bricklane.example", role: "Viewer" },
    ],
    sender: "Workspace Admin",
    expires: "14 days",
    note: "",
  };
}

export type Invitation = ReturnType<typeof newBatch>;

const names = new Map([
  ["rea@bricklane.example", "Rea Bryant"],
  ["nico@bricklane.example", "Nico Stone"],
  ["kami@bricklane.example", "Kami Deen"],
]);

function memberName(email: string) {
  const words = email
    .split(/[+@]/)[0]
    .split(/[._-]+/)
    .filter(Boolean);
  return (
    names.get(email) ??
    (words.map((word) => word[0].toUpperCase() + word.slice(1)).join(" ") || "New member")
  );
}

function validEmail(address: string) {
  const [local, domain, extra] = address.split("@");
  return (
    extra === undefined &&
    !!local &&
    local.length <= 64 &&
    !local.startsWith(".") &&
    !local.endsWith(".") &&
    !local.includes("..") &&
    !/[\s,;<>]/.test(local) &&
    !!domain &&
    domain.includes(".") &&
    domain.split(".").every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
  );
}

// Adapt the workspace invitation dialogs' normalized email rule to a list
// with editable rows. A duplicate is visible on both rows until corrected.
export function reviewBatch(draft: Invitation) {
  const emails = draft.members.map(({ email }) => email.trim().toLowerCase());
  const frequency = new Map<string, number>();
  for (const email of emails) frequency.set(email, (frequency.get(email) ?? 0) + 1);

  const members = draft.members.map((member, index) => {
    const email = emails[index];
    const role = inviteRoles.find((role) => role.name === member.role);
    const name = memberName(email);
    const initials = name
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase();
    const emailIssue = !validEmail(email)
      ? "Invalid email"
      : frequency.get(email)! > 1
        ? "Duplicate email"
        : null;
    const status = emailIssue ?? (!role ? "Needs role" : "Ready");
    return { id: member.id, email, name, initials, role, emailIssue, status };
  });
  const mix = inviteRoles.map((role) => ({
    ...role,
    count: members.filter((member) => member.role === role).length,
  }));
  const ready = members.filter(({ status }) => status === "Ready").length;
  const validAddresses = members.length > 0 && members.every(({ emailIssue }) => !emailIssue);
  const assigned = members.length > 0 && members.every(({ role }) => role);
  const delivery = Boolean(draft.sender.trim()) && expirations.includes(draft.expires);
  return {
    members,
    mix,
    ready,
    validAddresses,
    assigned,
    delivery,
    canQueue: validAddresses && assigned && delivery,
  };
}

export type BatchReview = ReturnType<typeof reviewBatch>;

export function invitationIssue(draft: Invitation, through: number) {
  if (!draft.members.length) {
    return { step: 1, field: "add", message: "Add at least one member to this batch." };
  }
  const invalid = reviewBatch(draft).members.find(({ status }) => status !== "Ready");
  if (invalid) {
    return {
      step: 1,
      field: (invalid.status === "Needs role" ? "role-" : "email-") + invalid.id,
      message:
        invalid.status === "Needs role"
          ? "Choose a role for every member."
          : invalid.status === "Duplicate email"
            ? "Use a different email for each member."
            : "Enter a valid work email for each member.",
    };
  }
  if (through < 2) return null;
  if (!draft.sender.trim()) {
    return { step: 2, field: "sender", message: "Enter a sender name." };
  }
  if (!expirations.includes(draft.expires)) {
    return { step: 2, field: "expires", message: "Choose an expiration window." };
  }
  return null;
}
