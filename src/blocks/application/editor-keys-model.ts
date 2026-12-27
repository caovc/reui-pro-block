// All displayed values are deliberately nonfunctional demo labels. No external
// service, saved token, browser storage or credential input participates here.
export const stacks = ["Next.js", "React SPA", "Node API", "Python", "Go", "Webhooks"] as const;
export type Stack = (typeof stacks)[number];
export const permissions = [
  "Read users",
  "Write users",
  "Read billing",
  "Write billing",
  "Send events",
  "Verify webhooks",
];
export const owners = ["Noor Bennett", "Luca Price", "Fern Diaz", "Tom Rivera"];
export type KeyForm = {
  name: string;
  stack: Stack;
  environment: string;
  expiration: string;
  owners: string[];
  scopes: string[];
};
export type ExampleKey = KeyForm & {
  id: number;
  revision: number;
  status: "Active" | "Restricted" | "Rotating";
  lastUsed: string;
  kind: "publishable" | "server" | "webhook";
};

export function emptyKey(): KeyForm {
  return {
    name: "",
    stack: "Next.js",
    environment: "Production",
    expiration: "90 days",
    owners: owners.slice(0, 2),
    scopes: [permissions[0], permissions[4]],
  };
}
export const defaultKeys: ExampleKey[] = [
  {
    ...emptyKey(),
    id: 1,
    name: "Browser publishable key",
    owners: ["Frontend Platform"],
    kind: "publishable",
    revision: 1,
    status: "Active",
    lastUsed: "4m ago",
    scopes: ["Read users"],
  },
  {
    ...emptyKey(),
    id: 2,
    name: "Server default",
    owners: ["Core API"],
    kind: "server",
    revision: 1,
    status: "Active",
    lastUsed: "11m ago",
    stack: "Node API",
  },
  {
    ...emptyKey(),
    id: 3,
    name: "Usage sync worker",
    owners: ["Data Jobs"],
    kind: "server",
    revision: 1,
    status: "Rotating",
    lastUsed: "22m ago",
    stack: "Python",
  },
  {
    ...emptyKey(),
    id: 4,
    name: "Webhook verifier",
    owners: ["Integrations"],
    kind: "webhook",
    revision: 1,
    status: "Restricted",
    lastUsed: "2h ago",
    stack: "Webhooks",
    scopes: ["Verify webhooks"],
  },
];
export function keyValue(row: ExampleKey) {
  return [
    "demo",
    row.kind,
    row.environment.toLowerCase(),
    String(row.id).padStart(3, "0"),
    "v" + row.revision,
  ].join("_");
}

export function keyPreview(row: ExampleKey) {
  return row.kind === "publishable" ? keyValue(row) : "demo_" + row.kind + "_" + "•".repeat(16);
}
export function keyValidation(form: KeyForm, rows: ExampleKey[]) {
  const name = form.name.trim().toLowerCase();
  if (!name) return "Enter a name for the key.";
  if (name.length > 48) return "Use at most 48 characters.";
  if (rows.some((item) => item.name.toLowerCase() === name)) return "Choose a unique key name.";
  if (!form.owners.length) return "Assign at least one access owner.";
  if (!form.scopes.length) return "Choose at least one scope.";
  return "";
}
export function addedKey(form: KeyForm, id: number): ExampleKey {
  return {
    ...form,
    name: form.name.trim(),
    id,
    revision: 1,
    status: "Active",
    lastUsed: "Never",
    kind: form.stack === "Webhooks" ? "webhook" : "server",
  };
}
export function applyKeyChange(rows: ExampleKey[], id: number, action: "rotate" | "revoke") {
  return rows.flatMap((row): ExampleKey[] => {
    if (row.id !== id || row.kind === "publishable") return [row];
    if (action === "revoke") return [];
    return [
      {
        ...row,
        revision: row.revision + 1,
        lastUsed: "Never",
        status: row.status === "Restricted" ? "Restricted" : "Active",
      },
    ];
  });
}

export function environmentText(stack: Stack, rows: ExampleKey[]) {
  // Only public examples are available to browser stacks. Server variables
  // use placeholders, including when a row's example has been revealed.
  const publicExample = rows.find((row) => row.kind === "publishable");
  const pub = publicExample ? keyValue(publicExample) : "";
  const server =
    rows.find(
      (row) => row.kind === "server" && row.environment === "Production" && row.stack === stack,
    ) ?? rows.find((row) => row.kind === "server" && row.environment === "Production");
  const webhook = rows.find((row) => row.kind === "webhook" && row.environment === "Production");
  const endpoint = "https://api.bricklane.example/v1";
  const secret = server ? "BRICKLANE_SECRET_KEY=" + keyPreview(server) : "";
  const url = "BRICKLANE_API_URL=" + endpoint;
  const visible = "BRICKLANE_PUBLISHABLE_KEY=" + pub;
  const lines = {
    "Next.js": ["NEXT_PUBLIC_" + visible, secret, url],
    "React SPA": ["VITE_" + visible, "VITE_" + url],
    "Node API": [secret, url, "BRICKLANE_RUNTIME=node"],
    Python: [secret, url, "BRICKLANE_RUNTIME=python"],
    Go: [secret, url, "BRICKLANE_RUNTIME=go"],
    Webhooks: [
      webhook ? "BRICKLANE_WEBHOOK_KEY=" + keyPreview(webhook) : "",
      url,
      "BRICKLANE_EVENTS=enabled",
    ],
  };
  return lines[stack].filter(Boolean).join("\n");
}
