/** Local previews share Strata's scheduler and the status tracker's run data. */
import { tzOffset } from "@date-fns/tz";
import { cronJobs, type CronRun } from "../data/status-tracker-data.ts";
import { nextStrataRuns, strataCronLabel } from "../../templates/workflow/strata-cron.ts";
import {
  STRATA_NOW_MS,
  STRATA_OWNERS,
  strataService,
} from "../../templates/workflow/strata-domain.ts";
import {
  createStrataJobsFixture,
  strataJobHistory,
  validateStrataJob,
  type StrataJobDraft,
} from "../../templates/workflow/strata-jobs-model.ts";

export const PREVIEW_TIME = Date.UTC(2026, 8, 29, 14, 20);
const timeZoneNames = {
  UTC: "UTC",
  "America/New_York": "New York",
  "Europe/Dublin": "Dublin",
};
export type JobZone = keyof typeof timeZoneNames;
export const jobZones = Object.keys(timeZoneNames) as JobZone[];

export function offsetLabel(zone: JobZone, time: number) {
  const hours = tzOffset(zone, new Date(time)) / 60;
  return hours === 0 ? "UTC" : "UTC" + (hours > 0 ? "+" : "") + hours;
}

export function zoneLabel(zone: JobZone) {
  return zone === "UTC"
    ? "UTC"
    : timeZoneNames[zone] + " (" + offsetLabel(zone, PREVIEW_TIME) + ")";
}

export const policies = {
  Forbid: "Skip if still running",
  Allow: "Let runs overlap",
  Replace: "Stop the previous run",
};
export type JobDraft = Omit<StrataJobDraft, "timeZone"> & {
  timeZone: JobZone;
  concurrency: keyof typeof policies;
  timeout: number | null;
  retries: number | null;
  alerts: boolean;
};

export type JobRun = CronRun & {
  trigger: "Scheduled" | "Manual" | "Retry";
  retryOf?: number;
  /** Retain the command and target that were used even if settings change later. */
  settings: JobDraft;
};

export type Job = { id: string; settings: JobDraft; runs: JobRun[]; skipNext?: boolean };

export function newJobDraft(): JobDraft {
  const service = strataService("payments-api")!;
  return {
    name: "",
    command: "",
    cron: "0 * * * *",
    timeZone: "UTC",
    enabled: true,
    serviceId: service.id,
    cluster: service.cluster,
    environment: service.environment,
    ownerId: STRATA_OWNERS[0].id,
    concurrency: "Forbid",
    timeout: 15,
    retries: 3,
    alerts: true,
  };
}

export function cleanDraft(draft: JobDraft): JobDraft {
  return {
    ...draft,
    name: draft.name.trim(),
    command: draft.command.trim(),
    cron: draft.cron.trim().replace(/\s+/g, " "),
  };
}

export function checkDraft(draft: JobDraft) {
  // Strata validates the five calendar fields independently of this sheet's zone selector.
  const errors: Partial<Record<keyof JobDraft, string>> = validateStrataJob({
    ...draft,
    timeZone: "UTC",
  });
  if (!jobZones.includes(draft.timeZone)) errors.timeZone = "Choose an available timezone.";
  if (
    draft.timeout === null ||
    !Number.isInteger(draft.timeout) ||
    draft.timeout < 1 ||
    draft.timeout > 1440
  )
    errors.timeout = "Enter 1 to 1,440 whole minutes.";
  if (
    draft.retries === null ||
    !Number.isInteger(draft.retries) ||
    draft.retries < 0 ||
    draft.retries > 10
  )
    errors.retries = "Enter 0 to 10 retries.";
  return errors;
}

export function previewTimes(
  expression: string,
  count = 3,
  skipNext = false,
  zone: JobZone = "UTC",
  after = PREVIEW_TIME,
) {
  const needed = count + (skipNext ? 1 : 0);
  if (zone === "UTC") return nextStrataRuns(expression, after, needed).slice(-count);
  // Both supported cities have winter and summer offsets. Project the UTC evaluator
  // onto each local clock, then check each candidate against the actual IANA offset.
  // A missing spring minute survives neither projection. Both fall occurrences survive.
  const year = new Date(after).getUTCFullYear();
  const offsets = [0, 6].map((month) => tzOffset(zone, new Date(Date.UTC(year, month, 1))));
  let matches: number[] = [];
  for (let limit = needed; limit <= 512; limit = Math.min(512, limit * 2)) {
    let through = Infinity;
    matches = offsets
      .flatMap((minutes) => {
        const shift = minutes * 60000;
        const candidates = nextStrataRuns(expression, after + shift, limit).map(
          (time) => time - shift,
        );
        if (candidates.length) through = Math.min(through, candidates[candidates.length - 1]);
        return candidates.filter((time) => tzOffset(zone, new Date(time)) === minutes);
      })
      .sort((a, b) => a - b);
    if (through === Infinity || matches[needed - 1] <= through || limit === 512) break;
  }
  return matches.slice(skipNext ? 1 : 0, needed);
}

export function duplicateJob(job: Job, id: string): Job {
  return {
    id,
    runs: [],
    settings: { ...job.settings, name: job.settings.name + " (copy)", enabled: false },
  };
}

export function scheduleLabel(expression: string) {
  const label = strataCronLabel(expression, "long");
  if (label === "Daily" || label === "Weekdays") return label + " at 09:00";
  if (label === "Weekly") return "Mondays at 09:00";
  if (label === "Monthly") return "First of the month at 09:00";
  return label;
}

export function relativeTime(milliseconds: number) {
  const minutes = Math.round(Math.abs(milliseconds - PREVIEW_TIME) / 60000);
  if (!minutes) return "Just now";
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const rest = minutes % 60;
  const span = [days && days + "d", hours && hours + "h", rest && rest + "m"]
    .filter(Boolean)
    .join(" ");
  return milliseconds > PREVIEW_TIME ? "in " + span : span + " ago";
}

export function makeJobs(): Job[] {
  const { jobs, runs } = createStrataJobsFixture();
  return jobs.map((job, index) => {
    const settings: JobDraft = {
      ...newJobDraft(),
      ...job,
      command: "bricklane run " + job.serviceId + " -- " + job.command,
      timeout: index === 2 ? 60 : index === 4 ? 20 : 15,
    };
    const sample = cronJobs.find((seed) => seed.name === job.name);
    const history: CronRun[] = sample
      ? [...sample.runs].reverse()
      : strataJobHistory(job.id, runs).map((run, k) => ({
          status: run.outcome,
          seconds: run.durationSeconds,
          number: 20 - k,
          at: new Date(run.at - STRATA_NOW_MS + PREVIEW_TIME).toISOString(),
        }));
    // A manual retry sits between two scheduled failures on the settlement job.
    const manual =
      job.serviceId === "ledger-worker" && sample?.command === job.command && index === 1;
    if (manual) {
      history[3] = { ...history[3], status: "Succeeded" };
      history.splice(2, 0, {
        ...history[0],
        at: new Date(PREVIEW_TIME - 135 * 60000).toISOString(),
      });
    }
    return {
      id: "JOB-" + (218 + index),
      settings,
      runs: history.map((run, k) => ({
        ...run,
        number: 58154 + index * 100 - k,
        trigger: manual && k === 2 ? "Manual" : "Scheduled",
        settings,
      })),
    };
  });
}

/** A simulated run never sends a request or evaluates the command. */
export function startRun(job: Job, retryOf?: number): Job {
  if (job.runs[0]?.status === "Running") return job;
  const run: JobRun = {
    number: (job.runs[0]?.number ?? 0) + 1,
    trigger: retryOf ? "Retry" : "Manual",
    retryOf,
    settings: job.settings,
    status: "Running",
    at: new Date(PREVIEW_TIME).toISOString(),
    seconds: 0,
  };
  return { ...job, runs: [run, ...job.runs] };
}

export function finishRun(job: Job, number: number): Job {
  const [active, ...past] = job.runs;
  if (!active || active.status !== "Running" || active.number !== number) return job;
  return { ...job, runs: [{ ...active, status: "Succeeded", seconds: 2 }, ...past] };
}

export function jobStatus(job: Job) {
  if (job.runs[0]?.status === "Running") return "Running";
  if (!job.settings.enabled) return "Paused";
  return job.runs[0] && ["Failed", "Timed Out"].includes(job.runs[0].status)
    ? "Failing"
    : "Healthy";
}

export function failureReason(run: JobRun) {
  if (run.status === "Timed Out") return "Reached the " + run.settings.timeout + " min timeout.";
  if (run.settings.serviceId === "ledger-worker")
    return "The worker exceeded its 2 GiB memory limit.";
  return "The worker stopped before processing the queue.";
}

export function runLog(jobId: string, run: JobRun) {
  const { settings, at, seconds, status } = run;
  const terminal = status === "Failed" || status === "Timed Out";
  const lines = [
    [0, "Bricklane preview · " + jobId + " · RUN-" + run.number],
    [0, "Target " + settings.serviceId + " on " + settings.cluster],
    [0, "Concurrency policy " + settings.concurrency],
    [0, "$ " + settings.command],
  ] as const;
  const print = (offset: number, text: string) =>
    "[" + new Date(Date.parse(at) + offset * 1000).toISOString().slice(11, 19) + "] " + text;
  const output = lines.map(([offset, text]) => print(offset, text));
  if (terminal) {
    output.push(print(1, "Started final attempt " + ((settings.retries ?? 0) + 1)));
    output.push(print(seconds, failureReason(run)));
  }
  output.push(print(seconds, status === "Failed" ? "Exit 137" : status));
  return output.join("\n");
}
