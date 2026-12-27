export const channels = ["Email", "Slack", "In-app"] as const;
export type Channel = (typeof channels)[number];
type EventGroup = {
  name: string;
  description: string;
  critical?: boolean;
  events: Record<string, Channel[]>;
};
export const alertGroups: EventGroup[] = [
  {
    name: "Membership",
    description: "People joining, leaving or changing role",
    events: {
      "Member joined": ["Slack", "In-app"],
      "Member removed": ["Email", "Slack", "In-app"],
      "Role changed": ["Email", "In-app"],
      "Seats almost used up": ["Email"],
    },
  },
  {
    name: "Guests and Invites",
    description: "Outside access and invites in flight",
    events: {
      "Guest added": ["Email", "Slack"],
      "Guest access ending in 7 days": ["Email", "In-app"],
      "Invite lapsed unanswered": ["In-app"],
    },
  },
  {
    name: "Security",
    description: "Always reach at least one channel",
    critical: true,
    events: {
      "Admin role granted": ["Email", "Slack", "In-app"],
      "Two-factor turned off": ["Email", "In-app"],
      "Sign-in from a new country": ["Email", "Slack"],
      "SCIM sync failed": ["Email"],
    },
  },
];
export const recipientOptions = ["All admins", "Owner only", "Security team"];
export const initialDelivery = {
  recipients: recipientOptions[0],
  paused: false,
  alerts: Object.fromEntries(alertGroups.flatMap((group) => Object.entries(group.events))),
};
export type Delivery = typeof initialDelivery;

export function alertChoice(prefs: Delivery, event: string, channel: Channel) {
  const group = alertGroups.find((group) => Object.hasOwn(group.events, event));
  const current = prefs.alerts[event] ?? [];
  const checked = current.includes(channel);
  const last = Boolean(group?.critical && checked && current.length === 1);
  const disabled = !group || last || (!group.critical && prefs.paused);
  return { checked, last, disabled };
}
export function toggleChannel(prefs: Delivery, event: string, channel: Channel): Delivery {
  const { checked, disabled } = alertChoice(prefs, event, channel);
  if (disabled || !channels.includes(channel)) return prefs;
  const previous = prefs.alerts[event];
  const active = checked ? previous.filter((value) => value !== channel) : [...previous, channel];
  return { ...prefs, alerts: { ...prefs.alerts, [event]: active } };
}
