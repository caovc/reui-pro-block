import { useState } from "react";
import { useChatSession } from "./ai-chat-session";
import { useChatDraft } from "./ai-chat-draft";
import {
  initialAssistant,
  removeThread,
  restoreThread,
  toggleContext,
  type DemoAssistant,
  type RemovedThread,
} from "./assistant-model";

// The existing c-message-7 session handles streaming, stopping and votes.
// Each example supplies a local answer library and its own initial scope.
export function useAssistant(profile: DemoAssistant) {
  const defaults = profile.defaults ?? profile.sources.map((source) => source.id);
  const draft = useChatDraft(profile.model, defaults);
  const [removed, setRemoved] = useState<RemovedThread>();
  const [memory, setMemory] = useState(true);
  const session = useChatSession("new", {
    initialState: () => initialAssistant(profile),
    compose: (text, meta, version = 0) => ({
      kind: "text",
      body: profile.respond(text, meta, version).text,
    }),
  });
  function select(id: string) {
    if (id !== "new" && !session.state.threads.some((thread) => thread.id === id)) return;
    const next = session.state.threads.find((thread) => thread.id === id);
    const last = next?.turns.at(-1)?.meta;
    session.selectThread(id);
    draft.setValue("");
    draft.setContextIds(last ? [...last.contextIds] : memory ? draft.contextIds : defaults);
    if (last || !memory) draft.setModel(last?.model ?? profile.model);
  }
  function discard(id: string) {
    const { state, removed: record } = removeThread(session.state, id);
    if (!record) return;
    setRemoved(record);
    session.setState(state);
    if (record.wasActive) draft.setValue("");
  }
  function undo() {
    if (!removed) return;
    session.setState((current) => restoreThread(current, removed));
    setRemoved(undefined);
  }
  function send(input = draft.value) {
    const text = input.trim();
    if (!text || session.pending) return false;
    session.send(text, draft.meta);
    draft.setValue("");
    return true;
  }
  function toggle(id: string) {
    draft.setContextIds((ids) => toggleContext(ids, id));
  }
  return {
    profile,
    session,
    draft,
    memory,
    setMemory,
    select,
    send,
    toggle,
    discard,
    undo,
    removed,
    dismissUndo: () => setRemoved(undefined),
  };
}

export type AssistantController = ReturnType<typeof useAssistant>;
