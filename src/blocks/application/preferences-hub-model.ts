import { validHostLabel } from "./preferences-workspace-model.ts";
import { reviewAddress } from "./editor-member-model.ts";
import { identityIssues, initialIdentity, validSite } from "./preferences-personal-model.ts";
import {
  hubSections,
  scopeChoices,
  type HubKey,
  type HubName,
  type HubSection,
  type HubValues,
} from "./preferences-hub-sections.ts";

export function changeHub(draft: HubValues, key: HubKey, value: string | boolean): HubValues {
  const next = { ...draft, [key]: value };
  if (key === "visibility") next.domainRequests = value !== "Invite Only";
  if (key === "domainRequests" && value && draft.visibility === "Invite Only")
    next.visibility = "Verified Domain";
  if (key === "domainRequests" && !value && draft.visibility === "Verified Domain")
    next.visibility = "Invite Only";
  return next;
}

// Authentication and Sessions intentionally edit the same session lifetime.
// Limit Cancel and Save to the active section while keeping every other draft.
export function mergeHubSection(name: HubName, target: HubValues, source: HubValues): HubValues {
  const section: HubSection = hubSections[name];
  const result = { ...target };
  for (const { fields } of section.cards) {
    for (const { id } of fields) {
      if (id === "read") {
        for (const [key] of scopeChoices) result[key] = source[key];
      } else {
        Object.assign(result, { [id]: source[id] });
      }
    }
  }
  return result;
}

export function reviewHub(name: HubName, draft: HubValues) {
  const value = { ...draft };
  const errors: Partial<Record<HubKey, string>> = {};
  if (name === "Profile Details") {
    value.name = value.name.trim();
    value.email = value.email.trim().toLowerCase();
    value.username = value.username.trim().toLowerCase();
    const issues = identityIssues("account", {
      ...initialIdentity("account"),
      name: value.name,
      email: value.email,
      username: value.username,
    });
    for (const id of ["name", "email", "username"] as const)
      if (issues[id]) errors[id] = issues[id];
  }
  if (name === "Organization") {
    value.slug = value.slug.trim().toLowerCase();
    value.company = value.company.trim();
    if (!value.company) errors.company = "Enter a company name.";
    if (!validHostLabel(value.slug))
      errors.slug = "Use a short name with letters, numbers or internal hyphens.";
  }
  if (name === "Billing") {
    value.billingEmail = value.billingEmail.trim().toLowerCase();
    value.taxId = value.taxId.trim();
    const issue = reviewAddress(value.billingEmail).error;
    if (issue) errors.billingEmail = issue;
  }
  if (name === "Branding") {
    value.support = value.support.trim().replace(/^https:\/\//i, "");
    if (!validSite(value.support))
      errors.support = "Enter a help address such as studio.example/help.";
  }
  if (name === "API Keys") {
    value.prefix = value.prefix.trim();
    if (!/^[a-z][a-z\d_-]{0,31}$/i.test(value.prefix))
      errors.prefix = "Start with a letter and use only letters, numbers, hyphens or underscores.";
    if (!scopeChoices.some(([key]) => value[key]))
      errors.read = "Choose at least one default scope.";
  }
  if (name === "Webhooks") {
    value.endpoint = value.endpoint.trim();
    if (
      !/^https:\/\//i.test(value.endpoint) ||
      !validSite(value.endpoint.slice(8)) ||
      value.endpoint.includes("#")
    )
      errors.endpoint = "Enter a full HTTPS endpoint without credentials or a fragment.";
  }
  if (name === "Audit Log") value.note = value.note.trim();
  return { value, errors };
}
