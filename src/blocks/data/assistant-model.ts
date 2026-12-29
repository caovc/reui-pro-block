import {
  stopChatReply,
  type ChatMeta,
  type ChatState,
  type ChatThread,
  type ChatTurn,
} from "./ai-chat-session.ts";

export type SourceChoice = {
  id: string;
  label: string;
  detail?: string;
  kind?: "sheet" | "file" | "code" | "book" | "data" | "page";
};

export type SampleThread = {
  id: string;
  title: string;
  group: "Today" | "Earlier";
  time: string;
  pinned?: boolean;
  prompts: string[];
};

export type ResponsePlan = {
  text: string;
  view?: string;
  read?: string[];
  followups?: string[];
};

export type DemoAssistant = {
  sources: SourceChoice[];
  defaults?: string[];
  samples: SampleThread[];
  start?: string;
  model: string;
  respond: (text: string, meta: ChatMeta, version: number) => ResponsePlan;
};

export function initialAssistant(profile: DemoAssistant): ChatState {
  const inputs = profile.defaults ?? profile.sources.map(({ id }) => id);
  const threads: ChatThread[] = profile.samples.map(({ id, title, group, pinned, prompts }) => {
    const turns: ChatTurn[] = [];
    for (const [index, prompt] of prompts.entries()) {
      const meta: ChatMeta = {
        contextIds: [...inputs],
        model: profile.model,
        effort: "Instant",
        webSearch: false,
        thinking: false,
      };
      const response = profile.respond(prompt, meta, 0);
      for (const role of ["user", "assistant"] as const) {
        const body = role === "user" ? prompt : response.text;
        turns.push({
          id: [id, index, role].join("-"),
          role,
          body,
          revealed: body.length,
          status: "complete",
          vote: null,
          version: 0,
          meta,
          kind: "text",
        });
      }
    }
    return { id, title, group, pinned: pinned ?? false, turns };
  });
  const activeId = threads.find((thread) => thread.id === profile.start)?.id ?? "new";
  return { activeId, threads, nextId: 1 };
}

export function toggleContext(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id];
}

export function displayedText(turn: ChatTurn) {
  return turn.body.slice(0, turn.revealed);
}

export function transcript(thread: ChatThread) {
  return [
    thread.title,
    ...thread.turns.map((turn) =>
      [
        turn.role === "user" ? "You" : turn.meta.model,
        displayedText(turn),
        ...(turn.status === "stopped" ? ["[Stopped]"] : []),
      ].join("\n"),
    ),
  ].join("\n\n");
}

export type RemovedThread = { thread: ChatThread; index: number; wasActive: boolean };

export function removeThread(
  state: ChatState,
  id: string,
): { state: ChatState; removed?: RemovedThread } {
  const index = state.threads.findIndex((thread) => thread.id === id);
  if (index < 0) return { state };
  const wasActive = state.activeId === id;
  const ready = wasActive ? stopChatReply(state) : state;
  const removed = { index, thread: ready.threads[index], wasActive };
  return {
    state: {
      ...ready,
      activeId: wasActive ? "new" : ready.activeId,
      threads: ready.threads.filter((thread) => thread.id !== id),
    },
    removed,
  };
}

export function restoreThread(state: ChatState, removed: RemovedThread): ChatState {
  if (state.threads.some((thread) => thread.id === removed.thread.id)) return state;
  const threads = [...state.threads];
  threads.splice(removed.index, 0, removed.thread);
  return {
    ...state,
    threads,
    activeId: removed.wasActive && state.activeId === "new" ? removed.thread.id : state.activeId,
  };
}

export function threadGroups(threads: ChatThread[], filter: string, search: string) {
  const query = search.trim().toLocaleLowerCase();
  const matches = threads.filter(
    (thread) =>
      !query ||
      thread.title.toLocaleLowerCase().includes(query) ||
      thread.turns.some((turn) => displayedText(turn).toLocaleLowerCase().includes(query)),
  );
  return ["Pinned", "Today", "Earlier"]
    .filter((group) => filter === "All" || filter === group)
    .map((group) => ({
      group,
      entries: matches.filter((thread) =>
        group === "Pinned"
          ? thread.pinned
          : thread.group === group && (filter !== "All" || !thread.pinned),
      ),
    }))
    .filter((section) => section.entries.length);
}
