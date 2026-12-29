export const runPeriods = ["Last 24 Hours", "Last 7 Days", "Last 30 Days"];
export const throughputPeriods = ["Last 12 hours", "Last 24 hours", "Last 7 days", "Last 30 days"];
export const runStatuses = ["Running", "Waiting", "Queued", "Failed", "Completed"] as const;
export const runOwners = ["Nora Quinn", "Robin Ash", "Marta Reed", "Owen Rowe"];
export const environments = ["Staging", "Production"];
export type RunRecord = {
  id: string;
  agent: string;
  status: (typeof runStatuses)[number];
  environment: string;
  seconds: number;
  age: number;
  owner: string;
  attempts: number;
  held: boolean;
};
export type RunView = { period: string; range: string; query: string; status: string };
export const statusFilters = ["All Statuses", ...runStatuses];
export const incidentLog = [
  {
    title: "Payment Tool Timeout",
    severity: "Critical",
    agent: "Receipt Reviewer",
    time: "09:12",
    note: "Four charge checks are waiting for a response after six payment requests hit the eight-second limit.",
  },
  {
    title: "Retry Storm Contained",
    severity: "Major",
    agent: "Statement Checker",
    time: "08:47",
    note: "Increasing the wait between attempts cleared the backlog after a billing provider outage.",
  },
  {
    title: "Vector Store Degraded",
    severity: "Minor",
    agent: "Lead Classifier",
    time: "08:05",
    note: "Lead matching temporarily slowed to 1.9 seconds per lookup. Response times have recovered.",
  },
];
const runSeed: [string, string, RunRecord["status"], string, number, number][] = [
  ["RUN-6798", "Risk Screener", "Failed", "Production", 6.92, 41],
  ["RUN-6817", "Lead Classifier", "Failed", "Staging", 5.46, 11],
  ["RUN-6820", "Statement Checker", "Waiting", "Production", 3.12, 6],
  ["RUN-6804", "Setup Guide", "Running", "Production", 2.68, 33],
  ["RUN-6815", "Agreement Reader", "Completed", "Production", 2.21, 18],
  ["RUN-6808", "Receipt Reviewer", "Waiting", "Production", 2.1, 24],
  ["RUN-6821", "Catalog Indexer", "Queued", "Staging", 1.26, 4],
  ["RUN-6814", "Account Notes", "Completed", "Staging", 0.83, 19],
];
export function initialRuns(): RunRecord[] {
  return runSeed.map(([id, agent, status, environment, seconds, age], i) => ({
    id,
    agent,
    status,
    environment,
    seconds,
    age,
    owner: runOwners[i % runOwners.length],
    attempts: 1,
    held: false,
  }));
}

export function agentError(agent: string, records: RunRecord[]) {
  const name = agent.trim();
  return !name
    ? "Enter a name."
    : name.length > 48
      ? "Use 48 characters or fewer."
      : records.some((run) => run.agent.toLowerCase() === name.toLowerCase())
        ? "Agent name already in use."
        : "";
}
export function newRun(agent: string, environment: string, records: RunRecord[]): RunRecord {
  if (agentError(agent, records) || !environments.includes(environment))
    throw Error("Invalid agent");
  const next = records.reduce((max, item) => Math.max(max, Number(item.id.slice(4))), 6800) + 1;
  return {
    id: "RUN-" + next,
    agent: agent.trim(),
    status: "Queued",
    environment,
    seconds: 0,
    age: 0,
    attempts: 1,
    owner: runOwners[0],
    held: false,
  };
}
export function changeRun(item: RunRecord, action: "retry" | "hold" | "resume"): RunRecord {
  if (action === "retry") {
    return {
      ...item,
      status: "Running",
      held: false,
      age: 0,
      seconds: 0,
      attempts: item.attempts + 1,
    };
  }
  if (action === "resume" && item.held) return { ...item, status: "Running", held: false };
  if (action === "hold" && item.status !== "Completed")
    return { ...item, status: "Waiting", held: true };
  return item;
}
export function filterRuns(records: RunRecord[], { status, query }: RunView) {
  const text = query.trim().toLowerCase();
  return records.filter(
    (record) =>
      (status === "All Statuses" || record.status === status) &&
      (record.id + " " + record.agent).toLowerCase().includes(text),
  );
}
export function runThroughput(period: string) {
  const index = Math.max(0, throughputPeriods.indexOf(period));
  const labels = [
    ["12:00", "14:00", "16:00", "18:00", "20:00", "22:00"],
    ["00:00", "04:00", "08:00", "12:00", "16:00", "20:00"],
    ["Jun 4", "Jun 5", "Jun 6", "Jun 7", "Jun 8", "Jun 9", "Jun 10"],
    ["May 12", "May 17", "May 22", "May 27", "Jun 1", "Jun 6", "Jun 10"],
  ][index];
  const counts = [
    [177, 149, 113, 187, 86, 60],
    [149, 100, 242, 326, 300, 146],
    [1096, 873, 908, 880, 1320, 1432, 1263],
    [5214, 5008, 6551, 4624, 4832, 5260, 4895],
  ][index];
  return {
    rows: labels.map((label, i) => ({ label, value: counts[i] })),
    total: counts.reduce((a, b) => a + b, 0),
    delta: [8.5, 12.4, 6.3, 8.8][index],
  };
}
export function runExport(run: RunRecord) {
  return {
    Agent: run.agent,
    Run: run.id,
    Environment: run.environment,
    Status: run.status,
    Paused: run.held ? "Yes" : "No",
    Owner: run.owner,
    Attempts: run.attempts,
    "Latency seconds": run.seconds,
    "Minutes elapsed": run.age,
  };
}

// A copied view contains only local filters. Preserve the selected style,
// primitive and the existing preview hash when the link is reopened.
export function shareRunView(current: string, view: RunView) {
  const url = new URL(current);
  for (const [key, value] of Object.entries(view)) {
    url.searchParams.set("runs-" + key, value);
  }
  return url.toString();
}
export function loadRunView(current: string): RunView {
  const query = new URL(current).searchParams;
  function option(key: string, values: string[], fallback: string) {
    const item = query.get("runs-" + key);
    return item && values.includes(item) ? item : fallback;
  }
  const period = option("period", runPeriods, runPeriods[0]);
  return {
    period,
    range: option("range", throughputPeriods, throughputPeriods[runPeriods.indexOf(period) + 1]),
    status: option("status", statusFilters, statusFilters[0]),
    query: (query.get("runs-query") ?? "").slice(0, 100),
  };
}
