import { routeIssue } from "./editor-customer-route.ts";

export const owners = [
  "Eli Ford",
  "Noor Patel",
  "Mae Cruz",
  "Gabe Park",
  "Sofia Bell",
  "Jun Ellis",
];

export const intents = [
  ["Pipeline", "Manage accounts and follow-ups."],
  ["Support", "Route tickets and track feedback."],
  ["Reporting", "Share metrics across teams."],
] as const;

export const customerChoices = [
  {
    key: "size",
    title: "Team Size",
    description: "Expected number of users.",
    items: ["1-10 people", "11-50 people", "51-200 people", "201+ people"],
  },
  {
    key: "window",
    title: "Launch Window",
    description: "When the team needs access.",
    items: ["This week", "Next 2 weeks", "Next month", "Next quarter"],
  },
  {
    key: "template",
    title: "Starter Template",
    description: "Initial workspace layout.",
    items: ["Revenue operations", "Customer success", "Analytics workspace", "Blank workspace"],
  },
  {
    key: "source",
    title: "First Source",
    description: "Where the first records live.",
    items: ["CRM", "Help desk", "Spreadsheet", "Data warehouse", "Manual entry"],
  },
] as const;

export const initialCustomer = {
  company: "Briar Studio",
  slug: "briar",
  intent: "Pipeline",
  size: "11-50 people",
  window: "Next 2 weeks",
  template: "Revenue operations",
  source: "CRM",
  owners: owners.slice(0, 2),
  samples: true,
  notes: "Start with renewal dates and follow-up reminders for open deals.",
};

export type CustomerPlan = typeof initialCustomer;

export function customerErrors(plan: CustomerPlan) {
  const errors: Partial<Record<keyof CustomerPlan, string>> = {};
  if (!plan.company.trim()) errors.company = "Enter a company name.";
  const issue = routeIssue(plan.slug);
  if (issue) errors.slug = issue;
  if (!plan.owners.length) errors.owners = "Choose at least one owner.";
  return errors;
}

export function customerSummary(plan: CustomerPlan) {
  const count = plan.owners.length;
  return (
    plan.size +
    " team · " +
    plan.window +
    " launch · " +
    count +
    (count === 1 ? " owner" : " owners")
  );
}

export function customerReceipt(plan: CustomerPlan) {
  return (
    "Local plan created for " +
    plan.company.trim() +
    " · " +
    plan.intent +
    " · " +
    plan.source +
    " · " +
    (plan.samples ? "Sample data included" : "No sample data")
  );
}
