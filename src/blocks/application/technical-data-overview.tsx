import { type ReactNode } from "react";
import { KeyRound } from "lucide-react";
import { BarChart, XAxis, YAxis, Bar } from "recharts";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameHeader, FrameTitle, FramePanel, FrameFooter } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { strataOwner } from "@/templates/workflow/strata-domain";
import { strataSourcesMetrics } from "@/templates/workflow/strata-sources-model";
import {
  type Connection,
  type Connections,
  utc,
  nextSync,
  authorization,
} from "./technical-data-model";

const outcomes = ["Succeeded", "Slow", "Failed"] as const;
const tones = {
  Succeeded: "var(--success)",
  Slow: "var(--warning)",
  Failed: "var(--destructive)",
};

export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[minmax(5.5rem,33%)_1fr] gap-x-3 gap-y-2 text-sm">
      {items.map(([key, value]) => (
        <div key={key} className="contents">
          <dt className="text-muted-foreground">{key}</dt>
          <dd className="min-w-0 wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Overview({
  source,
  ledger,
  rotate,
  showDatasets,
}: {
  source: Connection;
  ledger: Connections;
  rotate: () => void;
  showDatasets: () => void;
}) {
  const runs = ledger.runs
    .filter((run) => run.sourceId === source.id)
    .reverse()
    .sort((a, b) => b.atMs - a.atMs);
  const metrics = strataSourcesMetrics({ ...ledger, sources: [source], runs });
  const series = metrics.hours.map((hour) => ({
    label: hour.label,
    Succeeded: hour.counts[0],
    Slow: hour.counts[1],
    Failed: hour.counts[2],
  }));
  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <Frame spacing="sm">
        <FrameHeader className="gap-2">
          <FrameTitle>Last 24 Hours</FrameTitle>
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            {outcomes.map((outcome) => (
              <span key={outcome} className="flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ backgroundColor: tones[outcome] }} />
                {outcome}
              </span>
            ))}
          </div>
        </FrameHeader>
        <FramePanel className="px-1">
          <ChartContainer
            aria-label="Sync runs by hour"
            className="h-36 w-full"
            config={{
              Succeeded: { color: tones.Succeeded },
              Slow: { color: tones.Slow },
              Failed: { color: tones.Failed },
            }}
          >
            <BarChart data={series} margin={{ right: 8, top: 4 }}>
              <XAxis dataKey="label" axisLine={false} tickLine={false} minTickGap={16} />
              <YAxis allowDecimals={false} width={24} axisLine={false} tickLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              {outcomes.map((name) => (
                <Bar
                  key={name}
                  stackId="status"
                  dataKey={name}
                  fill={tones[name]}
                  isAnimationActive={false}
                />
              ))}
            </BarChart>
          </ChartContainer>
        </FramePanel>
        <FrameFooter className="text-xs text-muted-foreground">
          {metrics.totalRuns} runs · {metrics.rows.toLocaleString("en-US")} rows synced
        </FrameFooter>
      </Frame>
      <section className="grid gap-2">
        <h4 className="text-sm font-medium">Sync</h4>
        <Facts
          items={[
            ["Frequency", source.cadence],
            ["Last attempt", runs.length ? utc(source.lastAttemptMs) : "No runs yet"],
            ["Next sync", nextSync(source)],
            [
              "Datasets",
              <Button
                key="linked"
                type="button"
                variant="link"
                className="h-auto px-0"
                onClick={showDatasets}
              >
                {metrics.linked} of {metrics.totalDatasets} linked
              </Button>,
            ],
          ]}
        />
      </section>
      <section className="grid gap-2">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-medium">Connection</h4>
          <Button type="button" size="sm" variant="outline" onClick={rotate}>
            <KeyRound /> Rotate
          </Button>
        </div>
        <Facts
          items={[
            [
              "Endpoint",
              <code key="endpoint" className="text-xs">
                {source.endpoint}
              </code>,
            ],
            ["Environment", source.environment],
            [
              authorization(source),
              <code key="credential" className="text-xs">
                ••••{(4187 + (source.rotation ?? 0)).toString().slice(-4)}
              </code>,
            ],
            ["Owner", strataOwner(source.ownerId)?.name],
            ["Failure alerts", source.alertOnFailure === false ? "Off" : "On"],
          ]}
        />
      </section>
      <section className="grid min-w-0 gap-2">
        <h4 className="text-sm font-medium">Recent Runs</h4>
        <ul className="divide-y text-sm">
          {runs.slice(0, 8).map((run) => (
            <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2" key={run.id}>
              <span className="text-xs tabular-nums">{utc(run.atMs)}</span>
              <Badge
                variant={
                  run.outcome === "Failed"
                    ? "destructive-light"
                    : run.outcome === "Slow"
                      ? "warning-light"
                      : "success-light"
                }
              >
                {run.outcome}
              </Badge>
              <span className="ml-auto tabular-nums">{run.rows.toLocaleString("en-US")} rows</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
