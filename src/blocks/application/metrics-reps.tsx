// ReUI c-frame-1, c-badge-1 and c-progress-1. Use the shared tile menu,
// quarterly fixture and local calendar controls for all drill-down actions.
import { useId, useState } from "react";
import { CircleCheck, Download, TrendingDown, TrendingUp } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameFooter,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { Choice } from "../data/grid-advanced-shared";
import { DashboardDialog } from "./dash-shared";
import { exportDashboard } from "./dash-shared-csv";
import { MetricActions, RestoreMetric } from "./metrics-overview-actions";
import type { MetricPreferences } from "./metrics-overview-model";
import {
  callTimes,
  performance,
  quarters,
  salesActivity,
  salesIndicators,
  scheduleIssue,
  type FollowUp,
  type Quarter,
} from "./metrics-reps-model";
import { Choice as FieldChoice, DateChoice } from "./wizard-billing-fields";

type Panel = { action: "schedule" | "report"; anchor: HTMLElement };

function ScheduleCall({
  quarter,
  booked,
  anchor,
  close,
  add,
}: {
  quarter: Quarter;
  booked: FollowUp[];
  anchor: HTMLElement;
  close: () => void;
  add: (entry: FollowUp) => void;
}) {
  const id = useId();
  const [entry, setEntry] = useState<FollowUp>({
    day: performance[quarter].start,
    time: "10:00",
    topic: "Pipeline review",
  });
  const issue = scheduleIssue(quarter, entry, booked);
  return (
    <DashboardDialog
      title="Schedule follow-up"
      description={quarter + " · This adds a local activity without sending invitations."}
      returnTo={anchor}
      onClose={close}
    >
      <form
        className="grid min-w-0 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!issue) {
            add({ ...entry, topic: entry.topic.trim() });
            close();
          }
        }}
      >
        <Field>
          <FieldLabel htmlFor={id}>Topic</FieldLabel>
          <Input
            id={id}
            maxLength={64}
            value={entry.topic}
            onChange={(event) => setEntry({ ...entry, topic: event.currentTarget.value })}
          />
        </Field>
        <DateChoice
          label="Follow-up date"
          value={entry.day}
          change={(day) => setEntry({ ...entry, day })}
        />
        <FieldChoice
          label="Time"
          options={callTimes}
          value={entry.time}
          change={(time) => setEntry({ ...entry, time })}
        />
        {issue && <FieldError>{issue}</FieldError>}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button disabled={!!issue} type="submit">
            Add follow-up
          </Button>
        </DialogFooter>
      </form>
    </DashboardDialog>
  );
}

function Activity({ items }: { items: ReturnType<typeof salesActivity> }) {
  return (
    <ul aria-label="Recent Activity" className="mt-2.5 grid gap-2">
      {items.map((item, index) => (
        <li key={item.when + "-" + index} className="flex min-w-0 items-center gap-2 text-xs">
          <CircleCheck
            className={cn("size-3.5 shrink-0", item.positive ? "text-success" : "text-destructive")}
          />
          <span className="min-w-0 wrap-anywhere">{item.text}</span>
          <Badge className="ms-auto" variant={item.recent ? "info-light" : "success-light"}>
            {item.when}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

export default function RepPerformance({ block }: BlockProps) {
  const [settings, setSettings] = useState<MetricPreferences>({ name: "Staff Performance" });
  const [quarter, setQuarter] = useState<Quarter>("Q3 - 2024");
  const [bookings, setBookings] = useState<Partial<Record<Quarter, FollowUp[]>>>({});
  const [panel, setPanel] = useState<Panel | null>(null);
  const close = () => setPanel(null);
  const report = performance[quarter];
  const rows = salesIndicators(report);
  const booked = bookings[quarter] ?? [];
  const activity = salesActivity(report, booked);
  const summary =
    quarter +
    "\n" +
    rows.map((row) => row.name + " · " + row.value).join("\n") +
    "\nPipeline Progress · " +
    report.pipeline +
    "%";
  const exportReport = () =>
    exportDashboard("sales-" + quarter.toLowerCase().replaceAll(" ", ""), [
      ...rows.map((row) => ({
        period: quarter,
        metric: row.name,
        value: row.value,
        change: row.trend + "%",
      })),
      { period: quarter, metric: "Pipeline Progress", value: report.pipeline + "%", change: "" },
      ...booked.map((entry) => ({
        period: quarter,
        metric: entry.topic,
        value: entry.day + " " + entry.time,
        change: "",
      })),
    ]);
  return (
    <section
      aria-label={block.name}
      className="reui-reference mx-auto p-10 max-[380px]:px-4 lg:p-20"
    >
      {settings.removed ? (
        <div className="mx-auto max-w-md">
          <RestoreMetric settings={settings} onChange={setSettings} />
        </div>
      ) : (
        <Frame className="mx-auto w-full max-w-md">
          <FramePanel>
            <header className="flex min-w-0 items-start justify-between gap-2 max-[380px]:flex-wrap">
              <div className="min-w-0">
                <FrameTitle className="text-base wrap-anywhere">{settings.name}</FrameTitle>
                <FrameDescription className="text-xs">Sales Manager</FrameDescription>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Choice
                  label="Sales quarter"
                  value={quarter}
                  onChange={(value) => setQuarter(value as Quarter)}
                  options={[...quarters]}
                  className="w-28"
                />
                <MetricActions
                  settings={settings}
                  onChange={setSettings}
                  outlined
                  value={report.pipeline}
                  unit="%"
                  subject="Pipeline Progress"
                  summary={summary}
                />
              </div>
            </header>
            <dl className="mt-6 grid grid-cols-3 gap-2">
              {rows.map((row) => {
                const Trend = row.trend > 0 ? TrendingUp : TrendingDown;
                return (
                  <div key={row.name} className="flex min-w-0 flex-col">
                    <dt className="text-xs font-medium text-muted-foreground max-[380px]:text-[11px]">
                      {row.name}
                    </dt>
                    <dd className="order-first text-xl font-bold max-[380px]:text-lg">
                      {row.value}
                    </dd>
                    {settings.showTrend !== false && (
                      <dd
                        className={cn(
                          "mt-1 flex items-center gap-0.5 text-xs font-semibold",
                          row.trend > 0 ? "text-success" : "text-destructive",
                        )}
                      >
                        <Trend className="size-3" />
                        {row.trend > 0 ? "+" : ""}
                        {row.trend}%
                      </dd>
                    )}
                  </div>
                );
              })}
            </dl>
            <Separator className="my-5" />
            <div className="flex items-center justify-between gap-2 text-sm font-medium">
              Pipeline Progress <span className="text-xs font-semibold">{report.pipeline}%</span>
            </div>
            <Progress
              className="mt-2.5 h-2.5"
              value={report.pipeline}
              aria-label="Pipeline Progress"
            />
            <Separator className="my-5" />
            <h2 className="text-sm font-medium">Recent Activity</h2>
            <Activity items={activity.slice(0, 3)} />
          </FramePanel>
          <FrameFooter className="grid grid-cols-2 gap-3 p-2">
            <Button
              type="button"
              variant="outline"
              onClick={(event) => setPanel({ action: "schedule", anchor: event.currentTarget })}
            >
              Schedule
            </Button>
            <Button
              type="button"
              onClick={(event) => setPanel({ action: "report", anchor: event.currentTarget })}
            >
              Full Report
            </Button>
          </FrameFooter>
        </Frame>
      )}
      {panel?.action === "schedule" && (
        <ScheduleCall
          quarter={quarter}
          booked={booked}
          anchor={panel.anchor}
          close={close}
          add={(entry) => setBookings({ ...bookings, [quarter]: [entry, ...booked] })}
        />
      )}
      {panel?.action === "report" && (
        <DashboardDialog
          title="Full Report"
          description={settings.name + " · " + quarter}
          returnTo={panel.anchor}
          onClose={close}
        >
          <dl className="grid gap-2 text-sm">
            {rows.map((row) => (
              <div key={row.name} className="flex flex-wrap justify-between gap-1">
                <dt>{row.name}</dt>
                <dd>
                  {row.value} · {row.trend > 0 ? "+" : ""}
                  {row.trend}%
                </dd>
              </div>
            ))}
            <div className="flex justify-between">
              <dt>Pipeline Progress</dt>
              <dd>{report.pipeline}%</dd>
            </div>
          </dl>
          <Separator />
          <div>
            <h3 className="text-sm font-medium">Recent Activity</h3>
            <Activity items={activity} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              Done
            </Button>
            <Button type="button" onClick={exportReport}>
              <Download />
              Export CSV
            </Button>
          </DialogFooter>
        </DashboardDialog>
      )}
    </section>
  );
}
