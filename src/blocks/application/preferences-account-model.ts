import { isPossiblePhoneNumber } from "react-phone-number-input";
import { billingIssues } from "./preferences-billing-model.ts";

// Only the result is held in component state. The example never sends or saves a password.
export function previewPasswordErrors(current: string, next: string, confirm: string) {
  const issues: Partial<Record<"current" | "next" | "confirm", string>> = {};
  if (!current.trim()) issues.current = "Enter a fictional current password.";
  if (next.trim().length < 12) issues.next = "Use at least 12 characters.";
  else if (next === current) issues.next = "Choose a different password.";
  if (confirm !== next) issues.confirm = "The passwords do not match.";
  return issues;
}
export function recoveryPhoneIssue(input: string) {
  const digits = input.replace(/[\s().-]+/g, "");
  if (!/^\d{10}$/.test(digits) || !isPossiblePhoneNumber("+1" + digits))
    return "Enter 10 digits after +1.";
}
export function invoiceIssues(email: string, company: string, country: string) {
  const issues = billingIssues({ email, company, region: country });
  const errors: Partial<Record<"billingEmail" | "company" | "country", string>> = {};
  if (issues.email) errors.billingEmail = issues.email;
  if (issues.company) errors.company = issues.company;
  if (issues.region) errors.country = issues.region;
  return errors;
}

export const accountPlans = [
  {
    name: "Free",
    price: "$0",
    features: "forever · 1 workspace, Basic exports, Community support",
  },
  {
    name: "Pro",
    price: "$29",
    features: "per month · Unlimited workspaces, Automations, Priority support",
  },
  { name: "Team", price: "$79", features: "per month · Everything in Pro, SSO, Shared billing" },
];
