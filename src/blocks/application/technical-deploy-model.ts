import {
  createStrataReleasesFixture,
  strataReleaseDuration,
  type StrataRelease,
} from "../../templates/workflow/strata-releases-model.ts";
import { STRATA_NOW_MS } from "../../templates/workflow/strata-domain.ts";

type Phase = StrataRelease["status"] | "paused" | "approval";
type Snapshot = {
  phase: Phase;
  elapsed: number;
  attempt: number;
  startedAt: number;
  approved: boolean;
  events: { at: number; message: string }[];
};
export type DeployRun = Snapshot & { release: StrataRelease; undo?: Snapshot };
export type DeployAction = "tick" | "pause" | "resume" | "retry" | "promote" | "rollback" | "undo";
export const sampleSeconds = 5;

export function deployHistory(): DeployRun[] {
  return createStrataReleasesFixture().history.map((release) => ({
    release,
    phase: release.status,
    elapsed: release.durationSeconds,
    attempt: 1,
    startedAt: release.startedAt,
    approved: release.status === "succeeded" || release.status === "rolled-back",
    events: [],
  }));
}

export function isCanary(run: DeployRun) {
  return run.release.environment === "Production";
}

function stagePlan(run: DeployRun) {
  const canary = isCanary(run);
  const titles = [
    "Build",
    "Test",
    "Security scan",
    ...(canary
      ? ["Canary 25%", "Canary 50%", "Full rollout"]
      : ["Wave 1 of 3", "Wave 2 of 3", "Wave 3 of 3"]),
  ];
  let seconds = canary ? [48, 96, 32, 150, 180, 60] : [48, 96, 32, 42, 38, 36];
  if (run.attempt === 1 && run.release.status === "failed") {
    seconds = [52, 104, 30, run.release.durationSeconds - 186, 0, 0];
  }
  if (
    run.attempt === 1 &&
    (run.release.status === "succeeded" || run.release.status === "rolled-back")
  ) {
    const total = seconds.reduce((sum, value) => sum + value, 0);
    seconds = seconds.map((value) => Math.floor((run.release.durationSeconds * value) / total));
    seconds[5] += run.release.durationSeconds - seconds.reduce((sum, value) => sum + value, 0);
  }
  let start = 0;
  return titles.map((title, index) => {
    const duration = seconds[index];
    const step = { title, duration, start, end: start + duration };
    start += duration;
    return step;
  });
}

export function deployStages(run: DeployRun) {
  return stagePlan(run).map((stage, index) => {
    const elapsed = Math.max(0, Math.min(run.elapsed - stage.start, stage.duration));
    const state =
      run.phase === "failed" && index >= 3
        ? index === 3
          ? "Failed"
          : "Skipped"
        : run.elapsed >= stage.end
          ? "Passed"
          : run.phase === "rolled-back"
            ? "Stopped"
            : index === 5 && run.phase === "approval"
              ? "Waiting"
              : run.elapsed < stage.start
                ? "Pending"
                : run.phase === "paused"
                  ? "Paused"
                  : "Running";
    return { ...stage, elapsed, state };
  });
}

/** The board automatically advances traffic. This inspector requires an explicit
 * approval after the second production sample and can restore a paused run. */
export function applyDeploy(run: DeployRun, action: DeployAction): DeployRun {
  const { release, undo, ...snapshot } = run;
  const { elapsed, phase } = run;
  const log = (message: string, at = elapsed) => [...run.events, { at, message }];
  switch (action) {
    case "pause":
      return phase === "running"
        ? { ...run, phase: "paused", events: log("Paused by operator") }
        : run;
    case "resume":
      return phase === "paused"
        ? { ...run, phase: "running", events: log("Resumed by operator") }
        : run;
    case "retry":
      return phase === "failed"
        ? {
            release,
            phase: "running",
            attempt: run.attempt + 1,
            elapsed: 0,
            startedAt: STRATA_NOW_MS,
            approved: false,
            events: [],
          }
        : run;
    case "promote":
      return phase === "approval"
        ? {
            ...run,
            phase: "running",
            approved: true,
            undo: snapshot,
            events: log("Approved full rollout"),
          }
        : run;
    case "rollback":
      if (phase === "failed" || phase === "rolled-back") return run;
      return {
        ...run,
        phase: "rolled-back",
        undo: snapshot,
        events: log(`Restored v${release.previousVersion} on ${release.environment}`),
      };
    case "undo":
      return undo ? { ...undo, release } : run;
    case "tick": {
      if (phase !== "running") return run;
      const plan = stagePlan(run);
      const next = elapsed + sampleSeconds;
      if (isCanary(run) && !run.approved && next >= plan[4].end) {
        return {
          ...run,
          elapsed: plan[4].end,
          phase: "approval",
          events: log("Checks passed. Awaiting manual promotion", plan[4].end),
        };
      }
      if (next >= plan[5].end) {
        return { ...run, elapsed: plan[5].end, phase: "succeeded" };
      }
      return { ...run, elapsed: next };
    }
  }
}

export function deployTraffic(run: DeployRun) {
  if (run.phase === "failed" || run.phase === "rolled-back") return 0;
  if (run.phase === "succeeded") return 100;
  const steps = stagePlan(run);
  if (run.elapsed < steps[3].start) return 0;
  if (run.elapsed < steps[4].start) return isCanary(run) ? 25 : 33;
  if (!run.approved && isCanary(run)) return 50;
  return run.elapsed < steps[5].start ? 67 : 100;
}

export function deploySummary(run: DeployRun) {
  if (run.phase === "failed") return "Failed at Wave 1";
  if (run.phase === "succeeded") return "All stages passed";
  if (run.phase === "rolled-back") return `Restored v${run.release.previousVersion}`;
  if (run.phase === "approval") return "Waiting for promotion";
  const active = deployStages(run).find(
    (stage) => stage.state === "Running" || stage.state === "Paused",
  );
  return active?.title ?? "Preparing";
}

export function deployHealth(run: DeployRun) {
  const steps = stagePlan(run);
  const live = run.elapsed - steps[3].start;
  if (run.phase === "failed" || live < 0) return [];
  const offset = parseInt(run.release.commit.slice(-2), 16) % 5;
  const count = Math.floor(live / 10) + 1;
  return Array.from({ length: count }, (_, i) => {
    const wave = (i + offset) % 6;
    const baseError = (4 + (wave % 3)) / 100;
    const baseLatency = 40 + offset + wave;
    return {
      name: strataReleaseDuration(i * 10),
      baseError,
      error: (4 + (wave % 4)) / 100,
      baseLatency,
      latency: 41 + offset + ((wave * 3) % 7),
      p99: 60 + offset + ((wave * 3) % 7),
      baseP99: baseLatency + 18,
      rpm: 3560 + 6 * wave + offset,
      baseRpm: 3560 + (i % 5) * 7,
    };
  });
}

export function deployLog(run: DeployRun) {
  const { release, elapsed } = run;
  const steps = stagePlan(run);
  const lines: { at: number; text: string }[] = [];
  function line(at: number, text: string, level = "INFO") {
    if (at <= elapsed) lines.push({ at, text: level.padEnd(5) + " " + text });
  }
  line(0, `${release.id} · ${release.serviceId} v${release.version} · attempt ${run.attempt}`);
  line(0, `Preparing ${release.environment} / ${release.region} at ${release.commit}`);
  line(1, "Restoring the build cache");
  line(steps[0].end, "Built and published the release image");
  line(steps[1].start, "Starting unit and contract suites");
  line(steps[1].end, "All test suites passed");
  line(steps[2].start, "Checking release policy");
  line(steps[2].end, "Image checks passed");
  if (run.phase === "failed") {
    const start = steps[3].start;
    line(start, "Wave 1 · preparing four workers");
    line(start + 14, "Warming the local cache");
    line(start + 31, "Worker reached the 512 MiB memory limit", "WARN");
    for (const offset of [36, 82, 136]) {
      line(start + offset, "Worker stopped with exit code 137 (OOMKilled)", "ERROR");
      line(start + offset + 5, "Readiness check failed, starting a replacement", "WARN");
    }
    line(elapsed - 2, "Readiness deadline reached · 0 of 4 workers ready", "ERROR");
    line(elapsed, `Wave 1 failed · v${release.previousVersion} is still live`, "ERROR");
  } else {
    for (const step of steps.slice(3)) {
      if (step.title === "Full rollout" && !run.approved) continue;
      line(step.start, `${step.title} started`);
      line(step.end, `${step.title} passed`);
    }
    for (const [index, sample] of deployHealth(run).entries()) {
      if (index % 2 === 0) {
        line(
          steps[3].start + index * 10,
          `Sample · ${sample.error.toFixed(2)}% errors · p95 ${sample.latency} ms · ${sample.rpm} rpm`,
        );
      }
    }
    if (run.phase === "succeeded") line(elapsed, `v${release.version} is live on all replicas`);
  }
  for (const event of run.events) line(event.at, event.message);
  if (run.phase === "rolled-back" && !run.events.length) line(elapsed, deploySummary(run));
  return lines
    .sort((a, b) => a.at - b.at)
    .map(
      ({ at, text }) =>
        new Date(run.startedAt + at * 1000).toISOString().slice(11, 19) + " " + text,
    )
    .join("\n");
}

export function deployChanges(run: DeployRun) {
  const { release } = run;
  const headlines = [
    release.summary,
    "Refresh environment defaults",
    "Update rollout telemetry",
    "Cover slow clients in the contract suite",
    "Set region-specific cache lifetimes",
  ];
  return headlines.slice(0, isCanary(run) ? 5 : 2).map((message, index) => ({
    message,
    commit: (parseInt(release.commit, 16) - index * 0x5d71a).toString(16),
  }));
}
