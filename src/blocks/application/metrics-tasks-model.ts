export const taskPeriods = [
  { label: "All Time", done: 1489, backlog: 68, active: 34, review: 12 },
  { label: "This Month", done: 96, backlog: 28, active: 14, review: 8 },
  { label: "Last Month", done: 108, backlog: 12, active: 9, review: 6 },
  { label: "This Year", done: 781, backlog: 44, active: 23, review: 11 },
  { label: "Last Year", done: 635, backlog: 21, active: 9, review: 1 },
];

type OpenTasks = Pick<(typeof taskPeriods)[number], "backlog" | "active" | "review">;

// Local demo estimate for two teammates working eight-hour days, five days a week.
// Starting a task takes four hours, finishing one takes two, and review takes one.
export function estimateWork({ backlog, active, review }: OpenTasks) {
  const hours = Math.ceil((backlog * 4 + active * 2 + review) / 2);
  const parts = [
    [Math.floor(hours / 40), "w"],
    [Math.floor((hours % 40) / 8), "d"],
    [hours % 8, "h"],
  ] as const;
  return (
    parts
      .filter(([value]) => value > 0)
      .map(([value, unit]) => value + unit)
      .join(" ") || "Complete"
  );
}
