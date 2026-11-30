import { useCallback, useState, type SetStateAction } from "react";
import { createMerchantStoresWorkspace, type MerchantStoreApproval } from "./merchant-stores-model";
import type { SalesTargetBook } from "@/blocks/data/grid-advanced-sales-target";
import type { StorePnlRow } from "@/blocks/data/grid-advanced";

/** Owned by one mounted Stores page; chain + path keys define its lifetime. */
export function useMerchantStoresModel(chain: string) {
  const [workspace, setWorkspace] = useState(() => createMerchantStoresWorkspace(chain));
  const setPerformance = useCallback((next: SetStateAction<SalesTargetBook>) => {
    setWorkspace((current) => ({
      ...current,
      performance: typeof next === "function" ? next(current.performance) : next,
    }));
  }, []);
  const setMonth = useCallback((next: SetStateAction<string>) => {
    setWorkspace((current) => ({
      ...current,
      month: typeof next === "function" ? next(current.month) : next,
    }));
  }, []);
  const setPnl = useCallback((next: SetStateAction<StorePnlRow[]>) => {
    setWorkspace((current) => ({
      ...current,
      pnl: typeof next === "function" ? next(current.pnl) : next,
    }));
  }, []);
  const setReview = useCallback((review: MerchantStoreApproval) => {
    setWorkspace((current) => ({ ...current, review }));
  }, []);
  const setSignOff = useCallback((signOff: MerchantStoreApproval) => {
    setWorkspace((current) => ({ ...current, signOff }));
  }, []);
  return { ...workspace, setPerformance, setMonth, setPnl, setReview, setSignOff };
}

export type MerchantStoresModel = ReturnType<typeof useMerchantStoresModel>;
