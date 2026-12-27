import { connections, updateConnection } from "./preferences-connections-model.ts";

export const notificationModes = {
  Default: "Balanced everyday updates.",
  Mentions: "Direct mentions only.",
  "Critical only": "Urgent alerts only.",
  Muted: "Keep the channel quiet.",
} as const;
export type NotificationMode = keyof typeof notificationModes;
export const followOptions = {
  create: {
    label: "Follow work you create",
    summary: "Created work",
    detail: "Start tracking a task or thread the moment you open it.",
  },
  edit: {
    label: "Follow work you edit",
    summary: "Edited work",
    detail: "Stay subscribed after changing status, owner, or due date.",
  },
  comment: {
    label: "Follow work you comment on",
    summary: "Commented work",
    detail: "Keep replies and follow-up decisions in view automatically.",
  },
};
export type FollowKey = keyof typeof followOptions;
export type FollowState = Record<FollowKey | "enabled", boolean>;
export const initialFollow: FollowState = {
  enabled: true,
  create: true,
  edit: false,
  comment: false,
};
export function followSummary(state: FollowState) {
  if (!state.enabled) return "Off";
  const labels = Object.entries(followOptions).flatMap(([key, option]) =>
    state[key as FollowKey] ? [option.summary] : [],
  );
  return labels.length === 3 ? "All active work" : labels.join(", ") || "No work selected";
}

const integrations: Record<string, string> = {
  Slack: "Send priority updates to a team channel.",
  Zoom: "Post meeting alerts and call follow-ups.",
  "Google Meet": "Route calendar and live session updates.",
};
export function deliveryIntegrations() {
  // Delivery connections are independent of the general apps settings screen.
  return connections
    .filter((item) => Object.hasOwn(integrations, item.name))
    .map((item) => ({
      ...updateConnection(item, "disconnect"),
      description: integrations[item.name],
    }));
}

export function sampleNotice(mode: NotificationMode) {
  switch (mode) {
    case "Critical only":
      return "An approval is blocking today’s release.";
    case "Mentions":
      return "Mira mentioned you in a project note.";
    case "Muted":
      return "This channel is muted. A notification would be held.";
    default:
      return "Your weekday briefing has three tasks and a follow-up.";
  }
}
