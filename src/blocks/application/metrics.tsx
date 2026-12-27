import type { ComponentType } from "react";
import type { BlockProps } from "@/data/types";
import { metricsModule, type MetricModule } from "./metrics-entries";
import MetricsOverview from "./metrics-overview";
import MetricsRenewals from "./metrics-renewals";
import MetricsLeads from "./metrics-leads";
import MetricsWallet from "./metrics-wallet";
import MetricsReps from "./metrics-reps";
import MetricsChurn from "./metrics-churn";
import MetricsAnalytics from "./metrics-analytics";
import MetricsTasks from "./metrics-tasks";
import MetricsRevenue from "./metrics-revenue";
import MetricsQuota from "./metrics-quota";
import MetricsSupport from "./metrics-support";
import MetricsChecks from "./metrics-checks";
import MetricsAdoption from "./metrics-adoption";
import MetricsCallouts from "./metrics-callouts";
import MetricsPortfolio from "./metrics-portfolio";
import MetricsCapacity from "./metrics-capacity";

const views = {
  "metrics-overview": MetricsOverview,
  "metrics-renewals": MetricsRenewals,
  "metrics-leads": MetricsLeads,
  "metrics-wallet": MetricsWallet,
  "metrics-reps": MetricsReps,
  "metrics-churn": MetricsChurn,
  "metrics-analytics": MetricsAnalytics,
  "metrics-tasks": MetricsTasks,
  "metrics-revenue": MetricsRevenue,
  "metrics-quota": MetricsQuota,
  "metrics-support": MetricsSupport,
  "metrics-checks": MetricsChecks,
  "metrics-adoption": MetricsAdoption,
  "metrics-callouts": MetricsCallouts,
  "metrics-portfolio": MetricsPortfolio,
  "metrics-capacity": MetricsCapacity,
} satisfies Record<MetricModule, ComponentType<BlockProps>>;

export default function StatsBlock({ block }: BlockProps) {
  const name = metricsModule(block);
  if (!name) throw new Error("Unknown metric block " + block.id);
  const View = views[name];
  return (
    <div className="reui-reference min-w-0" data-metric={block.id}>
      <View key={block.id} block={block} />
    </div>
  );
}
