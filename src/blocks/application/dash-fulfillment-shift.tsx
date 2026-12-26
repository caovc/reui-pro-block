import { CircleCheck, Download, TrendingDown, TrendingUp } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameFooter, FramePanel } from "@/components/reui/frame";
import { TimePicker } from "@/components/reui/time-picker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/template-progress";
import { Choice } from "../data/grid-advanced-shared";
import { exportDashboard } from "./dash-shared-csv";
import { shifts } from "./dash-fulfillment-data";

const eventTags = [
  { label: "Cleared", variant: "success-light", color: "text-success" },
  { label: "Review", variant: "focus-light", color: "text-info" },
  { label: "Watch", variant: "warning-light", color: "text-warning" },
] as const;

function Schedule() {
  const [open, setOpen] = useState(false);
  const [schedule, setSchedule] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setTime(schedule ?? "08:00");
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="min-w-0 flex-1">
          Schedule
          {schedule && <span className="truncate text-xs text-muted-foreground">{schedule}</span>}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader className="pe-6">
          <DialogTitle>Schedule shift report</DialogTitle>
          <DialogDescription>
            Set a daily report time for this preview. No emails or reminders will be sent.
          </DialogDescription>
        </DialogHeader>
        <Label htmlFor="shift-report-time">Report time</Label>
        <TimePicker
          id="shift-report-time"
          value={time}
          onValueChange={setTime}
          hourCycle={24}
          minuteStep={15}
        />
        <DialogFooter>
          {schedule && (
            <Button
              variant="ghost"
              onClick={() => {
                setSchedule(null);
                setOpen(false);
              }}
            >
              Remove
            </Button>
          )}
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button
            disabled={!time}
            onClick={() => {
              setSchedule(time);
              setOpen(false);
            }}
          >
            Save schedule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function ShiftPerformance() {
  const [period, setPeriod] = useState(shifts[0].label);
  const record = shifts.find((item) => item.label === period) ?? shifts[0];
  const stats = [
    ["Orders Cleared", record.orders.toLocaleString("en-US")],
    ["SLA Recovery", record.service.toFixed(1) + "%"],
    ["Risk Exposure", "$" + record.risk.toFixed(1) + "k"],
  ];
  const download = () =>
    exportDashboard("shift-performance", [
      {
        Period: record.label,
        "Orders cleared": record.orders,
        "SLA recovery (%)": record.service,
        "Risk exposure (USD)": Math.round(record.risk * 1000),
        "Pipeline (%)": record.progress,
        Cleared: record.events[0],
        Review: record.events[1],
        Watch: record.events[2],
      },
    ]);
  return (
    <Frame>
      <FramePanel className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Shift Performance</h2>
          <Choice
            label="Shift period"
            options={shifts.map((shift) => shift.label)}
            value={period}
            onChange={setPeriod}
            className="min-w-28"
          />
        </div>
        <dl className="grid grid-cols-3 gap-2 pt-1">
          {stats.map(([label, value], i) => {
            const Icon = i === 2 ? TrendingDown : TrendingUp;
            return (
              <div key={label} className="flex flex-col">
                <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
                <dd className="order-first text-base font-bold tabular-nums min-[360px]:text-xl">
                  {value}
                </dd>
                <dd className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <Icon className="size-3" />
                  {record.change[i]}
                </dd>
              </div>
            );
          })}
        </dl>
        <div className="space-y-2.5 border-y py-5">
          <div className="flex items-center justify-between font-medium">
            Pipeline Progress<span className="text-xs">{record.progress}%</span>
          </div>
          <Progress aria-label="Pipeline progress" value={record.progress} />
        </div>
        <div className="space-y-2.5">
          <h3 className="font-medium">Recent Activity</h3>
          <ul className="space-y-2 text-xs">
            {record.events.map((event, i) => (
              <li className="flex items-center gap-2" key={event}>
                <CircleCheck className={"size-3.5 shrink-0 " + eventTags[i].color} />
                {event}
                <Badge className="ms-auto" variant={eventTags[i].variant}>
                  {eventTags[i].label}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      </FramePanel>
      <FrameFooter className="flex-row gap-3 px-2 py-2">
        <Schedule />
        <Dialog>
          <DialogTrigger asChild>
            <Button className="flex-1">Full Report</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader className="pe-5">
              <DialogTitle>Shift performance report</DialogTitle>
              <DialogDescription>{period} · Fulfillment operations</DialogDescription>
            </DialogHeader>
            <dl className="divide-y">
              {stats.map(([name, value]) => (
                <div key={name} className="flex justify-between py-2">
                  <dt>{name}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
              <div className="flex justify-between py-2">
                <dt>Pipeline Progress</dt>
                <dd>{record.progress}%</dd>
              </div>
            </dl>
            <ul className="list-disc space-y-1 ps-4 text-sm text-muted-foreground">
              {record.events.map((event) => (
                <li key={event}>{event}</li>
              ))}
            </ul>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Done</Button>
              </DialogClose>
              <Button onClick={download}>
                <Download />
                Export report
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </FrameFooter>
    </Frame>
  );
}
