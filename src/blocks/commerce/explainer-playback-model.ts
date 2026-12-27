export type PauseReason = "pointer" | "focus" | "dialog" | "manual" | "hidden" | "motion";

type Playback = {
  index: number;
  count: number;
  dwell: number;
  lastDwell: number;
  deadline: number | null;
  remaining: number;
  held: PauseReason[];
};

type PlaybackAction =
  | { type: "select"; index: number; now: number }
  | { type: "tick"; now: number }
  | { type: "pause"; reason: PauseReason; active: boolean; now: number };

// Start only once the mounted document and the user's motion policy are known.
export function initialTour({
  count,
  dwell,
  lastDwell = dwell,
}: {
  count: number;
  dwell: number;
  lastDwell?: number;
}): Playback {
  return {
    index: 0,
    count,
    dwell,
    lastDwell,
    deadline: null,
    remaining: dwell,
    held: ["hidden", "motion"],
  };
}

export function updateTour(state: Playback, action: PlaybackAction): Playback {
  const { deadline, dwell, held, count } = state;
  const { now } = action;
  if (action.type === "pause") {
    if (held.includes(action.reason) === action.active) return state;
    if (action.active) {
      return {
        ...state,
        held: [...held, action.reason],
        deadline: null,
        remaining: deadline === null ? state.remaining : Math.max(0, deadline - now),
      };
    }
    const next = held.filter((reason) => reason !== action.reason);
    return {
      ...state,
      held: next,
      deadline: next.length || dwell <= 0 || count < 2 ? null : now + state.remaining,
    };
  }

  if (action.type === "tick" && (deadline === null || now < deadline)) return state;
  const index = action.type === "select" ? action.index : (state.index + 1) % count;
  if (!Number.isInteger(index) || index < 0 || index >= count) return state;
  const remaining = index === count - 1 ? state.lastDwell : dwell;
  return { ...state, index, remaining, deadline: deadline === null ? null : now + remaining };
}
