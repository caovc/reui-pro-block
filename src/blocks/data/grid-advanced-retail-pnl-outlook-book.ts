// One immutable raw book shared by the independent block and mounted workspaces.
import {
  createPnlLines,
  pnlMonths,
  pnlSections,
  type PnlLine,
  type PnlConfidence,
} from "./grid-advanced-retail-pnl-outlook-data.ts";
import { applyPnlWrites } from "./grid-advanced-retail-pnl-outlook-model.ts";

export type PnlBookWriteDetails = {
  changes: readonly { rowId: string; columnId: string; value: unknown }[];
  rejected: readonly unknown[];
};
type LinePatch = Partial<Pick<PnlLine, "name" | "owner" | "section">>;
export type PnlNewLineDraft = Pick<PnlLine, "name" | "owner" | "section"> & {
  forecast?: Partial<Record<9 | 10 | 11, number>>;
  confidence?: PnlConfidence;
};
export interface PnlBookState {
  lines: PnlLine[];
  sequence: number;
  feedback: { id: number; error: boolean; message: string } | null;
}
export type PnlBookAction =
  | { type: "write"; details: PnlBookWriteDetails }
  | { type: "confidence"; id: string; value: PnlConfidence }
  | { type: "update"; id: string; patch: LinePatch }
  | { type: "remove"; id: string }
  | { type: "note"; id: string; noteId: string; text: string; createdAt: string }
  | { type: "add"; id: string; line: PnlNewLineDraft }
  | { type: "reset" };

export const createPnlBook = (): PnlBookState => ({
  lines: createPnlLines(),
  sequence: 0,
  feedback: null,
});
function withFeedback(
  state: PnlBookState,
  lines: PnlLine[],
  message: string,
  error = false,
): PnlBookState {
  const id = state.sequence + 1;
  return { lines, sequence: id, feedback: { id, error, message } };
}

/** One raw book reducer; native edits and local panels cannot diverge. */
export function reducePnlBook(state: PnlBookState, action: PnlBookAction): PnlBookState {
  if (action.type === "reset") return createPnlBook();
  if (action.type === "write") {
    const result = applyPnlWrites(state.lines, action.details.changes);
    const rejected = result.rejected + action.details.rejected.length;
    if (rejected) {
      return withFeedback(
        state,
        result.lines,
        `${rejected} values rejected. Closed months and calculated rows are read-only; forecast amounts must be finite numbers.`,
        true,
      );
    }
    return result.lines === state.lines
      ? state
      : withFeedback(state, result.lines, "Forecast updated in this local demo.");
  }
  if (action.type === "add") {
    const name = action.line.name.trim();
    const owner = action.line.owner.trim();
    if (!name || !owner || !pnlSections.some((section) => section.id === action.line.section))
      return state;
    if (!action.id || state.lines.some((line) => line.id === action.id)) return state;
    if (action.line.confidence && !["high", "medium", "low"].includes(action.line.confidence))
      return state;
    if (
      action.line.forecast &&
      Object.entries(action.line.forecast).some(
        ([month, value]) =>
          !["9", "10", "11"].includes(month) ||
          typeof value !== "number" ||
          !Number.isFinite(value),
      )
    )
      return state;
    const zeros = () => pnlMonths.map(() => 0);
    const line: PnlLine = {
      id: action.id,
      name,
      section: action.line.section,
      owner,
      confidence: action.line.confidence ?? "medium",
      budget: zeros(),
      actual: zeros(),
      forecast: pnlMonths.map(({ index, forecast }) =>
        forecast ? (action.line.forecast?.[index as 9 | 10 | 11] ?? 0) : 0,
      ),
      prior: zeros(),
      notes: [],
    };
    return withFeedback(state, [...state.lines, line], "Line added to this local statement.");
  }
  const current = state.lines.find((line) => line.id === action.id);
  if (!current) return state;
  if (action.type === "remove") {
    return withFeedback(
      state,
      state.lines.filter((line) => line.id !== action.id),
      "Line removed from this local statement.",
    );
  }
  let next: PnlLine;
  if (action.type === "confidence") {
    if (!["high", "medium", "low"].includes(action.value)) return state;
    if (current.confidence === action.value) return state;
    next = { ...current, confidence: action.value };
  } else if (action.type === "note") {
    const text = action.text.trim();
    if (!text) return state;
    next = {
      ...current,
      notes: [
        ...current.notes,
        { id: action.noteId, text, author: current.owner, createdAt: action.createdAt },
      ],
    };
  } else {
    const name = action.patch.name?.trim() ?? current.name;
    const owner = action.patch.owner?.trim() ?? current.owner;
    const section = action.patch.section ?? current.section;
    if (!name || !owner || !pnlSections.some((item) => item.id === section)) return state;
    next = { ...current, name, owner, section };
  }
  return withFeedback(
    state,
    state.lines.map((line) => (line.id === next.id ? next : line)),
    action.type === "note" ? "Note added in this local demo." : "Line updated in this local demo.",
  );
}
