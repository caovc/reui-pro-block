// ReUI free c-frame-1 and c-icon-tile-1, MIT (c) Keenthemes.
// The elevated IconTile and the shared gauge sit inside one divided FramePanel.
import { Bell, Download, Eye, Landmark, Package, Pin, PinOff, ReceiptText } from "lucide-react";
import { useState } from "react";
import { Frame, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import type { BlockProps } from "@/data/types";
import { DashboardDialog } from "./dash-shared";
import { exportDashboard } from "./dash-shared-csv";
import { MetricGauge } from "./metrics-gauge";
import { MetricMenu } from "./metrics-gauge-menu";
import { compactUsd, fill } from "./metrics-gauge-model";
import { MetricAlert } from "./metrics-overview-actions";
import { matchesRule, type MetricRule } from "./metrics-overview-model";

const metrics = [
  {
    name: "Invoices Collected",
    detail: "October billing run",
    icon: ReceiptText,
    value: 608,
    total: 691,
    unit: "invoices",
    color: "text-emerald-500",
    filename: "invoices-collected",
  },
  {
    name: "Stock Replenished",
    detail: "Across 4 warehouses",
    icon: Package,
    value: 7420,
    total: 12300,
    unit: "units",
    color: "text-violet-500",
    filename: "stock-replenished",
  },
  {
    name: "Budget Utilized",
    detail: "Q4 operating budget",
    icon: Landmark,
    value: 1430000,
    total: 2600000,
    unit: "USD",
    color: "text-amber-500",
    filename: "budget-utilized",
  },
];
type Metric = (typeof metrics)[number];
type Panel = { type: "details" | "alert"; anchor: HTMLElement | null };

function CapacityCell({
  metric,
  pinned,
  toggle,
}: {
  metric: Metric;
  pinned: boolean;
  toggle: () => void;
}) {
  const { name, detail, icon: Icon, value, total, unit, color, filename } = metric;
  const percent = fill(metric);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [rule, setRule] = useState<MetricRule>();
  const close = () => setPanel(null);
  const money = unit === "USD";
  const short = (n: number) => (money ? compactUsd.format(n) : n.toLocaleString("en-US"));
  const full = (n: number) => (money ? "$" + n.toLocaleString("en-US") : short(n) + " " + unit);
  const remaining = Math.max(0, total - value);
  const rows = [
    ["Current", full(value)],
    ["Total", full(total)],
    ["Remaining", full(remaining)],
    ["Used", percent + "%"],
  ];
  return (
    <article aria-label={name} className="min-w-0 p-5">
      <header className="flex items-center gap-3">
        <IconTile variant="elevated" aria-hidden>
          <Icon />
        </IconTile>
        <div className="min-w-0 flex-1 space-y-0.5">
          <h2 className="flex items-center gap-1 font-medium">
            {name}
            {pinned && <Pin aria-label="Pinned" className="size-3 shrink-0" />}
          </h2>
          <p className="text-xs text-muted-foreground">{detail}</p>
        </div>
        <MetricMenu
          label={name + " actions"}
          heading={name}
          className="-me-1.5 size-7"
          items={[
            {
              name: "View Details",
              icon: Eye,
              dialog: true,
              run: (anchor) => setPanel({ type: "details", anchor }),
            },
            {
              name: "Set Alert",
              icon: Bell,
              dialog: true,
              run: (anchor) => setPanel({ type: "alert", anchor }),
            },
            {
              name: pinned ? "Unpin from Dashboard" : "Pin to Dashboard",
              icon: pinned ? PinOff : Pin,
              separator: true,
              run: toggle,
            },
            {
              name: "Export Data",
              icon: Download,
              run: () =>
                exportDashboard(filename, [
                  {
                    Metric: name,
                    Value: value,
                    Total: total,
                    Unit: unit,
                    Remaining: remaining,
                    Percent: percent,
                  },
                ]),
            },
          ]}
        />
      </header>
      <div className="mt-6 mb-3 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <div className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-2xl font-semibold tabular-nums">{short(value)}</span>
          <span className="text-muted-foreground">
            of {short(total)}
            {!money && " " + unit}
          </span>
        </div>
        <span className="font-medium tabular-nums">{percent}%</span>
      </div>
      <MetricGauge label={name + " usage"} measure={metric} kind="capacity" color={color} />
      <div role="status" className="mt-3 space-y-1 text-xs text-muted-foreground empty:hidden">
        {pinned && <p className="sr-only">Pinned to dashboard</p>}
        {rule && (
          <p>
            {matchesRule(percent, rule) ? "Alert triggered" : "Watching"} · {rule.direction}{" "}
            {rule.threshold}%
          </p>
        )}
      </div>
      {panel?.type === "details" && (
        <DashboardDialog
          title={name + " details"}
          description={detail}
          returnTo={panel.anchor}
          onClose={close}
        >
          <dl className="divide-y text-sm">
            {rows.map(([key, amount]) => (
              <div key={key} className="flex flex-wrap justify-between gap-2 py-2">
                <dt className="text-muted-foreground">{key}</dt>
                <dd className="font-medium tabular-nums">{amount}</dd>
              </div>
            ))}
          </dl>
        </DashboardDialog>
      )}
      {panel?.type === "alert" && (
        <MetricAlert
          title="Set Alert"
          name={name}
          value={percent}
          unit="%"
          max={100}
          precision={0}
          rule={rule}
          returnTo={panel.anchor}
          onChange={setRule}
          onClose={close}
        />
      )}
    </article>
  );
}

export default function CapacityUsage({ block }: BlockProps) {
  const [pinned, setPinned] = useState<string[]>([]);
  const ordered = [...metrics].sort(
    (left, right) => Number(pinned.includes(right.name)) - Number(pinned.includes(left.name)),
  );
  return (
    <section
      aria-label={block.name}
      className="reui-reference w-full min-w-0 p-10 text-sm max-[360px]:px-4 lg:p-20"
    >
      <Frame className="mx-auto w-full max-w-5xl">
        <FramePanel className="grid min-w-0 grid-cols-1 divide-y p-0 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          {ordered.map((metric) => (
            <CapacityCell
              key={metric.name}
              metric={metric}
              pinned={pinned.includes(metric.name)}
              toggle={() =>
                setPinned((current) =>
                  current.includes(metric.name)
                    ? current.filter((value) => value !== metric.name)
                    : [...current, metric.name],
                )
              }
            />
          ))}
        </FramePanel>
      </Frame>
    </section>
  );
}
