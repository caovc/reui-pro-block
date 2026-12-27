export const directory = [
  "ira@bricklane.example",
  "nia@bricklane.example",
  "sam@bricklane.example",
  "nico@bricklane.example",
  "maya@bricklane.example",
];

export const workspaces = ["Global Operations", "Platform Control", "Finance Ledger"] as const;
export const expiries = ["7 days", "14 days", "30 days"] as const;
export const members = [
  ["Employee", "SSO managed."],
  ["Contractor", "Time-bound access."],
  ["Service account", "Automation owner."],
] as const;

export interface Role {
  name: string;
  hint?: "Privileged" | "MFA" | "Export" | "Read only";
}

export interface RoleGroup {
  name: string;
  roles: Role[];
}

const roleGroups: RoleGroup[] = [
  {
    name: "Admin roles",
    roles: [{ name: "Organization owner", hint: "Privileged" }, { name: "Workspace admin" }],
  },
  {
    name: "Developer roles",
    roles: [
      { name: "Developer" },
      { name: "Secret manager", hint: "MFA" },
      { name: "Release engineer" },
    ],
  },
  {
    name: "Finance roles",
    roles: [
      { name: "Finance analyst", hint: "Export" },
      { name: "Refund analyst" },
      { name: "Dispute analyst" },
    ],
  },
  { name: "Support roles", roles: [{ name: "Support agent" }, { name: "Support lead" }] },
  {
    name: "View only roles",
    roles: [{ name: "Workspace viewer", hint: "Read only" }, { name: "Audit viewer" }],
  },
  {
    name: "Identity roles",
    roles: [{ name: "Identity admin", hint: "MFA" }, { name: "Access reviewer" }],
  },
  {
    name: "Sandbox roles",
    roles: [{ name: "Sandbox admin" }, { name: "Sandbox viewer", hint: "Read only" }],
  },
];

export function findRoles(text: string) {
  const term = text.trim().toLowerCase();
  if (!term) return roleGroups;
  return roleGroups.flatMap(({ name, roles }) => {
    const matching = roles.filter((role) =>
      [name, role.name, role.hint].some((value) => value?.toLowerCase().includes(term)),
    );
    return matching.length ? [{ name, roles: matching }] : [];
  });
}

export interface Invitation {
  recipients: string[];
  workspace: (typeof workspaces)[number];
  expiry: (typeof expiries)[number];
  member: (typeof members)[number][0];
  sso: boolean;
  notify: boolean;
  roles: string[];
  note: string;
}

export const initialInvite: Invitation = {
  recipients: [directory[0]],
  workspace: workspaces[0],
  expiry: expiries[1],
  member: "Employee",
  sso: true,
  notify: false,
  roles: ["Developer", "Finance analyst", "Workspace viewer"],
  note: "Q2 onboarding batch. Confirm privileged role requests after SSO enrollment.",
};

export function toggleRole(roles: string[], role: string) {
  return roles.includes(role) ? roles.filter((name) => name !== role) : [...roles, role];
}

export function invitationErrors(draft: Invitation) {
  const errors: { recipients?: string; roles?: string } = {};
  if (!draft.recipients.length || !draft.recipients.every((address) => directory.includes(address)))
    errors.recipients = "Choose at least one directory address.";
  if (
    !draft.roles.length ||
    !draft.roles.every((name) =>
      roleGroups.some((group) => group.roles.some((role) => role.name === name)),
    )
  )
    errors.roles = "Select at least one available role.";
  return errors;
}
