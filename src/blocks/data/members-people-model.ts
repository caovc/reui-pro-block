import { newBatch, reviewBatch } from "../application/wizard-invites-model.ts";
import { matchesPlanningFilter, type PlanningFilterNode } from "./grid-advanced-planning-common.ts";

export type Person = { id: string; name: string; email: string };
export type DirectoryEntry = Record<string, string | number | null | string[]>;

export function checkAddresses(text: string, existing: string[] = []) {
  const emails = text
    .split(/[,;\n]+/)
    .map((email) => email.trim())
    .filter(Boolean);
  if (!emails.length) return { error: "Enter an email address.", people: [] };
  const { members } = reviewBatch({
    ...newBatch(),
    members: [...existing, ...emails].map((email, id) => ({ id, email, role: "Viewer" })),
  });
  const people = members.slice(existing.length);
  const problem = people.find((person) => person.emailIssue || person.email.length > 254);
  return {
    people,
    error: problem
      ? problem.emailIssue === "Duplicate email"
        ? "This email is already in the list."
        : "Enter a valid email address."
      : "",
  };
}

// ReUI query nodes use set operators for teams and contact lists. Resolve those
// against exact labels before delegating boolean groups and scalar comparisons
// to the shared planning predicate. Unfinished chips do not affect OR groups.
export function matchesDirectory(entry: DirectoryEntry, query: PlanningFilterNode) {
  const fields: Record<string, string | number | null> = {};
  for (const [key, value] of Object.entries(entry)) if (!Array.isArray(value)) fields[key] = value;
  function adapt(node: PlanningFilterNode): PlanningFilterNode {
    if (node.type === "group") return { ...node, rules: node.rules?.map(adapt) };
    const key = node.path?.[0];
    const values = key ? entry[key] : null;
    if (!Array.isArray(values)) return node;
    let hit: boolean;
    if (node.operator === "empty" || node.operator === "not_empty")
      hit = (node.operator === "empty") === (values.length === 0);
    else {
      const wanted = node.value;
      if (!Array.isArray(wanted) || !wanted.length) return node;
      const has = (option: unknown) => values.includes(String(option));
      if (node.operator === "has_all_of") hit = wanted.every(has);
      else if (node.operator === "has_any_of") hit = wanted.some(has);
      else if (node.operator === "has_none_of") hit = !wanted.some(has);
      else return node;
    }
    fields.__match = 1;
    return { ...node, path: ["__match"], operator: "eq", value: hit ? 1 : 0 };
  }
  return matchesPlanningFilter(fields, adapt(query));
}

export function matchPeople<T extends Person>(rows: T[], selected: string[]) {
  const ids = new Set(selected);
  return rows.filter((row) => ids.has(row.id));
}

export function labelOptions(options: readonly string[]) {
  return options.map((value) => ({ label: value, value }));
}
