import { useState } from "react";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { BlockProps } from "@/data/types";
import { DashboardDialog } from "./dash-shared";
import { fill } from "./metrics-gauge-model";
import { callValue, monthlyCalls, services, summarizeUsage, unitRate } from "./metrics-quota-model";

const usage = summarizeUsage(services, monthlyCalls);
const percent = fill({ value: usage.used, total: monthlyCalls });

export default function ApiQuota({ block }: BlockProps) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const close = () => setAnchor(null);
  return (
    <section aria-label={block.name} className="p-4 min-[384px]:p-10 md:p-20">
      <Frame className="mx-auto max-w-md">
        <FramePanel className="space-y-6">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">API Call Quota</h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={(event) => setAnchor(event.currentTarget)}
              aria-haspopup="dialog"
            >
              View API usage
            </Button>
          </header>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                Used calls: <span className="font-semibold text-foreground">{usage.used}</span>
              </p>
              <span className="font-semibold">{usage.value}</span>
            </div>
            <Progress
              className="h-2"
              value={percent}
              aria-label="API calls used"
              aria-valuetext={usage.used + " of " + monthlyCalls + " calls"}
            />
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                {usage.free} free calls left
              </span>
              <span className="text-xs text-muted-foreground">of {monthlyCalls} monthly quota</span>
            </div>
          </div>
          <footer className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-lg border border-dashed p-2 text-sm">
            <span className="text-muted-foreground">Quota renews on</span>
            <time dateTime="2027-01-01" className="font-medium">
              January 1, 2027
            </time>
          </footer>
        </FramePanel>
      </Frame>
      {anchor && (
        <DashboardDialog
          title="API usage"
          description={
            "December 2026 sample at $" + unitRate + " per call before the monthly credit."
          }
          returnTo={anchor}
          onClose={close}
        >
          <Table aria-label="Usage by service" className="text-sm tabular-nums">
            <TableHeader>
              <TableRow>
                <TableHead>Service</TableHead>
                <TableHead className="text-right">Calls</TableHead>
                <TableHead className="text-right">Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {services.map(({ name, calls }) => (
                <TableRow key={name}>
                  <TableCell className="font-medium">{name}</TableCell>
                  <TableCell className="text-right">{calls}</TableCell>
                  <TableCell className="text-right">{callValue(calls)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <dl className="space-y-2 text-sm tabular-nums">
            <div className="flex justify-between gap-2">
              <dt>Usage value</dt>
              <dd>{usage.value}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Monthly credit</dt>
              <dd>−{usage.credit}</dd>
            </div>
            <div className="flex justify-between gap-2 border-t pt-2 font-semibold">
              <dt>Amount due</dt>
              <dd>{usage.due}</dd>
            </div>
          </dl>
          <DialogFooter>
            <Button type="button" onClick={close}>
              Done
            </Button>
          </DialogFooter>
        </DashboardDialog>
      )}
    </section>
  );
}
