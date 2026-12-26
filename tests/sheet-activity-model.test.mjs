import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  initialThread,
  threadLink,
  updateThread,
} from "../src/blocks/application/sheet-activity-model.ts";

test("reactions and resolution toggle independently, including after bulk changes", () => {
  const thread = initialThread();
  const id = thread.comments[1].id;
  const react = (state) => updateThread(state, { type: "react", id });
  const changed = updateThread(react(thread), { type: "resolve-all", resolved: true });
  assert.ok(changed.comments.every((comment) => comment.resolved));
  assert.equal(changed.comments[1].reactions, 1);
  const reopened = updateThread(react(changed), { type: "resolve", id });
  assert.deepEqual(
    reopened.comments.filter((comment) => !comment.resolved),
    [thread.comments[1]],
  );
  assert.deepEqual(thread, initialThread());
});

test("reply references and ordering survive delete, a new post, then undo", () => {
  const state = initialThread();
  const id = state.comments[2].id;
  const reply = updateThread(state, { type: "post", body: "  All set. ", replyTo: id });
  const removed = updateThread(reply, { type: "remove", id });
  assert.ok(!removed.comments.some((item) => item.id === id));
  const next = updateThread(removed, { type: "post", body: "Follow up" });
  const restored = updateThread(next, { type: "undo" });
  assert.equal(restored.comments[1].replyTo, id);
  assert.equal(restored.comments[1].body, "All set.");
  assert.deepEqual(restored.comments.slice(1), reply.comments);
  assert.equal(updateThread(restored, { type: "undo" }), restored);
});

test("empty messages require a real attachment and discard stale reply IDs", () => {
  const state = initialThread();
  assert.equal(updateThread(state, { type: "post", body: "    " }), state);
  const attachment = new File(["local draft"], "draft.txt");
  const next = updateThread(state, { type: "post", body: " ", replyTo: "missing", attachment });
  assert.equal(next.comments[0].attachment, attachment);
  assert.equal(next.comments[0].replyTo, undefined);
  assert.equal(next.comments[0].body, "");
});

test("comment links preserve the foundation route and preset while replacing only comment scope", () => {
  const url =
    "https://bricklane.example/base/?lang=en#/preview/application/sheet/sheet-5?preset=sera";
  const comment = threadLink(url, "review-2");
  assert.equal(new URL(comment).searchParams.get("comment"), "review-2");
  assert.equal(threadLink(comment), url);
});
