import { readRobotDashboard, robotInsightMetrics, robotStatusLabels } from "./robot-fleet-model.ts";
import { type FleetCommand, type FleetData } from "./robot-fleet-state.ts";
export interface FleetConversationEntry {
  id: number;
  author: "user" | "assistant";
  text: string;
  proposal?: { command: FleetCommand; title: string };
  approved?: boolean;
}
export type FleetThreads = Record<string, FleetConversationEntry[]>;
export function answerFleetQuestion(
  data: FleetData,
  text: string,
): Omit<FleetConversationEntry, "id"> {
  const { book } = data;
  const lower = text.toLowerCase();
  const robot = book.robots.find(
    (row) => lower.includes(row.name.toLowerCase()) || lower.includes(row.id.toLowerCase()),
  );
  const command = lower.includes("pause")
    ? "pause"
    : lower.includes("resume")
      ? "resume"
      : lower.includes("return")
        ? "return"
        : null;
  if (robot && command)
    return {
      author: "assistant",
      text: `${robot.name} is ${robotStatusLabels[robot.status].toLowerCase()}. Review this command before applying it to the fleet.`,
      proposal: {
        title: `${command === "pause" ? "Pause" : command === "resume" ? "Resume" : "Return"} ${robot.name}`,
        command: { type: "robot", id: robot.id, action: command },
      },
    };
  if (robot)
    return {
      author: "assistant",
      text: `${robot.name}: ${robotStatusLabels[robot.status]}, ${Math.round(robot.batteryBps / 100)}% battery, ${robot.motorF}°F motor, ${Math.round(robot.signalBps / 100)}% signal. Home: ${book.hubs.find((hub) => hub.id === robot.hubId)?.name}.`,
    };
  if (lower.includes("battery")) {
    const rows = book.robots.filter((row) => row.batteryBps < 4000);
    return {
      author: "assistant",
      text: `${rows.length} robots are below 40% charge: ${rows.map((row) => `${row.name} (${Math.round(row.batteryBps / 100)}%)`).join(", ") || "none"}. Check Health before dispatching.`,
    };
  }
  if (lower.includes("alert") || lower.includes("issue")) {
    const open = book.issues.filter((row) => row.status === "open");
    return {
      author: "assistant",
      text: `${open.length} open alerts. ${open
        .slice(0, 3)
        .map(
          (issue) =>
            `${issue.source} on ${book.robots.find((row) => row.id === issue.robotId)?.name}`,
        )
        .join("; ")}. Assign or resolve them in Alerts.`,
    };
  }
  if (lower.includes("staff") || lower.includes("short")) {
    const roles = robotInsightMetrics(book).roles.filter((role) => role.shortMinutes > 0);
    return {
      author: "assistant",
      text: roles.length
        ? roles
            .map(
              (role) =>
                `${role.name}: ${Math.round((role.shortMinutes / 60) * 10) / 10} hours of workload above on-shift capacity`,
            )
            .join(". ") + ". Review Insights and Team availability."
        : "All support roles have enough on-shift capacity for today's logged issue workload.",
    };
  }
  if (lower.includes("part") || lower.includes("maintenance")) {
    const low = data.parts.filter((part) => part.onHand < part.minimum);
    return {
      author: "assistant",
      text: `${data.workOrders.filter((order) => order.status !== "Completed").length} open work orders. ${low.length} parts below minimum: ${low.map((part) => `${part.name} (${part.onHand}/${part.minimum})`).join(", ")}. Reorder and receive stock in Maintenance.`,
    };
  }
  const summary = readRobotDashboard(book);
  return {
    author: "assistant",
    text: `Today: ${summary.complete.length} completed runs, ${summary.active.length} active or paused, ${summary.pending.length} scheduled. ${book.robots.length} robots across ${book.hubs.length} sites. Ask about battery, alerts, staffing or a robot by name.`,
  };
}
