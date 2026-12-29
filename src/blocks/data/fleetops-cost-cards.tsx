import {
  Bell,
  ChartNoAxesCombined,
  CircleDollarSign,
  Coins,
  Database,
  Download,
  Ellipsis,
  Eye,
  Trash2,
  TrendingDown,
  TrendingUp,
  Undo2,
} from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { MetricMenu } from "../application/metrics-gauge-menu";
import { MetricAlert } from "../application/metrics-overview-actions";
import { matchesRule, type MetricRule } from "../application/metrics-overview-model";
import { exportDashboard } from "../application/dash-shared-csv";
import { DashboardDialog } from "../application/dash-shared";
import { RecordDetails } from "./ops-record";
import { shortDollars, spendPace, costSubset, type CostRecord } from "./fleetops-cost-model";

export function CostCards({ period, records }: { period: string; records: CostRecord[] }) {
  const [rules, setRules] = useState<Record<string, MetricRule | undefined>>({});
  const [hidden, setHidden] = useState<string[]>([]);
  const [dialog, setDialog] = useState<{
    index: number;
    detail: boolean;
    anchor: HTMLElement | null;
  } | null>(null);
  const totals = spendPace(period);
  const alerts = costSubset(records, "Budget Events");
  const over = alerts.filter((record) => record.state === "Over Budget").length;
  const cards = [
    {
      name: "Monthly Spend",
      label: period === "Last 30 Days" ? "Monthly Spend" : "Total Spend",
      icon: CircleDollarSign,
      value: totals.spend,
      text: shortDollars(totals.spend, 0),
      unit: "USD",
      delta: "8.4%",
      note: totals.percent + "% of the cap",
      report:
        "Total spend across five active routes. This excludes double counting of prompt and policy costs.",
    },
    {
      name: "Token Volume",
      label: "Token Volume",
      icon: Database,
      value: totals.millions,
      text: (totals.millions / 1000).toFixed(1) + "B",
      unit: "million tokens",
      delta: "11.2%",
      note: "1.8M requests today",
      report: "Input, output and cached tokens across all active routes.",
    },
    {
      name: "Budget Events",
      label: "Budget Events",
      icon: ChartNoAxesCombined,
      value: alerts.length,
      text: String(alerts.length),
      unit: "events",
      delta: "2 new",
      note: over + " need owner action",
      report:
        "Any entry at or above 80% of its allocation is flagged. Overages require owner review.",
    },
    {
      name: "Unit Cost",
      label: "Unit Cost",
      icon: Coins,
      value: Number(totals.unit.toFixed(2)),
      text: "$" + totals.unit.toFixed(2) + "/1M",
      unit: "USD per 1M",
      delta: "5.2%",
      note: "$" + (totals.unit / 0.948).toFixed(2) + " last period",
      report: "Weighted average of spend per million tokens over all active routes.",
    },
  ];
  const current = dialog ? cards[dialog.index] : undefined;
  return (
    <>
      <section
        aria-label="Budget summary"
        className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {cards.map(({ name, label, icon: Icon, value, text, unit, delta, note }, index) => {
          const rule = rules[name];
          const Trend = index === 3 ? TrendingDown : TrendingUp;
          if (hidden.includes(name)) return null;
          return (
            <Frame key={name} dense className="min-w-0">
              <FramePanel className="space-y-3">
                <div className="flex items-center gap-2">
                  <IconTile variant="frame" size="sm">
                    <Icon />
                  </IconTile>
                  <p className="text-sm font-medium">{label}</p>
                  <MetricMenu
                    label={label + " actions"}
                    className="ms-auto"
                    triggerIcon={Ellipsis}
                    items={[
                      {
                        name: "View Report",
                        icon: Eye,
                        dialog: true,
                        run: (anchor) => setDialog({ index, anchor, detail: true }),
                      },
                      {
                        name: rule ? "Edit Alert" : "Add Alert",
                        icon: Bell,
                        dialog: true,
                        run: (anchor) => setDialog({ index, anchor, detail: false }),
                      },
                      {
                        name: "Export CSV",
                        icon: Download,
                        run: () =>
                          exportDashboard("cost-metric", [
                            {
                              Metric: label,
                              Period: period,
                              Value: value,
                              Unit: unit,
                              Notes: note,
                            },
                          ]),
                      },
                      {
                        name: "Remove",
                        icon: Trash2,
                        separator: true,
                        destructive: true,
                        run: () => setHidden([...hidden, name]),
                      },
                    ]}
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-2xl font-semibold tracking-tight">{text}</strong>
                    <Badge
                      size="sm"
                      variant={
                        index === 0
                          ? "warning-light"
                          : index === 2
                            ? "destructive-light"
                            : "success-light"
                      }
                    >
                      <Trend />
                      {delta}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{note}</p>
                  {rule && (
                    <Badge variant={matchesRule(value, rule) ? "warning-light" : "secondary"}>
                      <Bell />
                      {matchesRule(value, rule) ? "Threshold reached" : "Alert set"}
                    </Badge>
                  )}
                </div>
              </FramePanel>
            </Frame>
          );
        })}
      </section>
      {hidden.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {hidden.map((name) => (
            <Button
              key={name}
              size="sm"
              variant="outline"
              onClick={() => setHidden(hidden.filter((label) => label !== name))}
            >
              <Undo2 /> Restore {name}
            </Button>
          ))}
        </div>
      )}
      {dialog &&
        current &&
        (dialog.detail ? (
          <DashboardDialog
            title={current.label + " report"}
            description={current.report}
            onClose={() => setDialog(null)}
            returnTo={dialog.anchor}
          >
            <RecordDetails
              items={[
                ["Range", period],
                ["Current", current.text],
                ["Comparison", current.note],
                [
                  "Alert",
                  rules[current.name]
                    ? rules[current.name]?.direction +
                      " " +
                      rules[current.name]?.threshold +
                      " " +
                      current.unit
                    : "No alert",
                ],
              ]}
            />
          </DashboardDialog>
        ) : (
          <MetricAlert
            title={(rules[current.name] ? "Edit" : "Add") + " Alert"}
            name={current.label}
            unit={current.unit}
            value={current.value}
            rule={rules[current.name]}
            precision={dialog.index === 3 ? 2 : 0}
            returnTo={dialog.anchor}
            onChange={(next) => setRules({ ...rules, [current.name]: next })}
            onClose={() => setDialog(null)}
          />
        ))}
    </>
  );
}
