import type { BlockMeta } from "@/data/types";

const entries = {
  "event-calendar-1": "agenda-personal",
  "event-calendar-2": "agenda-personal",
  "event-calendar-3": "agenda-personal",
  "event-calendar-4": "agenda-roster",
  "event-calendar-5": "agenda-clinic",
  "event-calendar-6": "agenda-deals",
  "kanban-board-1": "board-bugs",
  "kanban-board-2": "board-workflow",
  "kanban-board-3": "board-sales",
  "kanban-board-4": "board-roadmap",
  "kanban-board-5": "board-progress",
  "kanban-board-6": "board-support",
  "kanban-board-7": "board-renewals",
  "kanban-board-8": "board-release",
  "kanban-board-9": "board-recruiting",
  "kanban-board-10": "board-access",
  "timeline-1": "history-activation",
  "timeline-2": "history-rollout",
  "timeline-3": "history-finance",
  "timeline-4": "history-team",
  "timeline-5": "history-changelog",
  "timeline-6": "history-approval",
  "timeline-7": "history-dropdown",
  "timeline-8": "history-sheet",
  "timeline-9": "history-sheet",
} as const;
export type PlanningModule = (typeof entries)[keyof typeof entries];

export function planningModule({ id }: BlockMeta) {
  return Object.hasOwn(entries, id) ? entries[id as keyof typeof entries] : undefined;
}
