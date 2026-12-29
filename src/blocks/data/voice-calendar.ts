export type Meeting = {
  id: string;
  title: string;
  start: number;
  duration: number;
  day: "Thursday" | "Friday";
  detail: string;
};
export const startingSchedule: Meeting[] = [
  {
    id: "design",
    title: "Design Review",
    day: "Thursday",
    start: 570,
    duration: 45,
    detail: "Resolve the empty state and list density.",
  },
  {
    id: "sync",
    title: "Sync With Maya",
    day: "Thursday",
    start: 690,
    duration: 60,
    detail: "Review the handoff with Maya Chen.",
  },
  {
    id: "strategy",
    title: "Strategy Session",
    day: "Thursday",
    start: 750,
    duration: 60,
    detail: "Priorities for next quarter with Jonas Weber.",
  },
  {
    id: "roadmap",
    title: "Roadmap Draft",
    day: "Thursday",
    start: 870,
    duration: 60,
    detail: "An hour of focus time for the launch draft.",
  },
  {
    id: "omar",
    title: "1:1 With Omar",
    day: "Thursday",
    start: 960,
    duration: 30,
    detail: "Check in with Omar Haddad on hiring.",
  },
];
const lunch: Meeting = {
  id: "lunch",
  title: "Lunch With Sarah",
  day: "Thursday",
  start: 720,
  duration: 60,
  detail: "Lunch with Sarah Chen.",
};
export const people = [
  { name: "Maya Chen", initials: "MC", status: "Free", detail: "Nothing booked until 4" },
  { name: "Omar Haddad", initials: "OH", status: "Free", detail: "Afternoons are open" },
  { name: "Jonas Weber", initials: "JW", status: "Maybe", detail: "A client call may run over" },
  { name: "Sarah Chen", initials: "SC", status: "Busy", detail: "In meetings after lunch" },
];
export const sources = [
  {
    name: "Design review notes",
    detail: "Edited 2 days ago",
    excerpt:
      "Use a text-only empty state. Defer density controls until 2.5. A reviewer still needs to own the keyboard pass.",
  },
  {
    name: "Q3 roadmap draft",
    detail: "Owned by Jonas",
    excerpt:
      "Jonas will put the list density controls into the 2.5 backlog and bring a prototype to Friday’s review.",
  },
];
export const times = ["Thursday, 10:30 AM", "Friday, 11:00 AM", "Friday, 2:00 PM"];
export const dictated = [
  "Move the roadmap draft to the end of the day so I can get that hour back.",
  "Who is free at 3 today?",
  "Give me some times for the next interview.",
  "How many hours are booked on Thursday?",
  "Summarize the design review notes.",
];

export type Plan = "lunch" | "roadmap";
type Change = { meeting: Meeting; insert: boolean };
export function changes(plan: Plan, schedule: Meeting[]): Change[] {
  const move = (id: string, day: Meeting["day"], start: number): Change[] => {
    const meeting = schedule.find((entry) => entry.id === id);
    if (!meeting || (meeting.day === day && meeting.start === start)) return [];
    return [{ meeting: { ...meeting, day, start }, insert: false }];
  };
  if (plan === "roadmap") return move("roadmap", "Thursday", 990);
  const insert = schedule.some((entry) => entry.id === lunch.id)
    ? []
    : [{ meeting: lunch, insert: true }];
  return [...insert, ...move("sync", "Thursday", 810), ...move("strategy", "Friday", 900)];
}

export function updateSchedule(plan: Plan, schedule: Meeting[]) {
  const moves = changes(plan, schedule);
  if (!moves.length) return schedule;
  return [
    ...schedule.filter((entry) => !moves.some((change) => change.meeting.id === entry.id)),
    ...moves.map((change) => change.meeting),
  ].sort((a, b) => (a.day === b.day ? a.start - b.start : a.day === "Thursday" ? -1 : 1));
}

export function meetingById(id: string, schedule: Meeting[]) {
  return schedule.find((entry) => entry.id === id) ?? (id === "lunch" ? lunch : undefined);
}

export function meetingTime(meeting: Meeting) {
  const { day, start } = meeting;
  return (
    (day === "Friday" ? "Friday, " : "") +
    (Math.floor(start / 60) % 12 || 12) +
    ":" +
    String(start % 60).padStart(2, "0") +
    (start >= 720 ? " PM" : " AM")
  );
}

export function durationText(seconds: number) {
  const elapsed = Math.max(0, Math.floor(seconds));
  return Math.floor(elapsed / 60) + ":" + String(elapsed % 60).padStart(2, "0");
}

export function thursdayMetrics(schedule: Meeting[]) {
  const today = schedule.filter((meeting) => meeting.day === "Thursday");
  const minutes = today.reduce((sum, meeting) => sum + meeting.duration, 0);
  return [
    ["Entries", String(today.length)],
    ["Time booked", Math.floor(minutes / 60) + "h " + (minutes % 60) + "m"],
    [
      "Lunch clashes",
      String(
        today.filter(
          (entry) =>
            entry.id !== lunch.id &&
            entry.start < lunch.start + lunch.duration &&
            entry.start + entry.duration > lunch.start,
        ).length,
      ),
    ],
  ];
}

export function planDescription(plan: Plan, schedule: Meeting[], approved = false) {
  return changes(plan, schedule).map(({ meeting, insert }) => {
    const verb = insert ? (approved ? "booked" : "books") : approved ? "moved" : "moves";
    const when = insert ? "at" : "to";
    return { meeting, detail: verb + " " + when + " " + meetingTime(meeting) + "." };
  });
}

export const calendarTrace = [
  ["Read the calendar", "5 entries on Thursday"],
  ["Found the clashes", "2 overlap lunch"],
  ["Checked the guests", "Maya and Jonas can move"],
];
