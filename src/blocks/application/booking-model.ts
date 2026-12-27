import { addDays, format, isSameDay, isValid, nextMonday, startOfDay } from "date-fns";

export const scheduleToday = new Date(2026, 5, 30);
export const attendanceToday = new Date(2026, 5, 9);
export const presenters = [
  { name: "Avery Patel", role: "Product Lead", confirmed: true },
  { name: "Elliot Kim", role: "Engineering Lead", confirmed: true },
  { name: "Morgan Clark", role: "Design Lead", confirmed: false },
];
export const members = [
  ...presenters.map((person) => person.name),
  "Jules Lane",
  "Sam Reyes",
  "Drew Cole",
  "Nia Bell",
  "Alex Webb",
  "Robin Davies",
  "Parker Hall",
];
export const statuses = ["Present", "Absent", "Delayed"] as const;
export type Presence = (typeof statuses)[number];
export const membersByStatus: Record<Presence, string[]> = {
  Present: members.slice(0, 6),
  Absent: [members[6]],
  Delayed: [members[7]],
};

// As in the published example, the three reports describe the full sample team.
// The filter changes the people list independently of these counts.
export function attendanceMembers(filter: Presence[]) {
  return statuses
    .filter((status) => filter.includes(status))
    .flatMap((status) => membersByStatus[status]);
}

export function buildShortcuts(today: Date) {
  const day = startOfDay(today);
  const tomorrow = addDays(day, 1);
  const later = addDays(day, 2);
  const monday = nextMonday(day);
  return [
    { name: "Today", date: day, note: format(day, "EEEE") },
    { name: "Tomorrow", date: tomorrow, note: format(tomorrow, "EEEE") },
    { name: "Later this week", date: later, note: format(later, "EEEE") },
    { name: "Next week", date: monday, note: format(monday, "EEE, MMM d") },
    { name: "No date", date: undefined, note: "Remove deadline" },
  ];
}

export const deadlineMinutes = Array.from({ length: 25 }, (_, index) => 480 + index * 30);
export type Deadline = { date?: Date; minutes: number };
export function matchesDeadline(deadline: Deadline, day?: Date) {
  return day && deadline.date ? isSameDay(day, deadline.date) : day === deadline.date;
}
export function availableMinute(value: number) {
  return deadlineMinutes.includes(value) && Math.floor(value / 60) !== 12;
}
export function defaultDeadline(): Deadline {
  return { date: scheduleToday, minutes: 600 };
}

export type BookingDraft = {
  name: string;
  members: string[];
  day?: Date;
  start: string;
  end: string;
  link: string;
  description: string;
};
export function emptyDraft(): BookingDraft {
  return {
    name: "",
    members: [members[2]],
    start: "09:00",
    end: "10:00",
    link: "",
    description: "",
  };
}

function validLink(text: string) {
  if (!/^https?:\/\/[^/?#]/i.test(text) || /[\s\\]/.test(text)) return false;
  try {
    const url = new URL(text);
    return Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function bookingErrors(draft: BookingDraft) {
  const errors: Partial<Record<keyof BookingDraft, string>> = {};
  if (!draft.name.trim()) errors.name = "Enter a schedule name.";
  if (!draft.members.length) errors.members = "Choose at least one member.";
  if (!draft.day || !isValid(draft.day)) errors.day = "Choose a date.";
  const quarter = /^(?:[01]\d|2[0-3]):(?:00|15|30|45)$/;
  if (!quarter.test(draft.start)) errors.start = "Choose a start time.";
  if (!quarter.test(draft.end) || draft.end <= draft.start)
    errors.end = "End time must be later than start time.";
  if (draft.link.trim() && !validLink(draft.link.trim()))
    errors.link = "Use an HTTP or HTTPS address without credentials.";
  return errors;
}
