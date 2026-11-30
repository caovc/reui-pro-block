import { demoAvatar } from "@/lib/demo-artwork";
import {
  merchantSkuStatus,
  type MerchantInventoryBook,
  type MerchantSku,
} from "./merchant-inventory-model";

export type MerchantProfile = {
  name: string;
  email: string;
  role: string;
  timeZone: string;
  avatar: string | null;
};
export const initialMerchantProfile: MerchantProfile = {
  name: "Avery Lane",
  email: "avery@bricklane.test",
  role: "Merchandise Planner",
  timeZone: "(GMT-5) New York",
  avatar: demoAvatar("Avery Lane"),
};
export const merchantPlanningRoles = [
  "Merchandise Planner",
  "Buyer",
  "Allocator",
  "Store Operations",
  "Finance Partner",
  "Admin",
] as const;
export const merchantLandingPages = [
  { path: "/home", label: "Home", description: "Stock, receipts, deliveries" },
  {
    path: "/plan/sales-margin",
    label: "Sales & Margin",
    description: "Sales and margin against plan",
  },
  { path: "/plan/forecast", label: "Forecast", description: "Category sales outlook" },
  { path: "/assortment/lines", label: "Lines", description: "Product line KPI review" },
  { path: "/assortment/mix", label: "Mix", description: "Store stock mix" },
  { path: "/buying/otb", label: "Open-to-Buy", description: "Budget and open commitments" },
  { path: "/buying/orders", label: "Orders", description: "Purchase orders and next steps" },
  { path: "/stores/performance", label: "Performance", description: "Store sales to target" },
  { path: "/stores/pnl", label: "Store P&L", description: "Store profit and loss" },
  { path: "/promo", label: "Promo", description: "Promotion calendar and funding" },
] as const;
export const merchantDigestOptions = [
  "Weekday mornings",
  "Daily evenings",
  "Weekly summary",
] as const;
export type MerchantPreferences = {
  landingPage: string;
  digest: (typeof merchantDigestOptions)[number];
  morningBriefing: boolean;
};
export const initialMerchantPreferences: MerchantPreferences = {
  landingPage: "/home",
  digest: "Weekday mornings",
  morningBriefing: true,
};
const preferenceKey = "bricklane-merchant-preferences-v1";
export function readMerchantPreferences(): MerchantPreferences {
  try {
    const value = JSON.parse(localStorage.getItem(preferenceKey) || "null");
    if (!value || typeof value !== "object") return { ...initialMerchantPreferences };
    return {
      landingPage: merchantLandingPages.some((page) => page.path === value.landingPage)
        ? value.landingPage
        : "/home",
      digest: initialMerchantPreferences.digest,
      morningBriefing: initialMerchantPreferences.morningBriefing,
    };
  } catch {
    return { ...initialMerchantPreferences };
  }
}
export function saveMerchantPreferences(value: MerchantPreferences) {
  try {
    localStorage.setItem(preferenceKey, JSON.stringify({ landingPage: value.landingPage }));
  } catch {
    // Preferences remain active in this workspace when storage is unavailable.
  }
}
export function validateMerchantProfile(profile: MerchantProfile) {
  return {
    name: profile.name.trim() ? "" : "Enter your full name.",
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim())
      ? ""
      : "Enter a valid email address.",
  };
}

export type MerchantMember = {
  id: number;
  name: string;
  email: string;
  role: string;
  teams: string[];
  status: "Active" | "Invited" | "Suspended" | "Deactivated";
  auth: string;
  secondFactor: string;
  lastActive: string;
};
export function createMerchantMembers(): MerchantMember[] {
  const names = [
    "Avery Lane",
    "Eli Reed",
    "Mara West",
    "Nora Vale",
    "Iris Chen",
    "Jules Hart",
    "Levi Ash",
    "Mila Brooks",
    "Owen Frost",
    "Robin Park",
    "Rowan Clay",
    "Sage Ellis",
    "Tess Quinn",
    "Zoe Finch",
  ];
  const teams = ["Planning", "Workspace", "Stores", "Audio", "Finance", "Kitchen", "Promo"];
  return names.map((name, index) => ({
    id: index + 1,
    name,
    email: `${name.split(" ")[0].toLowerCase()}@bricklane.test`,
    role: merchantPlanningRoles[index === 0 ? 0 : index % 5],
    teams: [teams[index % teams.length]],
    status: index === 6 || index === 10 ? "Invited" : index === 12 ? "Deactivated" : "Active",
    auth: index % 4 === 0 ? "Password" : index % 3 === 0 ? "Google Workspace" : "Okta",
    secondFactor:
      index === 0 ? "Passkey" : index === 6 || index === 10 ? "No 2FA" : "Authenticator",
    lastActive:
      index === 0
        ? "Now"
        : index === 6 || index === 10
          ? "Invited today"
          : index < 4
            ? `${index} hr ago`
            : `${index - 2} days ago`,
  }));
}
export type MerchantConnection = {
  id: string;
  name: string;
  description: string;
  group: string;
  status: "Connected" | "Needs review" | "Disconnected";
  account: string;
};
export const merchantConnectionGroups = [
  { name: "Sales and stock", description: "The actuals and stock the plan is measured against." },
  { name: "Buying and finance", description: "Orders out to suppliers, invoices and costs back." },
  { name: "People and alerts", description: "Who signs in, and where Merchant says what changed." },
];
export function createMerchantConnections(): MerchantConnection[] {
  return [
    [
      "pos",
      "Point of sale",
      "Store sales and returns from every till, for Sales & Margin and Store P&L.",
      0,
    ],
    ["web", "Web store", "Online orders, shipping and returns: Sales & Margin's online lines.", 0],
    [
      "warehouse",
      "Warehouse system",
      "Units on hand, receipts and cycle counts, for Home's stock.",
      0,
    ],
    ["edi", "Supplier EDI", "Purchase orders out and supplier invoices back, for Orders.", 1],
    [
      "ledger",
      "ERP ledger",
      "Store costs for Store P&L, and the budgets Open-to-Buy spends against.",
      1,
    ],
    ["sso", "Single sign-on", "Sign-in and directory sync, which keep Team's roster in step.", 2],
    ["slack", "Slack", "Approval requests and low stock alerts in the team's channels.", 2],
    ["calendar", "Google Calendar", "Plan reviews and promo windows on the team's calendars.", 2],
  ].map(([id, name, description, group]) => ({
    id: String(id),
    name: String(name),
    description: String(description),
    group: merchantConnectionGroups[Number(group)].name,
    status: id === "ledger" || id === "slack" ? "Needs review" : "Connected",
    account: "Bricklane Retail",
  }));
}

export type MerchantHierarchyNode = {
  id: string;
  name: string;
  code: string;
  detail: string;
  buyer: string;
  skuCount: number;
  onHand: number;
  cover: number | null;
  attention: number;
  stock: string;
  category?: string;
  children?: MerchantHierarchyNode[];
};
const departments = [
  { name: "Audio", categories: ["Audio", "Headphones", "Wireless"] },
  { name: "Kitchen", categories: ["Coffee", "Kitchen", "Tableware"] },
  { name: "Workspace", categories: ["Monitors", "Workspace", "Gaming", "Lighting"] },
  { name: "Smart Home", categories: ["Smart Home", "Personal Care"] },
];
export function createMerchantHierarchy(book: MerchantInventoryBook): MerchantHierarchyNode[] {
  function node(
    id: string,
    name: string,
    code: string,
    skus: MerchantSku[],
  ): MerchantHierarchyNode {
    const onHand = skus.reduce((total, sku) => total + sku.onHand, 0);
    const daily = skus.reduce((total, sku) => total + sku.dailyDemand, 0);
    const attention = skus.filter((sku) => merchantSkuStatus(sku) !== "in-stock").length;
    const out = skus.filter((sku) => merchantSkuStatus(sku) === "out-of-stock").length;
    const backordered = skus.filter((sku) => merchantSkuStatus(sku) === "backordered").length;
    const low = skus.filter((sku) => merchantSkuStatus(sku) === "low-stock").length;
    return {
      id,
      name,
      code,
      detail: `${new Set(skus.map((sku) => sku.supplierId)).size} suppliers`,
      buyer: book.buyers.find((buyer) => buyer.id === skus[0]?.buyerId)?.name ?? "Unassigned",
      skuCount: skus.length,
      onHand,
      cover: daily && onHand ? Math.floor(onHand / daily) : null,
      attention,
      stock: out
        ? `${out} out of stock`
        : backordered
          ? `${backordered} backordered`
          : low
            ? `${low} low stock`
            : "In stock",
    };
  }
  return departments.map((department, departmentIndex) => {
    const skus = book.skus.filter((sku) => department.categories.includes(sku.category));
    return {
      ...node(`dep-${departmentIndex}`, department.name, `DEP-${(departmentIndex + 1) * 10}`, skus),
      detail: `${department.categories.length} categories`,
      children: department.categories.map((category, categoryIndex) => {
        const categorySkus = skus.filter((sku) => sku.category === category);
        return {
          ...node(
            `cat-${departmentIndex}-${categoryIndex}`,
            category,
            `CAT-${departmentIndex + 1}0${categoryIndex + 1}`,
            categorySkus,
          ),
          category,
          children: categorySkus.map((sku) => ({
            ...node(sku.id, sku.name, sku.sku, [sku]),
            category,
            detail:
              book.suppliers.find((supplier) => supplier.id === sku.supplierId)?.name ??
              "Unassigned supplier",
            stock:
              merchantSkuStatus(sku) === "in-stock"
                ? "In stock"
                : merchantSkuStatus(sku).replaceAll("-", " "),
          })),
        };
      }),
    };
  });
}
export function downloadMerchantSettingsCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows
    .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
    .join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
