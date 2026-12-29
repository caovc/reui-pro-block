import {
  pendingChatTurn,
  regenerateChatReply,
  sendChatMessage,
  updateChatTurn,
  type ChatMeta,
  type ChatState,
  type ChatThread,
  type ChatTurn,
} from "./ai-chat-session.ts";
import { displayedText, transcript } from "./assistant-model.ts";
import {
  calendarTrace,
  changes,
  dictated,
  durationText,
  meetingById,
  meetingTime,
  people,
  planDescription,
  sources,
  startingSchedule,
  thursdayMetrics,
  times,
  updateSchedule,
  type Meeting,
  type Plan,
} from "./voice-calendar.ts";

export const models = [
  { name: "Swift 2.4", description: "Quick replies" },
  { name: "Studio 2.4", description: "Reads the whole calendar" },
];
export type Mode = "Ask" | "Act";
export type Decision = "approved" | "declined";
type Reply =
  | { kind: "text" | "trace" | "roster" | "recap" | "callout"; body: string }
  | { kind: "numbers"; body: string; rows: string[][] }
  | { kind: "slots"; body: string; selected?: string }
  | { kind: "plan"; body: string; plan: Plan; decision?: Decision };
export type VoiceTurn = ChatTurn & { seconds?: number; reply?: Reply };
export type VoiceSession = ChatState & { schedule: Meeting[]; nextTake: number };

const seedMeta: ChatMeta = {
  model: models[0].name,
  contextIds: [],
  effort: "Instant",
  webSearch: false,
  thinking: false,
};
const welcome = "Welcome back. How can I help?";
const firstNote =
  "I'm meeting Sarah for lunch at noon on Thursday. Can you move things around to make room?";
const review = "What did we decide in the design review?";
const hiring = "Who is free at 3 today?";

function suggestion(schedule: Meeting[], plan: Plan, mode: Mode): Reply {
  const updates = changes(plan, schedule);
  if (!updates.length)
    return {
      kind: "text",
      body:
        plan === "roadmap"
          ? "Roadmap Draft is already at 4:30 PM."
          : "Lunch With Sarah is already booked for Thursday at noon.",
    };
  if (mode === "Ask")
    return {
      kind: "text",
      body:
        "In Ask mode I can suggest a change. " +
        planDescription(plan, schedule)
          .map(({ meeting, detail }) => meeting.title + " " + detail)
          .join(" ") +
        " Switch to Act to request approval.",
    };
  return {
    kind: "plan",
    plan,
    body: plan === "roadmap" ? "One move frees up that hour." : "Here is what I would move.",
  };
}

export function composeVoiceReply(
  input: string,
  meta: ChatMeta,
  mode: Mode,
  schedule: Meeting[],
  version = 0,
): Reply {
  const prompt = input.toLowerCase();
  const detailed = meta.model === models[1].name;
  const attached = meta.contextIds
    .map((id) => meetingById(id, schedule))
    .filter((meeting): meeting is Meeting => Boolean(meeting));
  if (/move|shift|push|reschedule|make room|reshuffle|book lunch/.test(prompt)) {
    if (/roadmap/.test(prompt) || meta.contextIds.includes("roadmap"))
      return suggestion(schedule, "roadmap", mode);
    if (/lunch|noon|sarah|reshuffle/.test(prompt) || meta.contextIds.includes("lunch"))
      return suggestion(schedule, "lunch", mode);
  }
  if (/who (is|can)|who's|roster|available people|attendance/.test(prompt))
    return {
      kind: "roster",
      body: version ? "Here’s the latest availability for 3 PM." : "At 3 PM on Thursday",
    };
  if (
    /time slots|suggest times|some times|interview|when can|find a time|availability/.test(prompt)
  )
    return {
      kind: "slots",
      body: "These half-hour windows are open. Which should I keep as your pick?",
    };
  if (/hours|how many|counts|totals|breakdown|numbers/.test(prompt))
    return { kind: "numbers", body: "Thursday at a glance", rows: thursdayMetrics(schedule) };
  if (/send this|message the team|share this|open thread|owner|follow.up/.test(prompt))
    return {
      kind: "callout",
      body: "The keyboard review still needs an owner. You can ask the team for a volunteer.",
    };
  if (
    /design|recap|decide|decisions/.test(prompt) ||
    (meta.contextIds.includes("design") && attached.length === 1)
  ) {
    return {
      kind: "recap",
      body:
        (version ? "In brief, " : "The 45-minute review settled two things. ") +
        "The empty state will use text alone, and the list density control moves to 2.5. The keyboard review still has no owner.",
    };
  }
  if (attached.length) {
    return {
      kind: "text",
      body:
        attached
          .map(
            (meeting) =>
              meeting.title +
              " · " +
              meetingTime(meeting) +
              " · " +
              meeting.duration +
              " min. " +
              meeting.detail,
          )
          .join("\n") +
        (detailed ? "\n" + thursdayMetrics(schedule)[1][1] + " booked on Thursday." : ""),
    };
  }
  if (/check|conflicts|clash|trace/.test(prompt) && changes("lunch", schedule).length)
    return { kind: "trace", body: "The morning can stay intact. Only two meetings overlap lunch." };
  if (/calendar|schedule|agenda|thursday/.test(prompt))
    return {
      kind: "text",
      body: schedule.map((meeting) => meeting.title + " · " + meetingTime(meeting)).join("\n"),
    };
  if (/draft.*volunteer/.test(prompt))
    return {
      kind: "text",
      body: "Draft for your team\nCould someone take the keyboard review before Friday? Please add your name to the design notes. No message was sent.",
    };
  return {
    kind: "text",
    body:
      (version
        ? "Another idea is to check availability at 3 or ask for time slots."
        : "I can check your calendar, find interview times or summarize the design review.") +
      (detailed ? " Thursday has " + thursdayMetrics(schedule)[0][1] + " calendar entries." : ""),
  };
}

function turn(
  id: string,
  role: ChatTurn["role"],
  content: string | Reply,
  seconds?: number,
): VoiceTurn {
  const body = typeof content === "string" ? content : content.body;
  return {
    id,
    role,
    body,
    meta: seedMeta,
    revealed: body.length,
    status: "complete",
    vote: null,
    version: 0,
    kind: "text",
    seconds,
    reply: typeof content === "string" ? undefined : content,
  };
}

export function initialVoiceState(): VoiceSession {
  const calendar = startingSchedule.map((entry) => ({ ...entry }));
  const reply = (input: string) => composeVoiceReply(input, seedMeta, "Act", calendar);
  return {
    activeId: "reshuffle",
    nextId: 1,
    nextTake: 0,
    schedule: calendar,
    threads: [
      {
        id: "reshuffle",
        title: "Thursday reshuffle",
        group: "Today",
        pinned: false,
        turns: [
          turn("hello", "assistant", welcome),
          turn("lunch-request", "user", firstNote, 18),
          turn("check", "assistant", reply("Check the clashes")),
          turn("plan", "assistant", reply(firstNote)),
        ],
      },
      {
        id: "review",
        title: "Design review recap",
        group: "Earlier",
        pinned: false,
        turns: [turn("review-q", "user", review), turn("review-a", "assistant", reply(review))],
      },
      {
        id: "hiring",
        title: "Hiring loop times",
        group: "Earlier",
        pinned: false,
        turns: [turn("hiring-q", "user", hiring), turn("hiring-a", "assistant", reply(hiring))],
      },
    ],
  };
}

// Keep streaming and cancellation in the shared ReUI c-message-7 session.
// Only a voice duration and a structured reply are added to its regular turns.
export function sendVoice(
  state: VoiceSession,
  input: string,
  meta: ChatMeta,
  mode: Mode,
  seconds?: number,
): VoiceSession {
  if (!input.trim() || pendingChatTurn(state)) return state;
  const reply = composeVoiceReply(input.trim(), meta, mode, state.schedule);
  const sent = sendChatMessage(state, input, meta, () => ({ kind: "text", body: reply.body }));
  const turns = sent.threads.find((thread) => thread.id === sent.activeId)?.turns;
  const question = turns?.at(-2);
  const answer = turns?.at(-1);
  if (!question || !answer) return state;
  const timed =
    seconds === undefined
      ? sent
      : updateChatTurn(sent, question.id, (current) => ({ ...current, seconds }));
  return { ...state, ...updateChatTurn(timed, answer.id, (current) => ({ ...current, reply })) };
}

export function sendTake(
  state: VoiceSession,
  elapsed: number,
  meta: ChatMeta,
  mode: Mode,
): VoiceSession {
  if (!Number.isFinite(elapsed) || elapsed < 0) return state;
  const next = sendVoice(
    state,
    dictated[state.nextTake % dictated.length],
    meta,
    mode,
    Math.max(1, Math.floor(elapsed)),
  );
  return next === state ? state : { ...next, nextTake: state.nextTake + 1 };
}

function activeTurn(state: VoiceSession, id: string): VoiceTurn | undefined {
  return state.threads
    .find((thread) => thread.id === state.activeId)
    ?.turns.find((item) => item.id === id);
}

export function retryAnswer(state: VoiceSession, id: string, mode: Mode): VoiceSession {
  const target = activeTurn(state, id);
  if (
    !target ||
    target.role !== "assistant" ||
    (target.reply?.kind === "plan" && target.status !== "stopped") ||
    pendingChatTurn(state)
  )
    return state;
  const thread = state.threads.find((item) => item.id === state.activeId);
  const question = thread?.turns
    .slice(0, thread.turns.indexOf(target))
    .findLast((item) => item.role === "user");
  if (!question) return state;
  const reply =
    target.reply?.kind === "trace"
      ? {
          kind: "trace" as const,
          body: "I checked both overlaps again. There’s room to keep the morning unchanged.",
        }
      : composeVoiceReply(question.body, target.meta, mode, state.schedule, target.version + 1);
  const next = regenerateChatReply(state, id, () => ({ kind: "text", body: reply.body }));
  return { ...state, ...updateChatTurn(next, id, (current) => ({ ...current, reply })) };
}

function appendConfirmation(state: VoiceSession, text: string): VoiceSession {
  const note = turn("confirmation-" + state.nextId, "assistant", text);
  return {
    ...state,
    nextId: state.nextId + 1,
    threads: state.threads.map((thread) =>
      thread.id === state.activeId ? { ...thread, turns: [...thread.turns, note] } : thread,
    ),
  };
}

export function settlePlan(
  state: VoiceSession,
  id: string,
  decision: Decision,
  mode: Mode,
): VoiceSession {
  const target = activeTurn(state, id);
  const reply = target?.reply;
  if (!target || target.status !== "complete" || reply?.kind !== "plan" || reply.decision)
    return state;
  const approve = decision === "approved";
  if (approve && (mode === "Ask" || !changes(reply.plan, state.schedule).length)) return state;
  // An approved change also settles duplicate proposals in other threads.
  const threads = state.threads.map((thread) => ({
    ...thread,
    turns: thread.turns.map((item: VoiceTurn) => {
      if (item.reply?.kind !== "plan" || item.reply.decision || item.reply.plan !== reply.plan)
        return item;
      if (!approve && item.id !== id) return item;
      return { ...item, reply: { ...item.reply, decision } };
    }),
  }));
  const schedule = approve ? updateSchedule(reply.plan, state.schedule) : state.schedule;
  const text = !approve
    ? "I left the calendar unchanged."
    : reply.plan === "roadmap"
      ? "Roadmap Draft moved to 4:30 PM in this demo calendar."
      : "Lunch With Sarah is booked. Sync With Maya and Strategy Session moved in this demo calendar. No invitations were sent.";
  return appendConfirmation({ ...state, threads, schedule }, text);
}

export function confirmSlot(state: VoiceSession, id: string, choice: string): VoiceSession {
  const target = activeTurn(state, id);
  const reply = target?.reply;
  if (
    !target ||
    target.status !== "complete" ||
    reply?.kind !== "slots" ||
    reply.selected ||
    !times.includes(choice)
  )
    return state;
  const next = updateChatTurn(state, id, (current) => ({
    ...current,
    reply: { ...reply, selected: choice },
  }));
  return appendConfirmation(
    { ...state, ...next },
    choice + " is your preferred slot. No event was booked.",
  );
}

export function answerText(turn: VoiceTurn, showSources: boolean) {
  const body = displayedText(turn);
  const reply = turn.reply;
  if (turn.status !== "complete" || !reply) return body;
  const lines = [body];
  if (reply.kind === "trace") lines.unshift(...calendarTrace.map((row) => row.join(" · ")));
  if (reply.kind === "plan") {
    for (const { meeting, detail } of planDescription(
      reply.plan,
      startingSchedule,
      reply.decision === "approved",
    ))
      lines.push(meeting.title + " " + detail);
    lines.push(reply.decision ?? "Awaiting approval");
  }
  if (reply.kind === "recap" && showSources) lines.push(...sources.map((entry) => entry.name));
  if (reply.kind === "slots") lines.push(...(reply.selected ? [reply.selected] : times));
  if (reply.kind === "roster")
    lines.push(...people.map((person) => person.name + " · " + person.status));
  if (reply.kind === "numbers") lines.push(...reply.rows.map((row) => row.join(" · ")));
  return lines.join("\n");
}

export function voiceTranscript(thread: ChatThread, showSources: boolean) {
  return transcript({
    ...thread,
    turns: thread.turns.map((turn: VoiceTurn) => {
      const metadata =
        turn.role === "user"
          ? turn.meta.contextIds
              .map((id) => meetingById(id, startingSchedule)?.title)
              .filter(Boolean)
          : [];
      if (turn.seconds !== undefined) metadata.unshift("Voice note " + durationText(turn.seconds));
      const body = [...metadata, answerText(turn, showSources)].join("\n");
      return { ...turn, body, revealed: body.length };
    }),
  });
}
