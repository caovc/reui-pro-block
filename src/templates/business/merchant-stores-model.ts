import {
  createSalesTargetStores,
  INITIAL_TARGET_MONTH,
  salesTargetMetrics,
  TARGET_MONTHS,
  type SalesTargetStore,
} from "../../blocks/data/grid-advanced-sales-target-model.ts";
import { storePnlRows } from "../../blocks/data/grid-advanced-seeds.ts";
import type { StorePnlRow } from "@/blocks/data/grid-advanced";
import type { SalesTargetBook } from "@/blocks/data/grid-advanced-sales-target";

export type MerchantStoreApproval = {
  id: string;
  createdAt: string;
  summary: string;
  sourceSignature: string;
};
export type MerchantStoresWorkspace = {
  chain: string;
  performance: SalesTargetBook;
  month: string;
  pnl: StorePnlRow[];
  review: MerchantStoreApproval | null;
  signOff: MerchantStoreApproval | null;
};

export function createMerchantStoresWorkspace(chain = "Bricklane"): MerchantStoresWorkspace {
  return {
    chain,
    performance: { stores: createSalesTargetStores(), previous: null, message: "" },
    month: INITIAL_TARGET_MONTH,
    pnl: storePnlRows.map((store) => ({ ...store })),
    review: null,
    signOff: null,
  };
}

const money = (cents: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(cents / 100);

export function readMerchantStoreReview(stores: SalesTargetStore[], month: string) {
  const totals = salesTargetMetrics(stores, month, "month");
  const counts = { onTarget: 0, close: 0, behind: 0, noTarget: 0 };
  for (const store of stores) {
    const { attainment } = salesTargetMetrics([store], month, "month");
    if (attainment === null) counts.noTarget++;
    else if (attainment >= 100) counts.onTarget++;
    else if (attainment >= 95) counts.close++;
    else counts.behind++;
  }
  const label = TARGET_MONTHS.find((item) => item.key === month)?.label ?? month;
  return {
    ...totals,
    ...counts,
    count: stores.length,
    sourceSignature: JSON.stringify({ month, stores }),
    summary: `Sales to target for ${stores.length} stores in ${label}: ${counts.onTarget} on target, ${counts.close} close and ${counts.behind} behind${counts.noTarget ? `; ${counts.noTarget} without a target` : ""}. Actual sales ${money(totals.actualCents)} against ${money(totals.targetCents)} of target.`,
  };
}

export function readMerchantStorePnl(stores: StorePnlRow[]) {
  // The existing P&L catalogue records sales in USD millions and profit in USD.
  const salesCents = stores.reduce((sum, store) => sum + Math.round(store.sales * 100000000), 0);
  const profitCents = stores.reduce((sum, store) => sum + Math.round(store.profit * 100), 0);
  const margin = salesCents ? (profitCents / salesCents) * 100 : null;
  const losses = stores.filter((store) => store.profit < 0).length;
  return {
    salesCents,
    profitCents,
    margin,
    losses,
    count: stores.length,
    sourceSignature: JSON.stringify(stores),
    summary: `The twelve months to Sep 2026 across ${stores.length} stores: ${money(salesCents)} net sales and ${money(profitCents)} operating profit${margin === null ? ", with no net sales to calculate a margin" : `, a ${margin.toFixed(1)}% margin`}. ${losses} ${losses === 1 ? "store" : "stores"} closed at a loss.`,
  };
}
