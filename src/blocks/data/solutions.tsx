import type { ComponentType } from "react";
import type { BlockProps } from "@/data/types";
import { solutionModule, type SolutionModule } from "./solution-entries";
import StockLedger from "./stock-ledger";
import StockReorder from "./stock-reorder";
import StockHealth from "./stock-health";
import OpsPrompts from "./ops-prompts";
import OpsSpend from "./ops-spend";
import MeterInvoices from "./meter-invoices";
import MeterUsage from "./meter-usage";
import MembersDirectory from "./members-directory";
import MembersAccess from "./members-access";
import DealsContacts from "./deals-contacts";

const views: Record<SolutionModule, ComponentType<BlockProps>> = {
  "stock-ledger": StockLedger,
  "stock-reorder": StockReorder,
  "stock-health": StockHealth,
  "ops-prompts": OpsPrompts,
  "ops-spend": OpsSpend,
  "meter-invoices": MeterInvoices,
  "meter-usage": MeterUsage,
  "members-directory": MembersDirectory,
  "members-access": MembersAccess,
  "deals-contacts": DealsContacts,
};

export function SolutionBlock({
  block,
  entry = solutionModule(block),
}: BlockProps & { entry?: SolutionModule }) {
  if (!entry) throw new Error("Unknown solution " + block.id);
  const View = views[entry];
  return (
    <div data-solution={block.id}>
      <View key={block.id} block={block} />
    </div>
  );
}
