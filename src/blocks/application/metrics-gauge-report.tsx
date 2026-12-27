// ReUI free c-frame-1. The local check history and cohort details extend its panel.
import { Bell, Download, Eye, History, RefreshCw, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Frame, FramePanel } from "@/components/reui/frame";
import type { BlockMeta } from "@/data/types";
import { DashboardDialog } from "./dash-shared";
import { exportDashboard } from "./dash-shared-csv";
import { MetricMenu } from "./metrics-gauge-menu";
import { fill, manualCheck, summarize, type Measure, type ReportRow } from "./metrics-gauge-model";
import { MetricAlert } from "./metrics-overview-actions";
import { matchesRule, type MetricRule } from "./metrics-overview-model";

type Panel = { type: "details" | "history" | "alerts"; anchor: HTMLButtonElement | null };
export function GaugeReport({
  block,
  title,
  subtitle,
  icon: Icon,
  sample,
  filename,
  unit,
  children,
}: {
  block: BlockMeta;
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  sample: ReportRow[];
  filename: string;
  unit: string;
  children: (measure: Measure, rows: ReportRow[]) => ReactNode;
}) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [history, setHistory] = useState([sample]);
  const [rule, setRule] = useState<MetricRule>();
  const rows = history[history.length - 1];
  const current = summarize(rows);
  const percent = fill(current);
  const open = (type: Panel["type"]) => (anchor: HTMLButtonElement | null) =>
    setPanel({ type, anchor });
  const close = () => setPanel(null);
  return (
    <section
      aria-label={block.name}
      className="reui-reference w-full min-w-0 p-10 text-sm max-[360px]:px-4 lg:p-20"
    >
      <Frame className="mx-auto w-full max-w-md">
        <FramePanel>
          <header className="mb-6 flex items-start justify-between gap-2">
            <div className="space-y-0.5">
              <h1 className={"flex items-center gap-2.5 font-semibold " + (Icon ? "min-h-7" : "")}>
                {Icon && <Icon className="size-5" />}
                {title}
              </h1>
              {subtitle && <p className="font-medium text-muted-foreground">{subtitle}</p>}
            </div>
            <MetricMenu
              label={title + " actions"}
              className="-me-1.5 size-7"
              contentClassName="w-48"
              items={[
                { name: "View Details", icon: Eye, dialog: true, run: open("details") },
                {
                  name: "Export Report",
                  icon: Download,
                  run: () =>
                    exportDashboard(
                      filename,
                      rows.map(({ name, value, total }) => ({
                        Group: name,
                        Value: value,
                        Total: total,
                        Percent: fill({ value, total }),
                      })),
                    ),
                },
                { name: "Configure Alerts", icon: Bell, dialog: true, run: open("alerts") },
                {
                  name: "Run Manual Check",
                  icon: RefreshCw,
                  separator: true,
                  run: () =>
                    setHistory((previous) => [
                      ...previous,
                      manualCheck(previous[previous.length - 1]),
                    ]),
                },
                { name: "View History", icon: History, dialog: true, run: open("history") },
              ]}
            />
          </header>
          {children(current, rows)}
          <div role="status" className="mt-3 space-y-1 text-xs text-muted-foreground empty:hidden">
            {history.length > 1 && <p>Local check {history.length - 1} complete.</p>}
            {rule && (
              <p>
                {matchesRule(percent, rule) ? "Alert triggered" : "Watching"} · {rule.direction}{" "}
                {rule.threshold}%
              </p>
            )}
          </div>
        </FramePanel>
      </Frame>
      {panel?.type === "alerts" && (
        <MetricAlert
          title="Configure Alerts"
          name={title}
          value={percent}
          unit="%"
          max={100}
          precision={0}
          rule={rule}
          returnTo={panel.anchor}
          onClose={close}
          onChange={setRule}
        />
      )}
      {panel?.type === "details" && (
        <DashboardDialog
          title={title + " details"}
          description={current.value + " of " + current.total + " " + unit + " · " + percent + "%"}
          onClose={close}
          returnTo={panel.anchor}
        >
          <dl className="divide-y text-sm">
            {rows.map((row) => (
              <div key={row.name} className="flex flex-wrap justify-between gap-1 py-2">
                <dt>{row.name}</dt>
                <dd className="tabular-nums">
                  {row.value}/{row.total} · {fill(row)}%
                </dd>
              </div>
            ))}
          </dl>
        </DashboardDialog>
      )}
      {panel?.type === "history" && (
        <DashboardDialog
          title={title + " history"}
          description="Local results, newest check first."
          onClose={close}
          returnTo={panel.anchor}
        >
          <ol className="divide-y text-sm">
            {history
              .map((batch, index) => {
                const result = summarize(batch);
                return (
                  <li key={index} className="flex flex-wrap justify-between gap-1 py-2">
                    <span>{index ? "Manual check " + index : "Initial report"}</span>
                    <span className="tabular-nums">
                      {result.value}/{result.total} · {fill(result)}%
                    </span>
                  </li>
                );
              })
              .reverse()}
          </ol>
        </DashboardDialog>
      )}
    </section>
  );
}
