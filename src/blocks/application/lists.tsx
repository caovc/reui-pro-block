import type { ComponentType } from "react";
import type { BlockProps } from "@/data/types";
import { listsModule, type ListModule } from "./lists-entries";
import ListOrders from "./list-orders";
import ListCapital from "./list-capital";
import ListPortfolio from "./list-portfolio";
import ListTransactions from "./list-transactions";
import ListDirectory from "./list-directory";
import ListCompanies from "./list-companies";

const views = {
  "list-orders": ListOrders,
  "list-capital": ListCapital,
  "list-portfolio": ListPortfolio,
  "list-transactions": ListTransactions,
  "list-directory": ListDirectory,
  "list-companies": ListCompanies,
} satisfies Record<ListModule, ComponentType<BlockProps>>;

export default function ListBlock({ block }: BlockProps) {
  const name = listsModule(block);
  if (!name) throw new Error("Unknown list block " + block.id);
  const View = views[name];
  return <View key={block.id} block={block} />;
}
