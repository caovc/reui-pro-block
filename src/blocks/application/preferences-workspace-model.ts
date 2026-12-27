// A workspace edit is a local publishing draft. Never resolve or provision a host.
export function validHostLabel(value: string) {
  return /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/.test(value);
}

export function publishingHost(input: string, kind: "domain" | "subdomain") {
  const value = input.trim().toLowerCase();
  if (kind === "subdomain") {
    return validHostLabel(value) ? value : null;
  }
  const labels = value.split(".");
  if (
    value.length > 253 ||
    labels.length < 2 ||
    !labels.every(validHostLabel) ||
    !/[a-z]/.test(labels[labels.length - 1])
  ) {
    return null;
  }
  return value;
}

export const workspaceOwner = "Alex Rivera";
export const collaborators = [
  "Nora Vale",
  "Leo Grant",
  "Mira Stone",
  "Liam Brooks",
  "Ira Avery",
  "Nia Chen",
  "Dana Cho",
  "Remy Wood",
  "Ada Quinn",
  "Theo Park",
  "Jules Price",
];
export const roles = ["Editor", "Viewer", "No access"];

export function workspaceAccess(): Record<string, string> {
  return Object.fromEntries(
    collaborators.map((name, index) => [name, index < 4 ? "Editor" : "Viewer"]),
  );
}

export function activeTeam(rolesByName: Record<string, string>) {
  return [
    workspaceOwner,
    ...collaborators.filter((name) => rolesByName[name] && rolesByName[name] !== "No access"),
  ];
}
