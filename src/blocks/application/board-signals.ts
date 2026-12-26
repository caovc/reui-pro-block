import type { CardData, Tone } from "./board-model";

export function featureVote(item: CardData) {
  const removing = item.voted === "yes";
  return {
    votes: String(Math.max(0, Number(item.votes) + (removing ? -1 : 1))),
    voted: removing ? "no" : "yes",
  };
}

export function checklistIssue(item: CardData) {
  if (Number(item.done) > Number(item.total)) {
    return { key: "done", message: "Completed checks cannot exceed the checklist size." };
  }
  return null;
}

export function completedPercent(done: string, total: string) {
  const count = Number(total);
  if (count <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((Number(done) / count) * 100)));
}

export function utcMinute(minutes: number, now = Date.now()) {
  return new Date(now + minutes * 60000).toISOString().slice(0, 16);
}

export function responseTime(
  deadline: string,
  stage: string,
  now: number,
): { label: string; tone: Tone } {
  if (stage === "Resolved") return { label: "Resolved", tone: "green" };
  if (stage === "Waiting Customer") return { label: "Paused", tone: "slate" };
  const remaining = Math.ceil((Date.parse(deadline + "Z") - now) / 60000);
  if (remaining <= 0) return { label: "Overdue", tone: "rose" };
  const hours = Math.floor(remaining / 60);
  const minutes = remaining % 60;
  const label = hours ? hours + "h " + String(minutes).padStart(2, "0") + "m" : minutes + "m";
  const tone =
    stage === "SLA Risk" || remaining <= 45 ? "rose" : remaining <= 120 ? "amber" : "blue";
  return { label, tone };
}
