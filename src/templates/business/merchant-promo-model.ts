import type { FilterNode } from "@/components/reui/filters/filters";
import { createMerchantInventoryBook, merchantAsOf } from "./merchant-inventory-model.ts";

export const promoToday = merchantAsOf.slice(0, 10);
export const promoStages = [
  "Brief",
  "Planning",
  "Proposal",
  "Negotiation",
  "Approved",
  "Declined",
] as const;
export type PromoStage = (typeof promoStages)[number];
export const promoChance: Record<PromoStage, number> = {
  Brief: 20,
  Planning: 35,
  Proposal: 55,
  Negotiation: 75,
  Approved: 100,
  Declined: 0,
};
export const promoColors: Record<PromoStage, string> = {
  Brief: "#0ea5e9",
  Planning: "#8b5cf6",
  Proposal: "#f59e0b",
  Negotiation: "#3b82f6",
  Approved: "#10b981",
  Declined: "#f43f5e",
};
const merchantSeed = createMerchantInventoryBook();
export const promoOwners = [...merchantSeed.buyers.map((buyer) => buyer.name), "Unassigned"];
export const promoMechanics = ["Multi-buy", "Bundle", "Price cut", "Display", "Store event"];
export const promoSuppliers = merchantSeed.suppliers.map((supplier, index) => ({
  ...supplier,
  relation: index < 3 ? "Partner" : "New",
  owner: merchantSeed.buyers[index % merchantSeed.buyers.length].name,
}));

export interface MerchantPromotion {
  id: string;
  title: string;
  supplierId: string;
  mechanic: string;
  stage: PromoStage;
  owner: string;
  fundingCents: number;
  chance: number;
  confidence: "Low" | "Medium" | "High";
  createdDate: string;
  // Optional for snapshots saved before activity tracking was introduced.
  lastActivityDate?: string;
  startDate: string;
  nextStep: string;
  nextDate: string;
  nextTime: string;
  nextMinutes: number;
  nextKind: string;
  repeat: boolean;
  channel: string;
  note: string;
  locked: boolean;
  position: number;
}

export function promoDate(value: string) {
  return new Date(`${value}T00:00:00Z`);
}
export function promoDateKey(value: Date) {
  return value.toISOString().slice(0, 10);
}
function validPromoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = promoDate(value);
  return Number.isFinite(date.getTime()) && promoDateKey(date) === value;
}
export function shiftPromoDate(value: string, days: number) {
  const date = promoDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return promoDateKey(date);
}
export function promoIsOpen(promo: MerchantPromotion) {
  return promo.stage !== "Approved" && promo.stage !== "Declined";
}
// These limits are observable in the public Promo table and template description.
export const promoIdleLimits: Partial<Record<PromoStage, number>> = {
  Brief: 14,
  Planning: 10,
  Negotiation: 5,
};
export function promoIdleDays(promo: MerchantPromotion) {
  return Math.max(
    0,
    Math.floor(
      (promoDate(promoToday).getTime() -
        promoDate(promo.lastActivityDate ?? promo.createdDate).getTime()) /
        86_400_000,
    ),
  );
}
export function promoIsStalled(promo: MerchantPromotion) {
  const limit = promoIdleLimits[promo.stage];
  return promoIsOpen(promo) && limit !== undefined && promoIdleDays(promo) > limit;
}
export function promoNeedsChase(promo: MerchantPromotion) {
  return (
    promoIsOpen(promo) &&
    (promoIsStalled(promo) ||
      promo.startDate < promoToday ||
      (!!promo.nextStep && !!promo.nextDate && promo.nextDate < promoToday))
  );
}
export function summarizePromos(promos: MerchantPromotion[]) {
  const open = promos.filter(promoIsOpen);
  const openCents = open.reduce((sum, promo) => sum + promo.fundingCents, 0);
  const weightedCents = Math.round(
    open.reduce((sum, promo) => sum + (promo.fundingCents * promo.chance) / 100, 0),
  );
  const approved = promos.filter((promo) => promo.stage === "Approved");
  return {
    count: promos.length,
    openCount: open.length,
    openCents,
    weightedCents,
    chance: openCents ? Math.round((weightedCents / openCents) * 100) : 0,
    approvedCount: approved.length,
    approvedCents: approved.reduce((sum, promo) => sum + promo.fundingCents, 0),
    overdue: open.filter((promo) => promo.startDate < promoToday).length,
    stalled: open.filter(promoIsStalled).length,
    nextStart: open.map((promo) => promo.startDate).sort()[0] ?? null,
  };
}
export function newMerchantPromotion(supplierId: string, stage: PromoStage = "Brief") {
  const supplier =
    promoSuppliers.find((supplier) => supplier.id === supplierId) ?? promoSuppliers[0];
  return {
    id: "",
    title: "",
    supplierId: supplier.id,
    mechanic: "Multi-buy",
    stage,
    owner: supplier.owner,
    fundingCents: 0,
    chance: promoChance[stage],
    confidence: "Medium",
    createdDate: promoToday,
    lastActivityDate: promoToday,
    startDate: shiftPromoDate(promoToday, 45),
    nextStep: "",
    nextDate: "",
    nextTime: "09:00",
    nextMinutes: 60,
    nextKind: "Task",
    repeat: false,
    channel: "Supplier",
    note: "",
    locked: false,
    position: 0,
  } satisfies MerchantPromotion;
}

// Original local promotions. No reference records, portraits, or product assets are distributed.
const seed: [string, string, PromoStage, number, string, string, string][] = [
  ["harborline", "Winter listening demo, 6 stores", "Approved", 1800, "2026-11-15", "", ""],
  [
    "harborline",
    "Weekend audio bundle, 10 stores",
    "Negotiation",
    12400,
    "2026-12-04",
    "Confirm store allocation",
    "2026-11-25",
  ],
  [
    "harborline",
    "Gift table display",
    "Proposal",
    2600,
    "2026-12-11",
    "Send display sketches",
    "2026-11-26",
  ],
  [
    "harborline",
    "Spring listening stations",
    "Brief",
    4200,
    "2027-02-08",
    "Scoping call",
    "2026-11-24",
  ],
  ["mapleworks", "Notebook starter event", "Declined", 1600, "2026-11-16", "", ""],
  [
    "mapleworks",
    "Desk essentials, 12 stores",
    "Planning",
    9800,
    "2027-01-11",
    "Check replenishment plan",
    "2026-11-30",
  ],
  [
    "mapleworks",
    "Holiday stationery repeat",
    "Negotiation",
    18600,
    "2026-12-11",
    "Review supplier terms",
    "2026-11-24",
  ],
  [
    "mapleworks",
    "January journal bundle",
    "Proposal",
    5400,
    "2027-01-11",
    "Approve print samples",
    "2026-12-02",
  ],
  ["rook", "Ceramic table trial", "Approved", 2400, "2026-11-18", "", ""],
  [
    "rook",
    "Winter table collection",
    "Negotiation",
    7600,
    "2026-11-20",
    "Agree revised launch date",
    "2026-11-20",
  ],
  [
    "rook",
    "Maker weekend, 8 stores",
    "Planning",
    6800,
    "2026-12-18",
    "Arrange maker visit",
    "2026-12-01",
  ],
  [
    "rook",
    "Spring serving range",
    "Brief",
    3200,
    "2027-02-12",
    "Discuss new finishes",
    "2026-12-07",
  ],
  [
    "orchard",
    "Kitchen counter launch",
    "Negotiation",
    5400,
    "2026-11-20",
    "Re-date delivery window",
    "2026-11-19",
  ],
  [
    "orchard",
    "Weekend cooking display",
    "Proposal",
    8400,
    "2026-12-11",
    "Demo space walkthrough",
    "2026-11-27",
  ],
  [
    "orchard",
    "Pantry refresh, 14 stores",
    "Planning",
    11200,
    "2027-01-15",
    "Review stock cover",
    "2026-12-03",
  ],
  ["orchard", "New season utensil offer", "Brief", 2200, "2027-02-19", "", ""],
  ["westbay", "Beacon smart home trial", "Approved", 2100, "2026-11-17", "", ""],
  [
    "westbay",
    "Connected home bundle",
    "Negotiation",
    15600,
    "2026-12-11",
    "Review connected range",
    "2026-11-26",
  ],
  [
    "westbay",
    "Workspace winter display",
    "Proposal",
    3800,
    "2026-12-18",
    "Approve counter layout",
    "2026-11-27",
  ],
  [
    "westbay",
    "Spring desk lighting",
    "Brief",
    2800,
    "2027-02-10",
    "Supplier introduction",
    "2026-12-04",
  ],
  ["mariner", "Coffee discovery weekend", "Approved", 1500, "2026-11-19", "", ""],
  [
    "mariner",
    "Roast and brewer bundle",
    "Negotiation",
    11600,
    "2026-12-04",
    "Confirm roast allocation",
    "2026-11-25",
  ],
  [
    "mariner",
    "January coffee refill",
    "Planning",
    6400,
    "2027-01-11",
    "Review store requirements",
    "2026-12-01",
  ],
  ["mariner", "Spring brew workshop", "Brief", 2400, "2027-02-19", "", ""],
];
const seedIdleDays: Record<number, number> = { 1: 7, 3: 16, 5: 12, 19: 20 };
export function initialMerchantPromotions(): MerchantPromotion[] {
  return seed.map(([supplierId, title, stage, funding, startDate, nextStep, nextDate], index) => ({
    ...newMerchantPromotion(supplierId, stage),
    id: `promo-${index + 1}`,
    title,
    fundingCents: funding * 100,
    startDate,
    createdDate: shiftPromoDate(promoToday, -20 - (index % 4) * 3),
    lastActivityDate: shiftPromoDate(promoToday, -(seedIdleDays[index] ?? 2)),
    mechanic: promoMechanics[index % promoMechanics.length],
    confidence: stage === "Negotiation" ? "High" : stage === "Brief" ? "Low" : "Medium",
    nextStep,
    nextDate,
    nextTime: index % 2 ? "10:00" : "14:00",
    nextKind: ["Call", "Meeting", "Email", "Store visit"][index % 4],
    repeat: index === 6,
    locked: index === 0,
    note: index === 0 ? "Funding signed. Locked by finance." : "",
    position: index,
  }));
}

export function isMerchantPromotion(value: unknown): value is MerchantPromotion {
  if (!value || typeof value !== "object") return false;
  const promo = value as Partial<MerchantPromotion>;
  return (
    typeof promo.id === "string" &&
    typeof promo.title === "string" &&
    promoSuppliers.some((supplier) => supplier.id === promo.supplierId) &&
    promoStages.includes(promo.stage as PromoStage) &&
    typeof promo.owner === "string" &&
    typeof promo.mechanic === "string" &&
    typeof promo.fundingCents === "number" &&
    Number.isSafeInteger(promo.fundingCents) &&
    promo.fundingCents >= 0 &&
    typeof promo.chance === "number" &&
    Number.isFinite(promo.chance) &&
    promo.chance >= 0 &&
    promo.chance <= 100 &&
    ["Low", "Medium", "High"].includes(promo.confidence ?? "") &&
    validPromoDate(promo.startDate) &&
    validPromoDate(promo.createdDate) &&
    (promo.lastActivityDate === undefined ||
      (validPromoDate(promo.lastActivityDate) &&
        promo.lastActivityDate >= promo.createdDate &&
        promo.lastActivityDate <= promoToday)) &&
    promo.startDate >= promo.createdDate &&
    typeof promo.nextStep === "string" &&
    typeof promo.nextDate === "string" &&
    (!promo.nextDate || validPromoDate(promo.nextDate)) &&
    (!promo.nextStep || !!promo.nextDate) &&
    typeof promo.nextTime === "string" &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(promo.nextTime) &&
    typeof promo.nextMinutes === "number" &&
    Number.isFinite(promo.nextMinutes) &&
    promo.nextMinutes > 0 &&
    typeof promo.nextKind === "string" &&
    typeof promo.repeat === "boolean" &&
    typeof promo.channel === "string" &&
    typeof promo.note === "string" &&
    typeof promo.locked === "boolean" &&
    typeof promo.position === "number" &&
    Number.isFinite(promo.position)
  );
}

export function matchesPromoFilter(
  promo: MerchantPromotion,
  node: FilterNode,
): boolean | undefined {
  if (node.type === "group") {
    const matches = node.rules
      .map((rule) => matchesPromoFilter(promo, rule))
      .filter((value) => value !== undefined);
    return matches.length
      ? node.combinator === "or"
        ? matches.some(Boolean)
        : matches.every(Boolean)
      : undefined;
  }
  const fields: Record<string, string | number> = {
    title: promo.title,
    stage: promo.stage,
    supplier: promo.supplierId,
    owner: promo.owner,
    funding: promo.fundingCents / 100,
    confidence: promo.confidence,
    mechanic: promo.mechanic,
  };
  const raw = fields[node.path.join(".")];
  if (raw === undefined || !node.operator) return undefined;
  const values = Array.isArray(node.value) ? node.value : [node.value];
  if (!["empty", "not_empty"].includes(node.operator) && (values[0] == null || values[0] === ""))
    return undefined;
  const text = String(raw).toLowerCase();
  const options = values.map((value) => String(value ?? "").toLowerCase());
  let result: boolean;
  switch (node.operator) {
    case "contains":
      result = text.includes(options[0]);
      break;
    case "not_contains":
      result = !text.includes(options[0]);
      break;
    case "starts_with":
      result = text.startsWith(options[0]);
      break;
    case "ends_with":
      result = text.endsWith(options[0]);
      break;
    case "is":
    case "is_any_of":
      result = options.includes(text);
      break;
    case "is_not":
    case "is_none_of":
      result = !options.includes(text);
      break;
    case "eq":
      result = Number(raw) === Number(values[0]);
      break;
    case "neq":
      result = Number(raw) !== Number(values[0]);
      break;
    case "gt":
      result = Number(raw) > Number(values[0]);
      break;
    case "gte":
      result = Number(raw) >= Number(values[0]);
      break;
    case "lt":
      result = Number(raw) < Number(values[0]);
      break;
    case "lte":
      result = Number(raw) <= Number(values[0]);
      break;
    case "between":
    case "not_between":
      if (values.length !== 2 || values[1] == null || values[1] === "") return undefined;
      result = Number(raw) >= Number(values[0]) && Number(raw) <= Number(values[1]);
      if (node.operator === "not_between") result = !result;
      break;
    case "empty":
      result = raw === "";
      break;
    case "not_empty":
      result = raw !== "";
      break;
    default:
      return undefined;
  }
  return node.negated ? !result : result;
}
