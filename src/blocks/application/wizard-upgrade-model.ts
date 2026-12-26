export const upgradePlans = [
  {
    name: "Team",
    rate: 49,
    support: 390,
    description: "Workspace controls for growing product teams.",
  },
  {
    name: "Business",
    rate: 72,
    support: 390,
    description: "SAML, audit exports and priority support.",
  },
  {
    name: "Enterprise",
    rate: 96,
    support: 1200,
    description: "Procurement review and account governance.",
  },
] as const;
export const reasons = ["Team growth", "Contractors", "Coverage change"] as const;
export const methods = ["Corporate card", "Net 30 invoice", "Manual invoice"] as const;
export const cycles = ["Monthly", "Annual"] as const;
export const currentSeats = 30;
export const maxSeats = 120;
export const creditPercent = 15;

export type Upgrade = {
  plan: (typeof upgradePlans)[number]["name"];
  cycle: (typeof cycles)[number];
  seats: number;
  owner: string;
  reason: (typeof reasons)[number];
  method: (typeof methods)[number];
  renewal: string;
  invoice: string;
  po: string;
};

export function initialUpgrade(): Upgrade {
  return {
    plan: "Business",
    seats: 42,
    cycle: "Annual",
    owner: "jordan@bricklane.example",
    reason: "Team growth",
    method: "Net 30 invoice",
    renewal: "2026-05-31",
    invoice: "finance@bricklane.example",
    po: "PO-2026-184",
  };
}

// This example estimates a full billing period, in whole dollars. The support
// fee is billed once, separate from the annual credit on seat charges.
export function upgradeTotals({ seats, plan, cycle }: Upgrade) {
  const selected = upgradePlans.find((option) => option.name === plan);
  if (
    !selected ||
    !cycles.includes(cycle) ||
    !Number.isInteger(seats) ||
    seats < currentSeats ||
    seats > maxSeats
  ) {
    throw new RangeError("Check the tier, billing period and seat count.");
  }
  const annual = cycle === "Annual";
  const subtotal = seats * selected.rate * (annual ? 12 : 1);
  const discount = annual ? Math.round((subtotal * creditPercent) / 100) : 0;
  const support = selected.support;
  return { subtotal, discount, support, due: subtotal - discount + support };
}

export type UpgradeErrors = Partial<Record<"owner" | "invoice", string>>;
const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function upgradeErrors(values: Upgrade, throughStep: number) {
  const errors: UpgradeErrors = {};
  if (throughStep >= 2 && !email.test(values.owner.trim()))
    errors.owner = "Enter a valid request owner email.";
  if (throughStep >= 3 && !email.test(values.invoice.trim()))
    errors.invoice = "Enter a valid invoice email.";
  return errors;
}

export function cleanUpgrade(values: Upgrade): Upgrade {
  return {
    ...values,
    owner: values.owner.trim(),
    invoice: values.invoice.trim(),
    po: values.po.trim(),
  };
}
