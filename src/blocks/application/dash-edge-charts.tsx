// ReUI free c-chart-1/3/4/13/16/17 adapters provide the bar, texture,
// hover, keyboard and sparkline behavior. Only the panel content is specific
// to the local sample.
import type { CSSProperties, ReactNode } from "react";
import { Badge } from "@/components/reui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/template-progress";
import { useIsMobile } from "@/hooks/use-mobile";
import { MiniTrend, DotBed } from "../data/sparkline-primitives";
import { ReuiTrend } from "../data/trend-foundation";
import { signals, vectors, nodes, lanes, type networkFlow } from "./dash-edge-model";

const colors = {
  Normal: "color-mix(in oklab, var(--muted-foreground) 22%, var(--card))",
  Warm: "#f39100",
  Critical: "#f7263a",
  Blocked: "#235dfa",
  Watched: "#7dd4ff",
};

export function SignalCards() {
  return (
    <section
      aria-label="Security metrics"
      className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {signals.map(({ title, caption, value, variant, note, change, data, color }) => (
        <Card key={title} className="relative min-w-0 gap-4">
          <DotBed className="text-muted-foreground/10 [mask-image:radial-gradient(ellipse,black,transparent_85%)]" />
          <CardHeader className="relative gap-0">
            <CardTitle className="text-sm font-semibold">{title}</CardTitle>
            <CardDescription className="text-xs">{caption}</CardDescription>
          </CardHeader>
          <CardContent className="relative flex min-w-0 items-end justify-between gap-2">
            <div className="grid min-w-0 gap-2">
              <strong className="text-2xl font-semibold tracking-tight">{value}</strong>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <Badge radius="full" variant={variant}>
                  {change}
                </Badge>
                {note}
              </div>
            </div>
            <div className="mr-1 w-[32%] max-w-[86px] shrink-0">
              <MiniTrend label={title + " trend"} values={[...data]} height={37} color={color} />
            </div>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}

function Legend({ names }: { names: (keyof typeof colors)[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
      {names.map((name) => (
        <span className="inline-flex items-center gap-1.5" key={name}>
          <span className="size-2 rounded-full" style={{ backgroundColor: colors[name] }} />
          {name}
        </span>
      ))}
    </div>
  );
}

function Panel({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card role="region" aria-label={title} className="min-w-0 gap-1">
      <CardHeader className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="grid min-w-0 gap-0">
          <CardTitle className="text-sm font-semibold">{title}</CardTitle>
          {typeof description === "string" ? (
            <CardDescription className="text-xs">{description}</CardDescription>
          ) : (
            description
          )}
        </div>
        {actions}
      </CardHeader>
      <CardContent className="flex min-w-0 grow flex-col justify-end [&_.recharts-cartesian-grid_line]:[stroke-dasharray:3_3] [&_.recharts-area-curve]:stroke-1">
        {children}
      </CardContent>
    </Card>
  );
}

export function ThreatVectors() {
  const narrow = useIsMobile();
  const width = narrow ? 9 : 24;
  return (
    <Panel
      title="Threat Vectors"
      description="Blocked Signals"
      actions={<Legend names={["Blocked", "Watched"]} />}
    >
      <ReuiTrend
        label="Blocked and watched signals"
        data={vectors}
        series={[
          {
            key: "blocked",
            label: "Blocked",
            kind: "bar",
            color: colors.Blocked,
            pattern: true,
            width,
          },
          { key: "watched", label: "Watched", kind: "bar", color: colors.Watched, width },
        ]}
        domain={[0, 8000]}
        height={216}
        hideYAxis
        hideXAxis
      />
      <div className="mr-[18px] mt-1 grid grid-cols-9 text-center text-[10px] text-muted-foreground max-[350px]:text-[9px]">
        {vectors.map(({ name }) => (
          <span key={name}>{name}</span>
        ))}
      </div>
    </Panel>
  );
}

export function NetworkPanel({ flow }: { flow: ReturnType<typeof networkFlow> }) {
  const positive = flow.change >= 0;
  const period = flow.hourly ? "Hourly" : "Daily";
  return (
    <Panel
      title="Network Flow"
      description={period + " API and webhooks"}
      actions={
        <Badge radius="full" variant={positive ? "success-light" : "destructive-light"}>
          {positive ? "+" : ""}
          {flow.change.toFixed(1)}% <span className="sr-only"> versus the previous period</span>
        </Badge>
      }
    >
      <ReuiTrend
        key={flow.rows[0].date + "-" + flow.rows.length}
        label={period + " network flow"}
        data={flow.rows}
        series={[
          {
            key: "api",
            label: "API",
            kind: "area",
            color: "#f39100",
            pattern: true,
            curve: "monotone",
          },
          {
            key: "webhooks",
            label: "Webhooks",
            kind: "area",
            color: "#00af82",
            pattern: true,
            curve: "monotone",
          },
        ]}
        domain={[0, "auto"]}
        hideYAxis
        height={238}
      />
    </Panel>
  );
}

export function ClusterLoad() {
  const narrow = useIsMobile();
  return (
    <Panel
      title="Cluster Load"
      description={<Legend names={["Normal", "Warm", "Critical"]} />}
      actions={
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary" radius="full" size="lg">
            <strong>{nodes.length}</strong> Nodes
          </Badge>
          {(["Warm", "Critical"] as const).map((state) => (
            <Badge
              key={state}
              variant={state === "Warm" ? "warning-light" : "destructive-light"}
              radius="full"
              size="lg"
            >
              <strong>{nodes.filter((item) => item.state === state).length}</strong> {state}
            </Badge>
          ))}
        </div>
      }
    >
      <ReuiTrend
        label="Node load"
        data={nodes}
        series={[
          {
            key: "load",
            label: "Load",
            kind: "bar",
            color: colors.Normal,
            width: narrow ? 3 : 11,
            cellColors: nodes.map(({ state }) => colors[state]),
          },
        ]}
        height={210}
        hideXAxis
        hideYAxis
        domain={[0, 100]}
        format={(value) => value + "%"}
      />
      <div className="mr-[18px] mt-1 grid grid-cols-2 text-[10px] text-muted-foreground">
        <span>N00</span>
        <span>N26</span>
      </div>
    </Panel>
  );
}

export function ActiveLanes() {
  return (
    <Panel title="Active Lanes" description="Threat Queue">
      <ol className="mt-4 grid gap-3.5">
        {lanes.map(({ name, count, service, state, percent, color }, i) => (
          <li
            key={name}
            className="grid min-w-0 gap-1"
            style={{ "--lane": color } as CSSProperties}
          >
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-2 font-medium">
                <span className="size-2 shrink-0 rounded-full bg-(--lane)" />
                <span className="truncate">
                  [{String(i).padStart(2, "0")}] {name}
                </span>
              </span>
              <strong className="font-semibold tabular-nums">
                {count.toLocaleString("en-US")}
              </strong>
            </div>
            <span className="text-xs text-muted-foreground">
              {service} · {state}
            </span>
            <div className="flex items-center gap-2">
              <Progress
                aria-label={name + " progress"}
                value={percent}
                className="flex-1 gap-0 **:data-[slot=progress-track]:h-1.5 **:data-[slot=progress-indicator]:rounded-full **:data-[slot=progress-indicator]:bg-(--lane)"
              />
              <span className="w-8 text-right text-[10px] text-muted-foreground tabular-nums">
                {percent}%
              </span>
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
