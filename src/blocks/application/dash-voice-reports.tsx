import { useId, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DashboardDialog } from "./dash-shared";
import { exportDashboard } from "./dash-shared-csv";
import {
  callReport,
  displayMetric,
  measure,
  metricUnit,
  type analyzeCalls,
  type CallFilters,
  type Metric,
} from "./dash-voice-model";

export type VoiceReport = { name: string; filters: CallFilters; metric: Metric };
export type VoiceDialog = { kind: "add" | "details"; trigger: HTMLElement };

export function ReportDialog({
  panel,
  filters,
  metric,
  reports,
  buckets,
  save,
  close,
}: {
  panel: VoiceDialog;
  filters: CallFilters;
  metric: Metric;
  reports: VoiceReport[];
  buckets: ReturnType<typeof analyzeCalls>["buckets"];
  save: (report: VoiceReport) => void;
  close: () => void;
}) {
  const field = useId();
  const [name, setName] = useState(metric + " · " + filters.period);
  const duplicate = reports.some(
    (report) => report.name.toLowerCase() === name.trim().toLowerCase(),
  );
  const adding = panel.kind === "add";
  return (
    <DashboardDialog
      title={adding ? "Add report" : "Call details"}
      description={
        adding
          ? "Save this view for this session. The data is local."
          : "Times are in UTC. Download the current results for all six metrics."
      }
      returnTo={panel.trigger}
      onClose={close}
    >
      <p className="min-w-0 text-sm wrap-anywhere">
        {[filters.period, filters.interval, filters.scope, filters.hours, filters.days].join(" · ")}
      </p>
      {adding ? (
        <form
          className="grid min-w-0 gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim() && !duplicate) save({ name: name.trim(), filters, metric });
          }}
        >
          <Field>
            <FieldLabel htmlFor={field}>Report name</FieldLabel>
            <Input
              id={field}
              value={name}
              required
              maxLength={64}
              aria-invalid={duplicate}
              onChange={(event) => setName(event.target.value)}
            />
            {duplicate && (
              <p role="alert" className="text-xs text-destructive">
                Use a different report name.
              </p>
            )}
          </Field>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" type="button" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={!name.trim() || duplicate}>
              Save report
            </Button>
          </div>
        </form>
      ) : (
        <>
          <dl
            aria-label={metric + " breakdown"}
            className="max-h-72 overflow-y-auto rounded-lg border px-3"
          >
            {buckets.map(({ start, label, total }) => (
              <div
                key={start}
                className="flex items-center justify-between gap-2 border-b py-2 text-sm last:border-b-0"
              >
                <dt>{label}</dt>
                <dd className="text-right font-medium tabular-nums">
                  {displayMetric(measure(total, metric), metric)} {metricUnit(metric)}
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={close}>
              Done
            </Button>
            <Button onClick={() => exportDashboard("voice-calls", callReport(buckets))}>
              <Download />
              Download CSV
            </Button>
          </div>
        </>
      )}
    </DashboardDialog>
  );
}
