import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowDownToLine,
  ArrowUp,
  Check,
  Circle,
  CircleAlert,
  CirclePause,
  CircleX,
  Container,
  GitCommitHorizontal,
  History,
  Pause,
  Play,
  RotateCcw,
  Undo2,
} from "lucide-react";
import { ReferenceLine } from "recharts";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import {
  Timeline,
  TimelineContent,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from "@/components/reui/timeline";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Toggle } from "@/components/ui/toggle";
import type { BlockMeta } from "@/data/types";
import { strataOwner } from "@/templates/workflow/strata-domain";
import { strataReleaseDuration } from "@/templates/workflow/strata-releases-model";
import { ReuiTrend } from "../data/trend-foundation";
import { CopyValue, InspectorCode, RecordNavigator } from "./technical-inspector";
import {
  applyDeploy,
  deployChanges,
  deployHealth,
  deployHistory,
  deployLog,
  deployStages,
  deploySummary,
  deployTraffic,
  isCanary,
  type DeployAction,
  type DeployRun,
} from "./technical-deploy-model";

const phases = {
  running: ["Running", "info-light"],
  paused: ["Paused", "warning-light"],
  approval: ["Awaiting approval", "warning-light"],
  failed: ["Failed", "destructive-light"],
  "rolled-back": ["Rolled back", "secondary"],
  succeeded: ["Succeeded", "success-light"],
} as const;

function timestamp(ms: number) {
  return new Date(ms).toISOString().slice(0, 19).replace("T", " ") + " UTC";
}

function ReleaseFacts({ run }: { run: DeployRun }) {
  const { release } = run;
  const stopped = ["failed", "succeeded", "rolled-back"].includes(run.phase);
  return (
    <Frame>
      <FrameHeader>
        <FrameTitle>Release</FrameTitle>
      </FrameHeader>
      <FramePanel className="space-y-3 text-sm">
        <div className="flex items-start gap-3">
          <IconTile variant="frame">
            <Container />
          </IconTile>
          <div className="min-w-0 space-y-1">
            <p className="font-medium wrap-anywhere">
              {release.serviceId} v{release.version}
            </p>
            <code className="block text-xs text-muted-foreground wrap-anywhere">
              images.bricklane.example/{release.serviceId}:v{release.version}
            </code>
          </div>
        </div>
        <dl className="space-y-2">
          {[
            ["Previous", "v" + release.previousVersion],
            ["Strategy", isCanary(run) ? "Canary · manual gate at 50%" : "Rolling · three waves"],
            ["Cluster", release.region],
            ["Author", strataOwner(release.authorId)?.name],
            ["Started", timestamp(run.startedAt)],
            [
              "Finished",
              stopped ? timestamp(run.startedAt + run.elapsed * 1000) : phases[run.phase][0],
            ],
            ["Duration", strataReleaseDuration(run.elapsed)],
          ].map(([title, value]) => (
            <div key={title} className="grid grid-cols-[32%_minmax(0,1fr)] gap-2">
              <dt className="text-muted-foreground">{title}</dt>
              <dd className="wrap-anywhere">{value}</dd>
            </div>
          ))}
          <div className="grid grid-cols-[32%_minmax(0,1fr)] gap-2">
            <dt className="text-muted-foreground">Commit</dt>
            <dd>
              <span className="flex items-center gap-1">
                <code>{release.commit}</code>
                <CopyValue value={release.commit} label="Copy commit SHA" />
              </span>
              {release.summary}
            </dd>
          </div>
        </dl>
      </FramePanel>
    </Frame>
  );
}

function Pipeline({ run }: { run: DeployRun }) {
  const stages = deployStages(run);
  const passed = stages.filter((stage) => stage.state === "Passed").length;
  return (
    <div className="space-y-5">
      {run.phase === "failed" && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Failed at Wave 1</AlertTitle>
          <AlertDescription>
            All four workers ran out of memory on startup (exit 137). Staging is still serving v
            {run.release.previousVersion}.
          </AlertDescription>
        </Alert>
      )}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-muted-foreground">
          <span>
            {passed} of {stages.length} stages passed
          </span>
          <span>{deployTraffic(run)}% traffic</span>
        </div>
        <ol aria-label="Deployment stages" className="divide-y">
          {stages.map((step, i) => {
            const progress = step.duration ? Math.floor((100 * step.elapsed) / step.duration) : 0;
            const active = step.state === "Running" || step.state === "Paused";
            return (
              <li className="space-y-2 py-2.5" key={step.title}>
                {i === 5 && isCanary(run) && (
                  <div className="mb-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    Promote gate
                    <Badge variant={run.approved ? "success-light" : "outline"} size="sm">
                      {run.approved ? "Approved" : "Manual"}
                    </Badge>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  {step.state === "Passed" ? (
                    <Check className="size-4 text-success" />
                  ) : step.state === "Failed" ? (
                    <CircleX className="size-4 text-destructive" />
                  ) : step.state === "Running" ? (
                    <Spinner aria-hidden />
                  ) : step.state === "Paused" ? (
                    <CirclePause className="size-4" />
                  ) : (
                    <Circle className="size-4 text-muted-foreground" />
                  )}
                  <span className="font-medium">{step.title}</span>
                  <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                    {active ? (
                      `${progress}%`
                    ) : step.state === "Passed" ? (
                      <>
                        <span className="sr-only">Passed in </span>
                        {strataReleaseDuration(step.elapsed)}
                      </>
                    ) : (
                      step.state
                    )}
                  </span>
                </div>
                {active && <Progress aria-label={step.title} value={progress} />}
              </li>
            );
          })}
        </ol>
      </div>
      <ReleaseFacts run={run} />
    </div>
  );
}

function DeployLogs({ run }: { run: DeployRun }) {
  const [follow, setFollow] = useState(true);
  const live = run.phase === "running";
  const code = deployLog(run);
  return (
    <div className="min-w-0 space-y-2">
      {(live || run.phase === "paused") && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            Attempt {run.attempt} · {live ? "Live demo" : "Stream paused"}
          </span>
          <Toggle aria-label="Follow log" size="sm" pressed={follow} onPressedChange={setFollow}>
            <ArrowDownToLine /> Follow
          </Toggle>
        </div>
      )}
      <InspectorCode
        title={run.release.id + (run.attempt > 1 ? "-attempt-" + run.attempt : "") + ".log"}
        copyLabel="Copy log"
        code={code}
        streaming={live && follow}
        showLineNumbers={false}
        highlight={false}
        highlightedLines={code
          .split("\n")
          .flatMap((line, i) => (line.includes("ERROR") ? [i + 1] : []))}
      />
    </div>
  );
}

function DeployHealth({ run }: { run: DeployRun }) {
  const samples = deployHealth(run);
  const current = samples.at(-1);
  if (!current)
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Activity />
          </EmptyMedia>
          <EmptyTitle>No Traffic Served</EmptyTitle>
          <EmptyDescription>
            {run.phase === "failed"
              ? "The workers failed readiness checks before receiving any requests."
              : "Health comparisons start when the first replicas receive traffic."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  const { release } = run;
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Badge variant="success-light">
          <Check /> Within limits
        </Badge>
        <p className="text-sm text-muted-foreground">
          v{release.version} against v{release.previousVersion} · {current.name} sampled
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ["Error rate", current.error.toFixed(2) + "%", current.baseError.toFixed(2) + "%"],
          ["p95 latency", current.latency + " ms", current.baseLatency + " ms"],
          ["p99 latency", current.p99 + " ms", current.baseP99 + " ms"],
          [
            "Requests (rpm)",
            current.rpm.toLocaleString("en-US"),
            current.baseRpm.toLocaleString("en-US"),
          ],
        ].map(([title, value, baseline]) => (
          <div className="space-y-1 rounded-lg border p-3 text-xs" key={title}>
            <span className="text-muted-foreground">{title}</span>
            <p className="text-lg font-semibold tabular-nums">{value}</p>
            <span className="text-muted-foreground">Baseline {baseline}</span>
          </div>
        ))}
      </div>
      {(
        [
          ["Error rate", "error", "baseError", 0.5, "%"],
          ["Latency", "latency", "baseLatency", 80, " ms"],
        ] as const
      ).map(([title, metric, baseline, limit, unit]) => (
        <Frame key={metric}>
          <FrameHeader className="flex flex-wrap items-center justify-between gap-2">
            <FrameTitle>{title}</FrameTitle>
            <span className="text-xs text-muted-foreground">
              Limit {limit}
              {unit}
            </span>
          </FrameHeader>
          <FramePanel className="min-w-0 px-1">
            <ReuiTrend
              label={title}
              data={samples}
              domain={[0, limit * 1.15]}
              format={(value) => `${Number(value.toFixed(2))}${unit}`}
              height={190}
              compact
              legend
              series={[
                {
                  key: metric,
                  label: "v" + release.version,
                  color: "var(--chart-1)",
                  kind: "line",
                  curve: "linear",
                  dots: samples.length < 2,
                },
                {
                  key: baseline,
                  label: "v" + release.previousVersion,
                  color: "var(--chart-3)",
                  kind: "line",
                  curve: "linear",
                  dashed: true,
                  dots: samples.length < 2,
                },
              ]}
            >
              <ReferenceLine
                yAxisId="left"
                y={limit}
                stroke="var(--destructive)"
                strokeDasharray="3 4"
              />
            </ReuiTrend>
          </FramePanel>
        </Frame>
      ))}
    </div>
  );
}

function Changes({ run }: { run: DeployRun }) {
  const changes = deployChanges(run);
  const { release } = run;
  return (
    <div className="min-w-0 space-y-4">
      <p className="text-sm">
        v{release.previousVersion} → v{release.version}
      </p>
      <Timeline value={changes.length}>
        {changes.map(({ commit, message }, index) => (
          <TimelineItem key={commit} step={index + 1}>
            <TimelineHeader>
              <TimelineSeparator />
              <TimelineTitle>{message}</TimelineTitle>
              <TimelineIndicator>
                <GitCommitHorizontal className="size-3" />
              </TimelineIndicator>
            </TimelineHeader>
            <TimelineContent className="flex flex-wrap items-center gap-2">
              <code className="text-xs">{commit}</code>
              <CopyValue label="Copy commit SHA" value={commit} />
              {strataOwner(release.authorId)?.name}
            </TimelineContent>
          </TimelineItem>
        ))}
      </Timeline>
      <InspectorCode
        title={release.serviceId + ".yaml"}
        language="yaml"
        code={`image:\n  repository: images.bricklane.example/${release.serviceId}\n  tag: v${release.previousVersion}\n  tag: v${release.version}\nreplicas: 8\nreplicas: 12`}
        diff={{ removed: [3, 5], added: [4, 6] }}
        copyLabel="Copy diff"
      />
    </div>
  );
}

export default function DeployPanel({ block }: { block: BlockMeta }) {
  const failedView = block.id === "sheet-16";
  const [history, setHistory] = useState(deployHistory);
  const [index, setIndex] = useState(() =>
    failedView ? history.findIndex((row) => row.phase === "failed") : 0,
  );
  const [tab, setTab] = useState(failedView ? "Logs" : "Pipeline");
  const [decision, setDecision] = useState<"promote" | "rollback" | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const run = history[index];
  const { release, phase } = run;
  const [label, variant] = phases[phase];
  const ticking = history.some((row) => row.phase === "running");
  const promote = decision === "promote";
  const confirmationId = useId();

  // Focus can reach Cancel before the portalled alert replaces the sheet's
  // Escape listener. Only consume Escape originating in this confirmation.
  useLayoutEffect(() => {
    if (!decision) return;
    const owner = trigger.current?.ownerDocument.defaultView;
    function cancel(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.isComposing || event.defaultPrevented) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (
        target.closest("[data-deploy-confirmation]")?.getAttribute("data-deploy-confirmation") !==
        confirmationId
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      setDecision(null);
    }
    owner?.addEventListener("keydown", cancel, true);
    return () => owner?.removeEventListener("keydown", cancel, true);
  }, [confirmationId, decision]);

  useEffect(() => {
    if (!ticking) return;
    const timer = window.setInterval(() => {
      setHistory((rows) => rows.map((row) => applyDeploy(row, "tick")));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [ticking]);

  function change(action: DeployAction) {
    setHistory((rows) =>
      rows.map((row) => (row.release.id === release.id ? applyDeploy(row, action) : row)),
    );
    if (action === "retry" || action === "undo") {
      setTab("Pipeline");
      heading.current?.focus();
    }
  }

  return (
    <div className="min-w-0 space-y-5">
      <RecordNavigator
        kind="deploy"
        id={release.id}
        index={index}
        count={history.length}
        onSelect={setIndex}
      />
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold wrap-anywhere" tabIndex={-1} ref={heading}>
            {release.serviceId} v{release.version}
          </h2>
          <Badge variant={variant}>{label}</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <Badge variant="outline" size="sm">
            {release.environment}
          </Badge>
          {release.region} · Attempt {run.attempt}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-medium">{deploySummary(run)}</span>
            <span className="text-muted-foreground tabular-nums">
              {strataReleaseDuration(run.elapsed)}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {phase === "failed" && (
              <Button size="sm" onClick={() => change("retry")}>
                <RotateCcw />
                Retry
              </Button>
            )}
            {(phase === "running" || phase === "paused") && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => change(phase === "running" ? "pause" : "resume")}
              >
                {phase === "running" ? (
                  <>
                    <Pause /> Pause
                  </>
                ) : (
                  <>
                    <Play /> Resume
                  </>
                )}
              </Button>
            )}
            {phase === "approval" && (
              <Button
                size="sm"
                onClick={(event) => {
                  trigger.current = event.currentTarget;
                  setDecision("promote");
                }}
              >
                <ArrowUp />
                Promote
              </Button>
            )}
            {phase !== "failed" && phase !== "rolled-back" && (
              <Button
                size="sm"
                variant="outline"
                onClick={(event) => {
                  trigger.current = event.currentTarget;
                  setDecision("rollback");
                }}
              >
                <History />
                Roll back
              </Button>
            )}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Local simulation · 5 seconds per tick</p>
      </header>
      {run.undo && (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-muted p-2 text-xs">
          <span role="status">
            {phase === "rolled-back"
              ? `Restored v${release.previousVersion}`
              : "Full rollout approved"}
          </span>
          <Button type="button" variant="outline" size="sm" onClick={() => change("undo")}>
            <Undo2 />
            Undo
          </Button>
        </div>
      )}
      <Tabs value={tab} onValueChange={setTab} className="min-w-0 gap-4">
        <TabsList variant="line" className="w-full gap-0 border-b px-0">
          {["Pipeline", "Logs", "Health", "Changes"].map((name) => (
            <TabsTrigger key={name} value={name} className="px-1 text-xs sm:text-sm">
              {name}
              {name === "Changes" && (
                <Badge size="sm" variant="outline" className="max-sm:hidden">
                  {deployChanges(run).length}
                </Badge>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="Pipeline">
          <Pipeline run={run} />
        </TabsContent>
        <TabsContent value="Logs">
          <DeployLogs key={release.id + run.attempt} run={run} />
        </TabsContent>
        <TabsContent value="Health">
          <DeployHealth key={release.id} run={run} />
        </TabsContent>
        <TabsContent value="Changes">
          <Changes key={release.id} run={run} />
        </TabsContent>
      </Tabs>
      <AlertDialog
        open={decision !== null}
        onOpenChange={(open) => {
          if (!open) setDecision(null);
        }}
      >
        <AlertDialogContent
          data-deploy-confirmation={confirmationId}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const target = trigger.current;
            if (target?.isConnected) target.focus();
            else heading.current?.focus();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>
              {promote ? "Promote to 100%?" : "Roll back this deployment?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {promote
                ? `Send all simulated traffic to ${release.serviceId} v${release.version} in ${release.environment}.`
                : `Restore ${release.serviceId} v${release.previousVersion} in ${release.environment} for this preview.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant={promote ? "default" : "destructive"}
              onClick={() => {
                if (decision) change(decision);
              }}
            >
              {promote ? "Promote" : "Roll back"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
