import { useReducer } from "react";
import { createPnlBook, reducePnlBook } from "@/blocks/data/grid-advanced-retail-pnl-outlook-book";

/** The route owns this book. Leaving Sales & Margin restores its sample on return. */
export function useMerchantSalesMarginModel() {
  const [book, dispatch] = useReducer(reducePnlBook, undefined, createPnlBook);
  return { book, dispatch };
}
export type MerchantSalesMarginModel = ReturnType<typeof useMerchantSalesMarginModel>;
