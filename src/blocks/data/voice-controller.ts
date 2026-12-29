import { useCallback, useState } from "react";
import { useChatDraft } from "./ai-chat-draft";
import { useChatSession } from "./ai-chat-session";
import { toggleContext } from "./assistant-model";
import {
  confirmSlot,
  initialVoiceState,
  models,
  retryAnswer,
  sendTake,
  sendVoice,
  settlePlan,
  type Mode,
  type VoiceSession,
  type VoiceTurn,
  type Decision,
} from "./voice-model";

export function useVoiceController() {
  const session = useChatSession("reshuffle", { initialState: initialVoiceState });
  const draft = useChatDraft(models[0].name);
  const [mode, setMode] = useState<Mode>("Act");
  const [showSources, setShowSources] = useState(true);
  const [recording, setRecording] = useState<number | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);

  // The generic session owns streaming, reveal, stop and selection. Voice-specific
  // actions preserve its state plus the local calendar and simulated take index.
  const state = session.state as VoiceSession;
  const update = (action: (current: VoiceSession) => VoiceSession) => {
    session.setState((current) => action(current as VoiceSession));
  };
  const busy = Boolean(session.pending);
  const capturing = recording !== null;
  const meta = { ...draft.meta, contextIds: [...draft.contextIds] };

  const interrupt = useCallback(() => {
    setRecording(null);
    setPlaying(null);
  }, []);
  function selectThread(id: string) {
    interrupt();
    session.selectThread(id);
    draft.prepare("");
  }
  function submit(text = draft.value, previous?: VoiceTurn) {
    if (!text.trim() || busy || capturing) return;
    const context = previous ? { ...meta, contextIds: previous.meta.contextIds } : meta;
    update((current) => sendVoice(current, text, context, mode, previous?.seconds));
    draft.prepare("");
  }
  function start() {
    if (busy || capturing || draft.value.trim()) return;
    setPlaying(null);
    setRecording(Date.now());
  }
  function finish() {
    if (recording === null) return;
    const seconds = (Date.now() - recording) / 1000;
    setRecording(null);
    update((current) => sendTake(current, seconds, meta, mode));
    draft.prepare("");
  }
  return {
    session,
    draft,
    state,
    mode,
    setMode,
    showSources,
    setShowSources,
    playing,
    setPlaying,
    busy,
    recording,
    capturing,
    start,
    finish,
    interrupt,
    selectThread,
    submit,
    cancel: () => {
      setRecording(null);
      draft.prepare(draft.value, draft.contextIds);
    },
    clear: () => {
      interrupt();
      session.clearThread();
      draft.prepare("");
    },
    toggleMeeting: (id: string) => draft.setContextIds((ids) => toggleContext(ids, id)),
    retry: (id: string) => update((current) => retryAnswer(current, id, mode)),
    resolve: (id: string, decision: Decision) =>
      update((current) => settlePlan(current, id, decision, mode)),
    choose: (id: string, slot: string) => update((current) => confirmSlot(current, id, slot)),
  };
}
export type VoiceController = ReturnType<typeof useVoiceController>;
