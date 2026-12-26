import type { ComponentType } from "react";
import type { BlockProps } from "@/data/types";
import { planningModule, type PlanningModule } from "./planning-entries";
import GanttTimeline from "./flow-gantt-timeline";
import FlowCanvas from "./flow-gantt-flow";
import AgendaPersonal from "./agenda-personal";
import AgendaRoster from "./agenda-roster";
import AgendaClinic from "./agenda-clinic";
import AgendaDeals from "./agenda-deals";
import BoardBugs from "./board-bugs";
import BoardWorkflow from "./board-workflow";
import BoardSales from "./board-sales";
import BoardRoadmap from "./board-roadmap";
import BoardProgress from "./board-progress";
import BoardSupport from "./board-support";
import BoardRenewals from "./board-renewals";
import BoardRelease from "./board-release";
import BoardRecruiting from "./board-recruiting";
import BoardAccess from "./board-access";
import HistoryActivation from "./history-activation";
import HistoryRollout from "./history-rollout";
import HistoryFinance from "./history-finance";
import HistoryTeam from "./history-team";
import HistoryChangelog from "./history-changelog";
import HistoryApproval from "./history-approval";
import HistoryDropdown from "./history-dropdown";
import HistorySheet from "./history-sheet";

const views = {
  "agenda-personal": AgendaPersonal,
  "agenda-roster": AgendaRoster,
  "agenda-clinic": AgendaClinic,
  "agenda-deals": AgendaDeals,
  "board-bugs": BoardBugs,
  "board-workflow": BoardWorkflow,
  "board-sales": BoardSales,
  "board-roadmap": BoardRoadmap,
  "board-progress": BoardProgress,
  "board-support": BoardSupport,
  "board-renewals": BoardRenewals,
  "board-release": BoardRelease,
  "board-recruiting": BoardRecruiting,
  "board-access": BoardAccess,
  "history-activation": HistoryActivation,
  "history-rollout": HistoryRollout,
  "history-finance": HistoryFinance,
  "history-team": HistoryTeam,
  "history-changelog": HistoryChangelog,
  "history-approval": HistoryApproval,
  "history-dropdown": HistoryDropdown,
  "history-sheet": HistorySheet,
} satisfies Record<PlanningModule, ComponentType<BlockProps>>;

export default function PlanningBlock({ block }: BlockProps) {
  const name = planningModule(block);
  if (!name) throw new Error("Unknown planning block " + block.id);
  const View = views[name];
  return <View key={block.id} block={block} />;
}

export function GanttBlock({ block }: BlockProps) {
  return <GanttTimeline key={block.id} block={block} />;
}
export function FlowBlock({ block }: BlockProps) {
  return <FlowCanvas key={block.id} block={block} />;
}
