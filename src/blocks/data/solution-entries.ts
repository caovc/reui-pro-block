import type { BlockMeta } from "@/data/types";

const entries = {
  "solution-inventory-2": "stock-ledger",
  "solution-inventory-3": "stock-reorder",
  "solution-inventory-6": "stock-health",
  "solution-ai-ops-3": "ops-prompts",
  "solution-ai-ops-8": "ops-spend",
  "solution-billing-1": "meter-invoices",
  "solution-billing-7": "meter-usage",
  "solution-users-1": "members-directory",
  "solution-users-8": "members-access",
  "solution-crm-3": "deals-contacts",
  "solution-crm-1": "overview-pipeline",
  "solution-inventory-1": "overview-inventory",
  "solution-inventory-5": "overview-shop",
  "solution-travel-1": "overview-travel",
  "solution-ai-ops-1": "fleetops-routing",
  "solution-ai-ops-9": "fleetops-cost",
  "solution-agents-1": "fleetops-runs",
  "solution-agents-8": "fleetops-evaluation",
  "solution-inventory-7": "dispatchdesk-product",
  "solution-inventory-10": "dispatchdesk-label",
  "solution-inventory-11": "dispatchdesk-order",
  "solution-bookings-4": "dispatchdesk-rooms",
  "solution-billing-5": "ledgerdraft-invoice",
  "solution-crm-2": "pipeline-risk",
  "solution-crm-4": "pipeline-sheet",
  "solution-crm-6": "pipeline-import",
  "solution-crm-7": "pipeline-workspace",
  "solution-crm-8": "pipeline-forecast",
  "solution-crm-9": "pipeline-desk",
} as const;
export type SolutionModule = (typeof entries)[keyof typeof entries];

export function solutionModule({ id }: BlockMeta) {
  return Object.hasOwn(entries, id) ? entries[id as keyof typeof entries] : undefined;
}
