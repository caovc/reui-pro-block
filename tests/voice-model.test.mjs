import assert from "node:assert/strict";
import { test } from "node:test";
import {
  pendingChatTurn,
  revealChatChunk,
  stopChatReply,
} from "../src/blocks/data/ai-chat-session.ts";
import {
  dictated,
  durationText,
  meetingById,
  meetingTime,
  startingSchedule,
  thursdayMetrics,
  times,
  updateSchedule,
} from "../src/blocks/data/voice-calendar.ts";
import {
  answerText,
  composeVoiceReply,
  confirmSlot,
  initialVoiceState,
  models,
  retryAnswer,
  sendTake,
  sendVoice,
  settlePlan,
  voiceTranscript,
} from "../src/blocks/data/voice-model.ts";

const meta = initialVoiceState().threads[0].turns[0].meta;
const current = (state) => state.threads.find((thread) => thread.id === state.activeId);
const latest = (state) => current(state).turns.at(-1);
const finish = (state) => revealChatChunk(state, true);

test("the opening request is a playable take and copies a complete trace and proposed changes", () => {
  const state = initialVoiceState();
  assert.deepEqual(
    state.threads.map((thread) => thread.title),
    ["Thursday reshuffle", "Design review recap", "Hiring loop times"],
  );
  assert.equal(current(state).turns[1].seconds, 18);
  assert.equal(durationText(18), "0:18");
  assert.equal(durationText(125.9), "2:05");
  assert.equal(durationText(-1), "0:00");
  const text = voiceTranscript(current(state), true);
  assert.match(text, /Voice note 0:18/);
  assert.match(text, /5 entries on Thursday/);
  assert.match(text, /Lunch With Sarah books at 12:00 PM/);
  assert.match(text, /Strategy Session moves to Friday, 3:00 PM/);
  assert.match(text, /Awaiting approval/);
  assert.equal(thursdayMetrics(state.schedule)[2][1], "2");
  assert.equal(meetingById("lunch", state.schedule).title, "Lunch With Sarah");
  assert.equal(
    state.schedule.some((meeting) => meeting.id === "lunch"),
    false,
  );
});

test("Ask and decline do not change the calendar, Act approves only an active proposal once", () => {
  const original = initialVoiceState();
  const frozen = structuredClone(original);
  assert.equal(settlePlan(original, "plan", "approved", "Ask"), original);
  assert.equal(settlePlan(original, "missing", "approved", "Act"), original);
  const other = { ...original, activeId: "review" };
  assert.equal(settlePlan(other, "plan", "approved", "Act"), other);
  const declined = settlePlan(original, "plan", "declined", "Act");
  assert.deepEqual(declined.schedule, startingSchedule);
  assert.equal(settlePlan(declined, "plan", "approved", "Act"), declined);
  const approved = settlePlan(original, "plan", "approved", "Act");
  assert.deepEqual(original, frozen);
  assert.deepEqual(
    approved.schedule.map((meeting) => [meeting.id, meetingTime(meeting)]),
    [
      ["design", "9:30 AM"],
      ["lunch", "12:00 PM"],
      ["sync", "1:30 PM"],
      ["roadmap", "2:30 PM"],
      ["omar", "4:00 PM"],
      ["strategy", "Friday, 3:00 PM"],
    ],
  );
  assert.match(latest(approved).body, /No invitations were sent/);
  assert.equal(thursdayMetrics(approved.schedule)[2][1], "0");
  assert.equal(settlePlan(approved, "plan", "approved", "Act"), approved);
  assert.equal(updateSchedule("lunch", approved.schedule), approved.schedule);
  assert.match(voiceTranscript(current(approved), true), /Sync With Maya moved to 1:30 PM/);
  const again = composeVoiceReply("Move lunch", meta, "Act", approved.schedule);
  assert.equal(again.kind, "text");
  assert.match(again.body, /already booked/);
});

test("a duplicate proposal across threads settles with the original without inserting twice", () => {
  const state = initialVoiceState();
  const repeated = finish(
    sendVoice({ ...state, activeId: "new" }, "Reschedule lunch", meta, "Act"),
  );
  const proposal = latest(repeated);
  assert.equal(proposal.reply.kind, "plan");
  const approved = settlePlan(repeated, proposal.id, "approved", "Act");
  assert.equal(approved.schedule.filter((item) => item.id === "lunch").length, 1);
  const old = { ...approved, activeId: "reshuffle" };
  assert.equal(current(old).turns.find((turn) => turn.id === "plan").reply.decision, "approved");
  assert.equal(settlePlan(old, "plan", "approved", "Act"), old);
});

test("simulated takes rotate without consuming a line on rejected input, pending or retry", () => {
  const state = initialVoiceState();
  assert.equal(sendTake(state, -1, meta, "Act"), state);
  assert.equal(sendTake(state, NaN, meta, "Act"), state);
  let next = state;
  for (let index = 0; index <= dictated.length; index++) {
    const pending = sendTake(next, index + 0.2, meta, "Act");
    const note = current(pending).turns.at(-2);
    assert.equal(note.body, dictated[index % dictated.length]);
    assert.equal(note.seconds, Math.max(1, index));
    assert.equal(pending.nextTake, index + 1);
    assert.equal(sendTake(pending, 20, meta, "Act"), pending);
    assert.equal(sendVoice(pending, "Another message", meta, "Ask"), pending);
    assert.equal(latest(pending).status, "pending");
    next = finish(pending);
    assert.equal(pendingChatTurn(next), undefined);
    assert.equal(latest(next).status, "complete");
  }
  const interrupted = stopChatReply(sendTake(state, 3.9, meta, "Act"));
  const id = latest(interrupted).id;
  assert.equal(latest(interrupted).status, "stopped");
  assert.equal(settlePlan(interrupted, id, "approved", "Act"), interrupted);
  const retried = finish(retryAnswer(interrupted, id, "Act"));
  assert.equal(latest(retried).version, 1);
  assert.equal(latest(retried).reply.plan, "roadmap");
  assert.equal(retried.nextTake, 1);
  const result = settlePlan(retried, id, "approved", "Act");
  assert.equal(meetingTime(meetingById("roadmap", result.schedule)), "4:30 PM");
  assert.deepEqual(
    result.schedule.filter((event) => event.id !== "roadmap"),
    startingSchedule.filter((event) => event.id !== "roadmap"),
  );
});

test("slot choice records a preference exactly once and leaves meetings untouched", () => {
  const pending = sendVoice(initialVoiceState(), "Find interview times", meta, "Act");
  const id = latest(pending).id;
  assert.equal(confirmSlot(pending, id, times[0]), pending);
  const ready = finish(pending);
  assert.equal(latest(ready).reply.kind, "slots");
  assert.equal(confirmSlot(ready, id, "Invalid"), ready);
  const selected = confirmSlot(ready, id, times[1]);
  assert.match(latest(selected).body, /Friday, 11:00 AM/);
  assert.equal(confirmSlot(selected, id, times[2]), selected);
  assert.equal(selected.schedule, ready.schedule);
});

test("meeting context, source preferences, model and mode change the local answer without leaking partial content", () => {
  const start = initialVoiceState();
  const query = (text, mode = "Act", options = meta) =>
    composeVoiceReply(text, options, mode, start.schedule);
  for (const [input, kind] of [
    ["How many hours?", "numbers"],
    ["Who's free?", "roster"],
    ["Check clashes", "trace"],
    ["Summarize design review", "recap"],
    ["Who owns the open thread", "callout"],
    ["Move lunch", "plan"],
    ["Draft a volunteer request.", "text"],
  ]) {
    assert.equal(query(input).kind, kind);
  }
  assert.match(query("Move lunch", "Ask").body, /Ask mode/);
  const context = { ...meta, contextIds: ["omar"] };
  const short = query("Tell me more.", "Act", context);
  const long = query("Tell me more.", "Act", { ...context, model: models[1].name });
  assert.match(short.body, /1:1 With Omar/);
  assert.ok(long.body.length > short.body.length);
  const thread = start.threads.find((entry) => entry.id === "review");
  assert.match(voiceTranscript(thread, true), /Q3 roadmap draft/);
  assert.doesNotMatch(voiceTranscript(thread, false), /Q3 roadmap draft/);
  const sent = sendVoice(start, "Tell me more.", context, "Act");
  context.contextIds.length = 0;
  assert.deepEqual(latest(sent).meta.contextIds, ["omar"]);
  assert.equal(answerText(latest(sent), true), "");
  const partial = revealChatChunk(sent);
  assert.equal(answerText(latest(partial), true), latest(partial).body.slice(0, 4));
  assert.match(voiceTranscript(current(partial), true), /1:1 With Omar/);
  assert.doesNotMatch(voiceTranscript(current(partial), true), /Check in with Omar/);
  assert.match(voiceTranscript(current(finish(partial)), true), /Check in with Omar/);
});
