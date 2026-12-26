import type { ComponentType } from "react";
import type { BlockProps } from "@/data/types";
import { dashboardsModule, type DashboardModule } from "./dashboards-entries";
import DashFulfillment from "./dash-fulfillment";
import DashModules from "./dash-modules";
import DashWorklog from "./dash-worklog";
import DashVoice from "./dash-voice";
import DashEdge from "./dash-edge";
import DashCoverage from "./dash-coverage";
import DashRetail from "./dash-retail";
import DashRoyalty from "./dash-royalty";

const views = {
  "dash-fulfillment": DashFulfillment,
  "dash-modules": DashModules,
  "dash-worklog": DashWorklog,
  "dash-voice": DashVoice,
  "dash-edge": DashEdge,
  "dash-coverage": DashCoverage,
  "dash-retail": DashRetail,
  "dash-royalty": DashRoyalty,
} satisfies Record<DashboardModule, ComponentType<BlockProps>>;

export default function DashboardBlock({ block }: BlockProps) {
  const name = dashboardsModule(block);
  if (!name) throw new Error("Unknown dashboard block " + block.id);
  const View = views[name];
  return <View key={block.id} block={block} />;
}
