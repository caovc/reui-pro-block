// Extend the existing demo-only key model. Rows retain their audit label after
// revocation, unlike the shorter editor flow that removes a revoked key.
import {
  addedKey,
  emptyKey,
  keyValidation,
  keyValue,
  owners,
  type ExampleKey,
} from "./editor-keys-model.ts";

export type DeveloperKey = ExampleKey & { created: string; domains: string[]; revoked?: string };
export type KeyAction = "Roll Key" | "Revoke Key" | "Delete Key";
export type KeyDraft = { name: string; type: "Secret" | "Publishable" };

export function newDeveloperKey(draft: KeyDraft, id: number): DeveloperKey {
  const publicKey = draft.type === "Publishable";
  const row = addedKey(
    {
      ...emptyKey(),
      name: draft.name,
      stack: publicKey ? "React SPA" : "Node API",
      owners: [owners[0]],
    },
    id,
  );
  return {
    ...row,
    kind: publicKey ? "publishable" : "server",
    created: "Today",
    lastUsed: "Never used",
    domains: publicKey ? ["app.birch.example"] : [],
  };
}

function seeded(
  id: number,
  name: string,
  domains: string,
  created: string,
  lastUsed: string,
  owner: number,
  test = false,
): DeveloperKey {
  return {
    ...newDeveloperKey({ name, type: domains ? "Publishable" : "Secret" }, id),
    domains: domains ? domains.split(", ") : [],
    owners: [owners[owner]],
    created,
    lastUsed,
    environment: test ? "Test" : "Production",
  };
}
export const originalKeys: DeveloperKey[] = [
  seeded(1, "Production Server", "", "Aug 12", "Used 2 min ago", 0),
  seeded(
    2,
    "Web Checkout",
    "app.birch.example, shop.birch.example",
    "Jul 30",
    "Used 14 min ago",
    1,
  ),
  seeded(3, "Staging Worker", "", "Jul 18", "Used 3 days ago", 2, true),
  seeded(4, "Preview Deploys", "*.preview.birch.example", "Jun 4", "Never used", 0, true),
  { ...seeded(5, "Legacy Mobile", "m.birch.example", "Mar 21", "Never used", 1), revoked: "Aug 2" },
];

export function developerKeyIssue(draft: KeyDraft, rows: DeveloperKey[]) {
  return keyValidation({ ...emptyKey(), name: draft.name }, rows);
}

export function previewKey(row: DeveloperKey) {
  const text = keyValue(row);
  return (
    (row.environment === "Test" ? "demo_test_" : "demo_live_") +
    (row.kind === "server" ? "sk_" : "pk_") +
    "…" +
    text.slice(-4)
  );
}

export function updateDeveloperKeys(rows: DeveloperKey[], id: number, action: KeyAction) {
  const current = rows.find((item) => item.id === id);
  if (!current) return rows;
  if (action === "Delete Key")
    return current.revoked ? rows.filter((item) => item.id !== id) : rows;
  if (current.revoked) return rows;
  return rows.map((item) =>
    item.id !== id
      ? item
      : action === "Revoke Key"
        ? { ...item, revoked: "today" }
        : { ...item, revision: item.revision + 1, lastUsed: "Never used" },
  );
}
