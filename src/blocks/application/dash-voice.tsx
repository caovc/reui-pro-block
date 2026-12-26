// ReUI c-frame-1 and the existing c-chart-13/17 composition. The hourly
// call ledger drives the six metrics, the selected plot and the ranking.
import { useMemo, useState, type CSSProperties } from "react";
import { ArrowRight, CircleHelp, Headphones, X } from "lucide-react";
import { toast } from "sonner";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/template-progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";
import { Choice } from "../data/grid-advanced-shared";
import { ReuiTrend } from "../data/trend-foundation";
import { VoiceIntegrations } from "./dash-voice-integrations";
import { VoiceToolbar, type VoiceSettings } from "./dash-voice-menus";
import {
  analyzeCalls,
  callSample,
  defaultFilters,
  displayMetric,
  measure,
  metrics,
  metricUnit,
  type Metric,
} from "./dash-voice-model";
import { ReportDialog, type VoiceDialog, type VoiceReport } from "./dash-voice-reports";

type Analysis = ReturnType<typeof analyzeCalls>;
function Ranking({ ranked }: Pick<Analysis, "ranked">) {
  const [mode, setMode] = useState("Calls");
  const largest = ranked[0]?.total.calls ?? 1;
  return (
    <Frame className="min-w-0">
      <FrameHeader className="flex-row items-start justify-between gap-2 px-4 py-2 max-[350px]:px-2">
        <div className="min-w-0">
          <FrameTitle className="flex items-center gap-1">
            Most Called Agents
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="About agent ranking"
                    className="size-4 text-muted-foreground"
                  >
                    <CircleHelp />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  Ranked by filtered calls. Share uses the total within the selected scope.
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </FrameTitle>
          <FrameDescription className="text-xs">Call volume by agent</FrameDescription>
        </div>
        <Choice
          label="Agent metric"
          value={mode}
          onChange={setMode}
          options={["Calls", "Share"]}
          className="w-28 max-[350px]:w-20 max-[350px]:min-w-20"
        />
      </FrameHeader>
      <FramePanel className="min-w-0 p-4 max-[350px]:px-2">
        <ol aria-label="Agent ranking" className="grid min-w-0 gap-3">
          {ranked.map(({ name, total, color, share }) => (
            <li
              key={name}
              className="flex min-w-0 items-center gap-2 text-xs font-medium"
              style={{ "--agent-color": color } as CSSProperties}
            >
              <div className="relative flex h-8 min-w-0 flex-1 items-center">
                <Progress
                  aria-label={name + " call volume"}
                  max={largest}
                  value={total.calls}
                  className="absolute inset-0 gap-0 **:data-[slot=progress-track]:h-8 **:data-[slot=progress-indicator]:rounded-full **:data-[slot=progress-indicator]:bg-(--agent-color)/20"
                />
                <span className="relative flex min-w-0 items-center gap-2 px-3">
                  <span className="size-2 shrink-0 rounded-full bg-(--agent-color)" />
                  <span className="truncate">{name}</span>
                </span>
              </div>
              <span className="w-15 shrink-0 text-right tabular-nums text-(--agent-color) dark:brightness-150">
                {mode === "Calls"
                  ? displayMetric(total.calls, "Calls")
                  : (share * 100).toFixed(1) + "%"}
              </span>
            </li>
          ))}
        </ol>
      </FramePanel>
    </Frame>
  );
}

function CallChart({
  analysis,
  metric,
  select,
  config,
  details,
}: {
  analysis: Analysis;
  metric: Metric;
  select: (key: Metric) => void;
  config: VoiceSettings;
  details: (trigger: HTMLElement) => void;
}) {
  const data = analysis.buckets.map(({ label, total }) => ({
    name: label,
    value: measure(total, metric),
  }));
  const values = data.map(({ value }) => value);
  const format = (value: number) => displayMetric(value, metric);
  return (
    <Frame className="min-w-0 gap-0">
      <div
        role="group"
        aria-label="Call metrics"
        className="grid min-w-0 grid-cols-1 divide-y sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0"
      >
        {metrics.map((name) => (
          <Button
            key={name}
            variant="ghost"
            aria-pressed={name === metric}
            onClick={() => select(name)}
            className="relative h-18 min-w-0 flex-col items-start gap-1 rounded-none border-none px-4 font-normal aria-pressed:after:absolute aria-pressed:after:inset-x-4 aria-pressed:after:bottom-0 aria-pressed:after:h-0.5 aria-pressed:after:bg-foreground"
          >
            <span className={name === metric ? "text-xs" : "text-xs text-muted-foreground"}>
              {name}
            </span>
            <span className="font-semibold tabular-nums">
              {displayMetric(measure(analysis.total, name), name)}
              {metricUnit(name) && (
                <span className="pl-1 text-xs font-normal text-muted-foreground">
                  {metricUnit(name)}
                </span>
              )}
            </span>
          </Button>
        ))}
      </div>
      <FramePanel className="min-w-0 px-4 pb-3 pt-5">
        <div className="flex min-h-5 justify-end">
          {config.extent && values.length > 0 && (
            <div
              role="group"
              aria-label="Chart range"
              className="flex flex-wrap items-center justify-end gap-2 text-xs tabular-nums text-muted-foreground"
            >
              <span>
                Min{" "}
                <strong className="font-medium text-foreground">
                  {format(Math.min(...values))}
                </strong>
              </span>
              <span className="size-1 rounded-full bg-muted-foreground/40" />
              <span>
                Max{" "}
                <strong className="font-medium text-foreground">
                  {format(Math.max(...values))}
                </strong>
              </span>
            </div>
          )}
        </div>
        <div className="min-w-0 [&_.recharts-cartesian-grid_line]:[stroke-dasharray:3_3] [&_.recharts-area-curve]:stroke-1 [&_.recharts-line-curve]:stroke-1">
          <ReuiTrend
            label={metric + " over time"}
            data={data}
            series={[
              {
                key: "value",
                label: metric,
                color: "#2365ff",
                kind: config.fill ? "area" : "line",
                pattern: true,
                dots: data.length === 1,
                curve: config.smooth ? "natural" : "linear",
              },
            ]}
            hideYAxis
            height={420}
            format={format}
            valueFormat={(value) => format(value) + " " + metricUnit(metric)}
          />
        </div>
        <div className="flex justify-end pt-2">
          <Button variant="outline" onClick={(event) => details(event.currentTarget)}>
            View more <ArrowRight />
          </Button>
        </div>
      </FramePanel>
    </Frame>
  );
}

export default function VoiceDashboard({ block }: { block: BlockMeta }) {
  const [sample] = useState(callSample);
  const [filters, setFilters] = useState(defaultFilters);
  const [metric, setMetric] = useState<Metric>("Calls");
  const [config, setConfig] = useState<VoiceSettings>({ extent: true, fill: true, smooth: true });
  const [panel, setPanel] = useState<VoiceDialog | null>(null);
  const [reports, setReports] = useState<VoiceReport[]>([]);
  const analysis = useMemo(() => analyzeCalls(sample, filters), [sample, filters]);
  return (
    <section
      aria-label={block.name}
      className="reui-reference mx-auto flex min-w-0 max-w-[74rem] flex-col gap-3 p-3 sm:px-4 sm:py-6"
    >
      <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Headphones className="size-3.5 text-blue-600" /> Active Calls{" "}
          <span className="text-foreground">294</span>
        </span>
      </header>
      <VoiceToolbar
        filters={filters}
        change={(patch) => setFilters((state) => ({ ...state, ...patch }))}
        config={config}
        toggle={(key) => setConfig((state) => ({ ...state, [key]: !state[key] }))}
        onAdd={(trigger) => setPanel({ kind: "add", trigger })}
      />
      {!!reports.length && (
        <div role="group" aria-label="Saved reports" className="flex min-w-0 flex-wrap gap-2">
          {reports.map((report) => (
            <div
              key={report.name}
              className="flex max-w-full min-w-0 items-center rounded-md border"
            >
              <Button
                variant="ghost"
                size="sm"
                className="min-w-0 shrink"
                onClick={() => {
                  setFilters(report.filters);
                  setMetric(report.metric);
                }}
              >
                <span className="truncate">{report.name}</span>
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={"Remove " + report.name}
                onClick={() => setReports((list) => list.filter((item) => item !== report))}
              >
                <X />
              </Button>
            </div>
          ))}
        </div>
      )}
      <CallChart
        analysis={analysis}
        metric={metric}
        select={setMetric}
        config={config}
        details={(trigger) => setPanel({ kind: "details", trigger })}
      />
      <div className="grid min-w-0 grid-cols-1 gap-2 md:grid-cols-2 md:gap-1">
        <Ranking ranked={analysis.ranked} />
        <VoiceIntegrations />
      </div>
      {panel && (
        <ReportDialog
          panel={panel}
          filters={filters}
          metric={metric}
          reports={reports}
          buckets={analysis.buckets}
          close={() => setPanel(null)}
          save={(report) => {
            setReports((list) => [...list, report]);
            setPanel(null);
            toast.success("Saved locally in this tab");
          }}
        />
      )}
    </section>
  );
}
