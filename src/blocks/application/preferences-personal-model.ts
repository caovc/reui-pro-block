import { isPossiblePhoneNumber } from "react-phone-number-input";
import { reviewAddress } from "./editor-member-model.ts";

export type IdentityKind = "personal" | "team" | "account";

export function initialIdentity(kind: IdentityKind) {
  const account = kind === "account";
  const personal = kind === "personal";
  return {
    name: personal ? "Mira" : account ? "Alex Morgan" : "Alex Rivera",
    lastName: "",
    preferredName: personal ? "Mira" : "",
    email: (personal ? "mira" : account ? "alex" : "alex.rivera") + "@bricklane.example",
    username: personal ? "mira" : account ? "alexmorgan" : "alexrivera",
    role: personal ? "Product Operations" : account ? "Engineering Lead" : "Staff Product Lead",
    phone: personal ? "+12065550143" : account ? "" : "+17185550188",
    website: (personal ? "mira" : account ? "alex" : "rivera") + ".bricklane.example",
    timezone: account ? "UTC-8 (Pacific Time)" : "(GMT-5) New York",
    week: "Monday",
    language: personal ? "English" : "English (US)",
    format: "24-hour",
    bio: account
      ? "Building developer tools at Bricklane. Previously in platform engineering."
      : "Leading launch systems, product operations, and internal tooling across the Bricklane workspace.",
  };
}
export type Identity = ReturnType<typeof initialIdentity>;
export type IdentityIssues = Partial<Record<keyof Identity, string>>;

export function cleanIdentity(draft: Identity) {
  return {
    ...draft,
    name: draft.name.trim(),
    lastName: draft.lastName.trim(),
    preferredName: draft.preferredName.trim(),
    username: draft.username.trim().toLowerCase(),
    email: draft.email.trim().toLowerCase(),
    phone: draft.phone.trim(),
    website: draft.website.trim().replace(/^https:\/\//i, ""),
    bio: draft.bio.trim(),
  };
}

export function validSite(address: string) {
  if (!address || /[\s\\]/.test(address) || address.startsWith("/") || address.includes("://"))
    return false;
  try {
    const parsed = new URL("https://" + address);
    return (
      !parsed.username && !parsed.password && !reviewAddress("contact@" + parsed.hostname).error
    );
  } catch {
    return false;
  }
}

export function identityIssues(kind: IdentityKind, data: Identity): IdentityIssues {
  const value = cleanIdentity(data);
  const errors: IdentityIssues = {};
  if (!value.name) errors.name = kind === "personal" ? "Enter a first name." : "Enter a full name.";
  const emailIssue = reviewAddress(value.email).error;
  if (emailIssue) errors.email = emailIssue;
  if (!/^[a-z0-9][a-z0-9_.-]{0,39}$/i.test(value.username))
    errors.username = "Use 1–40 characters. Start with a letter or number.";
  if (value.phone && !isPossiblePhoneNumber(value.phone))
    errors.phone = "Enter a complete phone number.";
  if (value.website && !validSite(value.website))
    errors.website = "Enter a website such as studio.example.";
  return errors;
}
