import ModelComparison from "./ai-chat-comparison";
import DispatchMap from "./solution-map-variants/dispatch-map";
import DeployBoard from "./solution-dev-ops-variants/deploy-board";
import WorkspaceChatVariants from "./ai-chat-workspace-variants";
import InitialChatVariants from "./ai-chat-initial-variants";
import StatusTrackerBlock from "./status-tracker";
import FilteringGrid from "./grid-filtering";
import BaseGrid from "./grid-base";
import ColumnsGrid from "./grid-columns";
import AdvancedGrid from "./grid-advanced";
import InvoiceManager from "./grid-advanced-invoice-manager";
import FamilyBudget from "./grid-advanced-family-budget";
import InventoryManager from "./grid-advanced-inventory-manager";
import VendorSlaScorecard from "./grid-advanced-vendor-sla";
import ProjectBudget from "./grid-advanced-project-budget";
import ScaleupIndex from "./grid-advanced-scaleup-index";
import SalesTarget from "./grid-advanced-sales-target";
import SupplierQualityBoard from "./grid-advanced-supplier-quality";
import CategoryForecast from "./grid-advanced-category-forecast";
import GroupingGrid from "./grid-grouping";
import DragDropGrid from "./grid-drag-drop";
import EditingGrid from "./grid-editing";
import ExpansionGrid from "./grid-expansion";
import VirtualGrid from "./grid-virtualization";
import "./grid-refinement.css";
import type { BlockProps } from "@/data/types";
import { BookingBlock, DetailBlock, FilesBlock, ItineraryBlock } from "./business";
import DigitalTwinBlock from "./digital-twin";
import { AgentOpsBlock, AnalyticsBlock, DashboardBlock, OpsBlock } from "./operations";
import QueueBlock from "./queues";
import GridBlock from "./grid";
import { solutionModule } from "./solution-entries";
import { SolutionBlock } from "./solutions";
import ChartBlock from "./charts";
import BarChartBlock from "./bar-charts";
import SparklineChartBlock from "./sparkline-charts";
import ComposedChartBlock from "./composed-charts";
import LineChartBlock from "./line-charts";
import GenerationMix from "./generation-mix";
import AreaPanel from "./area-panels";
import PieChartBlock from "./pie-charts";
import RadialChartBlock from "./radial-charts";
import SlopeChartBlock from "./slope-charts";
import SankeyChartBlock from "./sankey-charts";
import { ChatBlock } from "./ai";
import AgentActivityVariants from "./agent-activity-variants";
import AiUsageVariants from "./ai-usage-variants";
import {
  BoardBlock,
  PermissionBlock,
  PlansBlock,
  SettingsBlock,
  TimelineBlock,
  WizardBlock,
} from "./workflows";
export default function DataBlock({ block }: BlockProps) {
  const entry = solutionModule(block);
  if (entry) return <SolutionBlock entry={entry} block={block} />;
  if (block.id === "solution-map-1") return <DispatchMap />;
  if (block.id === "solution-dev-ops-7") return <DeployBoard block={block} />;
  if (block.id === "data-grid-advanced-18") return <SupplierQualityBoard />;
  if (block.id === "data-grid-advanced-19") return <CategoryForecast />;
  if (block.id === "data-grid-advanced-20") return <ScaleupIndex />;
  if (block.id === "data-grid-advanced-21") return <SalesTarget />;
  if (block.id === "data-grid-advanced-27") return <ProjectBudget />;
  if (block.id === "data-grid-advanced-28") return <InvoiceManager />;
  if (block.id === "data-grid-advanced-29") return <FamilyBudget />;
  if (block.id === "data-grid-advanced-30") return <InventoryManager />;
  if (block.id === "data-grid-advanced-31") return <VendorSlaScorecard />;
  if (block.group === "data-grid") {
    const refined = {
      base: BaseGrid,
      columns: ColumnsGrid,
      advanced: AdvancedGrid,
      grouping: GroupingGrid,
      filtering: FilteringGrid,
      "drag-drop": DragDropGrid,
      editing: EditingGrid,
      expansion: ExpansionGrid,
      virtualization: VirtualGrid,
    }[block.category];
    const Refined = refined || GridBlock;
    const previous = [
      "data-grid-drag-drop-3",
      "data-grid-editing-2",
      "data-grid-expansion-2",
    ].includes(block.id);
    const wideGutter = [
      "data-grid-base-9",
      "data-grid-advanced-10",
      "data-grid-advanced-11",
      "data-grid-advanced-12",
      "data-grid-advanced-13",
      "data-grid-advanced-14",
      "data-grid-advanced-15",
      "data-grid-advanced-16",
      "data-grid-advanced-17",
      "data-grid-advanced-22",
      "data-grid-advanced-23",
    ].includes(block.id);
    return (
      <main
        className={`data-grid-refinement min-w-0 w-full ${previous ? (block.id === "data-grid-editing-2" ? "px-12 sm:px-6" : "px-8 sm:px-6") : `${wideGutter ? "px-4" : "px-3"} py-8 sm:px-6 sm:py-12`}`}
      >
        {previous ? <GridBlock block={block} /> : <Refined block={block} />}
      </main>
    );
  }
  if (block.id === "chart-16") return <GenerationMix />;
  if (block.group === "chart" && block.category === "area-chart")
    return <AreaPanel block={block} />;
  if (block.group === "chart" && block.category === "pie-chart")
    return <PieChartBlock block={block} />;
  if (block.group === "chart" && block.category === "radial-chart")
    return <RadialChartBlock block={block} />;
  if (block.group === "chart" && block.category === "slope-chart")
    return <SlopeChartBlock block={block} />;
  if (block.group === "chart" && block.category === "sankey-chart")
    return <SankeyChartBlock block={block} />;
  if (block.group === "chart" && block.category === "sparkline")
    return <SparklineChartBlock block={block} />;
  if (block.group === "chart" && block.category === "composed-chart")
    return <ComposedChartBlock block={block} />;
  if (block.group === "chart" && block.category === "line-chart")
    return <LineChartBlock block={block} />;
  if (block.group === "chart" && block.category === "bar-chart")
    return <BarChartBlock block={block} />;
  if (block.group === "chart" && block.category === "status-tracker")
    return <StatusTrackerBlock block={block} />;
  if (block.group === "chart") return <ChartBlock block={block} />;
  if (
    block.group === "ai-agents" &&
    block.category === "ai-chat" &&
    ["ai-chat-1", "ai-chat-2", "ai-chat-3"].includes(block.id)
  ) {
    return <InitialChatVariants block={block} />;
  }
  if (
    block.group === "ai-agents" &&
    block.category === "ai-chat" &&
    ["ai-chat-4", "ai-chat-5", "ai-chat-6"].includes(block.id)
  ) {
    return <WorkspaceChatVariants block={block} />;
  }
  if (block.group === "ai-agents" && block.id === "ai-chat-7") return <ModelComparison />;
  if (block.group === "ai-agents")
    return block.category === "ai-chat" ? (
      <ChatBlock block={block} />
    ) : block.category === "agent-activity" ? (
      <AgentActivityVariants block={block} />
    ) : (
      <AiUsageVariants block={block} />
    );
  if (block.category === "digital-twin") return <DigitalTwinBlock block={block} />;
  if (
    (block.category === "billing" && [2, 5, 8].includes(block.index)) ||
    (block.category === "users" && [3, 4].includes(block.index))
  )
    return <QueueBlock block={block} />;
  if (block.category === "files") return <FilesBlock />;
  if (block.category === "bookings") return <BookingBlock block={block} />;
  if (block.category === "travel" && block.index === 1) return <ItineraryBlock />;
  if (block.category === "analytics" && block.index !== 8) return <AnalyticsBlock block={block} />;
  if (block.category === "dev-ops" && [0, 1, 2, 3, 4].includes(block.index))
    return <OpsBlock block={block} />;
  if (block.category === "agents" && [1, 2, 4, 6, 8].includes(block.index))
    return <AgentOpsBlock block={block} />;
  if (
    (block.category === "inventory" && [3, 6, 8, 9, 10].includes(block.index)) ||
    (block.category === "users" && block.index === 1) ||
    (block.category === "billing" && block.index === 3) ||
    (block.category === "crm" && [3, 8].includes(block.index))
  )
    return <DetailBlock block={block} />;
  if (
    /Dashboard|Overview|Product Signals|Spend vs Budget|Travel Operator Home|Shop Activity|Agent Eval Report/.test(
      block.name,
    )
  )
    return <DashboardBlock block={block} />;
  if (/Permission|Tool Access Matrix/.test(block.name)) return <PermissionBlock block={block} />;
  if (/CSV Import|Builder|Plan Change/.test(block.name)) return <WizardBlock block={block} />;
  if (
    /Settings|Routing Policy|Connections|Feature Flags|SSO|Reorder Rules|Alert Rules|Prompt Editor/.test(
      block.name,
    )
  )
    return <SettingsBlock block={block} />;
  if (/Timeline|Access Audit/.test(block.name)) return <TimelineBlock block={block} />;
  if (/Deal Board|Pipeline Workspace|Forecast Call/.test(block.name))
    return <BoardBlock block={block} />;
  if (/Plan Catalog|Tenant Billing/.test(block.name)) return <PlansBlock block={block} />;
  const category =
    block.category === "billing" && block.index === 6
      ? "filtering"
      : block.category === "users" && block.index === 0
        ? "columns"
        : block.category === "inventory" && block.index === 2
          ? "editing"
          : block.category === "agents" && block.index === 1
            ? "grouping"
            : "base";
  return <GridBlock block={{ ...block, category }} />;
}
