// The column order is the key order consumed by the free ReUI Kanban.
// Cards have stable IDs. Their editable fields are stored as input strings so
// validation, cancel and undo never coerce partial dates or amounts.
export type Tone = "slate" | "amber" | "blue" | "rose" | "violet" | "green" | "ink";
export type CardData = { id: string; title: string; [field: string]: string };
export type CardSeed = { title: string; [field: string]: string };
export type Stage = {
  name: string;
  tone: Tone;
  add?: string;
  note?: string;
};
export type StageSeed = Stage & { folded?: boolean; cards: CardSeed[] };
export type Columns = Record<string, CardData[]>;
export type Board = {
  stages: Record<string, Stage>;
  columns: Columns;
  folded: string[];
};
export type Filter = { query: string; choice: string; owner: string };
export const allCards: Filter = { query: "", choice: "", owner: "" };

export function initialBoard(rows: StageSeed[], prefix: string): Board {
  const board: Board = { stages: {}, columns: {}, folded: [] };
  let serial = 701;
  for (const [index, { cards, folded, ...stage }] of rows.entries()) {
    const id = "lane-" + (index + 1);
    board.stages[id] = stage;
    board.columns[id] = cards.map((card) => ({ ...card, id: prefix + "-" + serial++ }));
    if (folded) board.folded.push(id);
  }
  return board;
}

export function nextCardId(board: Board, prefix: string) {
  const ids = Object.values(board.columns)
    .flat()
    .map(({ id }) => Number(id.split("-").at(-1)));
  return prefix + "-" + (Math.max(700, ...ids.filter(Number.isFinite)) + 1);
}

export function addStage(board: Board, name: string): Board {
  const label = name.trim();
  if (
    !label ||
    Object.values(board.stages).some((stage) => stage.name.toLowerCase() === label.toLowerCase())
  )
    return board;
  const id = "lane-" + (Object.keys(board.columns).length + 1);
  return {
    ...board,
    columns: { ...board.columns, [id]: [] },
    stages: { ...board.stages, [id]: { name: label, tone: "slate" } },
  };
}

export function foldLane(board: Board, lane: string, fold: boolean): Board {
  if (!board.stages[lane] || board.folded.includes(lane) === fold) return board;
  return {
    ...board,
    folded: fold ? [...board.folded, lane] : board.folded.filter((id) => id !== lane),
  };
}

export function visibleCards(board: Board, filter: Filter, facet: string): Columns {
  const query = filter.query.trim().toLowerCase();
  const view: Columns = {};
  for (const [lane, cards] of Object.entries(board.columns)) {
    view[lane] = cards.filter(
      (card) =>
        (!filter.choice || card[facet] === filter.choice) &&
        (!filter.owner || card.owner === filter.owner) &&
        (!query || Object.values(card).some((value) => value.toLowerCase().includes(query))),
    );
  }
  return view;
}

export function locate(columns: Columns, id: string) {
  for (const [lane, cards] of Object.entries(columns)) {
    const index = cards.findIndex((card) => card.id === id);
    if (index >= 0) return { lane, index, card: cards[index] };
  }
}

export function saveCard(board: Board, lane: string, card: CardData): Board {
  if (!board.columns[lane] || !card.title.trim()) return board;
  const existing = locate(board.columns, card.id);
  const columns = { ...board.columns };
  if (existing?.lane === lane) {
    columns[lane] = columns[lane].map((row) => (row.id === card.id ? card : row));
  } else {
    if (existing)
      columns[existing.lane] = columns[existing.lane].filter((row) => row.id !== card.id);
    columns[lane] = [...columns[lane], card];
  }
  return foldLane({ ...board, columns }, lane, false);
}

export function removeCard(board: Board, id: string): Board {
  const found = locate(board.columns, id);
  if (!found) return board;
  const remaining = board.columns[found.lane].filter((row) => row.id !== id);
  return { ...board, columns: { ...board.columns, [found.lane]: remaining } };
}

// Only the filtered projection participates in drag previews. At commit,
// preserve every hidden card in its current lane, and each unfiltered slot
// where possible. Reject duplicate/missing IDs or stale columns atomically.
export function commitOrder(board: Board, before: Columns, after: Columns): Board {
  const names = Object.keys(board.columns);
  const keys = Object.keys(after);
  if (keys.length !== names.length || keys.some((lane) => !board.columns[lane] || !before[lane]))
    return board;
  const expected = new Set(
    Object.values(before)
      .flat()
      .map((card) => card.id),
  );
  const pending = new Set(expected);
  const current = new Map(
    Object.values(board.columns)
      .flat()
      .map((card) => [card.id, card]),
  );
  for (const card of Object.values(after).flat()) {
    if (!current.has(card.id) || !pending.delete(card.id)) return board;
  }
  if (pending.size) return board;
  const columns: Columns = {};
  let changed = false;
  for (const [position, lane] of keys.entries()) {
    const queue = after[lane].map(({ id }) => current.get(id)!);
    let cursor = 0;
    const merged: CardData[] = [];
    for (const card of board.columns[lane]) {
      if (!expected.has(card.id)) merged.push(card);
      else if (cursor < queue.length) merged.push(queue[cursor++]);
    }
    columns[lane] = [...merged, ...queue.slice(cursor)];
    if (
      names[position] !== lane ||
      columns[lane].length !== board.columns[lane].length ||
      columns[lane].some((card, index) => card.id !== board.columns[lane][index]?.id)
    )
      changed = true;
  }
  return changed ? { ...board, columns } : board;
}

export function shiftColumn(board: Board, lane: string, direction: number): Board {
  const order = Object.keys(board.columns);
  const index = order.indexOf(lane);
  if (index < 0 || index + direction < 0 || index + direction >= order.length) return board;
  order.splice(index, 1);
  order.splice(index + direction, 0, lane);
  return {
    ...board,
    columns: Object.fromEntries(order.map((name) => [name, board.columns[name]])),
  };
}

export type Arrow = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown";

export function shiftCard(board: Board, view: Columns, id: string, key: Arrow): Board {
  const located = locate(view, id);
  if (!located) return board;
  const { lane, index, card } = located;
  const horizontal = key === "ArrowLeft" || key === "ArrowRight";
  const shift = key === "ArrowLeft" || key === "ArrowUp" ? -1 : 1;
  const order = Object.keys(view);
  const destination = horizontal ? order[order.indexOf(lane) + shift] : lane;
  if (!destination) return board;
  const target = horizontal ? Math.min(index, view[destination].length) : index + shift;
  if (!horizontal && (target < 0 || target >= view[lane].length)) return board;
  const moved = { ...view, [lane]: view[lane].filter((row) => row.id !== id) };
  moved[destination] = [...moved[destination]];
  moved[destination].splice(target, 0, card);
  return foldLane(commitOrder(board, view, moved), destination, false);
}

export type History = { current: Board; past: Board[]; future: Board[] };
export function historyFor(current: Board): History {
  return { current, past: [], future: [] };
}

export function record(history: History, next: Board): History {
  if (history.current === next) return history;
  return { current: next, past: [...history.past.slice(-29), history.current], future: [] };
}

export function rewind(history: History, redo = false): History {
  const { current, past, future } = history;
  if (redo) {
    if (!future.length) return history;
    return { current: future[0], past: [...past, current], future: future.slice(1) };
  }
  if (!past.length) return history;
  return { current: past[past.length - 1], past: past.slice(0, -1), future: [current, ...future] };
}

export type FieldSpec = {
  key: string;
  label: string;
  initial: string;
  kind?: "text" | "number" | "date" | "datetime-local" | "textarea" | "rating" | "select";
  options?: readonly string[];
  min?: number;
  max?: number;
  optional?: boolean;
};

export function field(
  key: string,
  label: string,
  initial: string,
  kind: FieldSpec["kind"] = "text",
): FieldSpec {
  return { key, label, initial, kind };
}

export function choice(key: string, label: string, options: readonly string[]): FieldSpec {
  return { key, label, initial: options[0], kind: "select", options };
}

export function quantity(
  key: string,
  label: string,
  initial = 0,
  max = 999999999,
  min = 0,
): FieldSpec {
  return { key, label, initial: String(initial), kind: "number", min, max };
}

export const team = [
  "Rea Bryant",
  "Nico Stone",
  "Kami Deen",
  "Ari Reed",
  "Jess Liu",
  "Milo Singh",
  "Sky Cole",
  "Bo West",
];
export const ownerField = choice("owner", "Owner", team);

export function draftCard(fields: FieldSpec[], id: string): CardData {
  return {
    ...Object.fromEntries(fields.map((item) => [item.key, item.initial])),
    id,
    title: "",
  };
}

export function validateCard(card: CardData, fields: FieldSpec[]) {
  if (!card.title.trim()) return { key: "title", message: "Enter a title." };
  for (const spec of fields) {
    const value = card[spec.key]?.trim();
    if (!value) {
      if (spec.optional) continue;
      return { key: spec.key, message: "Enter " + spec.label.toLowerCase() + "." };
    }
    if (spec.options && !spec.options.includes(value)) {
      return { key: spec.key, message: "Choose " + spec.label.toLowerCase() + "." };
    }
    if (spec.kind === "number" || spec.kind === "rating") {
      const amount = Number(value);
      const min = spec.min ?? 0;
      const max = spec.max ?? 999999999;
      if (!Number.isInteger(amount) || amount < min || amount > max) {
        return {
          key: spec.key,
          message: spec.label + " must be a whole number from " + min + " to " + max + ".",
        };
      }
    }
    if (
      (spec.kind === "date" || spec.kind === "datetime-local") &&
      !Number.isFinite(Date.parse(value))
    ) {
      return { key: spec.key, message: "Enter a valid date." };
    }
  }
  return null;
}

const dayMs = 86400000;
export function dayFromNow(offset: number, now = Date.now()) {
  return new Date(now + offset * dayMs).toISOString().slice(0, 10);
}
export function daysLeft(date: string, now = Date.now()) {
  return Math.round((Date.parse(date.slice(0, 10)) - Date.parse(dayFromNow(0, now))) / dayMs);
}
export function dayLabel(date: string, year = false) {
  return new Date(date.slice(0, 10)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: year ? "numeric" : undefined,
    timeZone: "UTC",
  });
}
export function dollars(amount: string, decimals = 0) {
  return Number(amount).toLocaleString("en-US", {
    currency: "USD",
    style: "currency",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
