import assert from "node:assert/strict";
import { test } from "node:test";
import { strFromU8, unzipSync } from "fflate";
import {
  finishPhase,
  initialApproval,
  phaseFile,
  phases,
  phaseTitle,
} from "../src/blocks/application/history-approval-model.ts";
import { historyBlob } from "../src/blocks/application/history-files.ts";
import { rolloutItems } from "../src/blocks/application/history-rollout-data.ts";

test("Approval cannot skip signoff, save a blank response or edit a closed step", () => {
  assert.equal(phases.length, 8);
  for (const index of [-1, 0, 2, 4, 5, 6, 7, 8]) {
    assert.equal(finishPhase(initialApproval, index), initialApproval);
  }
  const approved = finishPhase(initialApproval, 3, "must not replace the response");
  assert.equal(approved.reply, initialApproval.reply);
  assert.equal(approved.completed, 4);
  assert.match(phaseFile(approved, 3).content, /Approved for renewal/);
  assert.equal(finishPhase(approved, 3), approved);
  assert.equal(finishPhase(approved, 4, " \n\t "), approved);
  assert.equal(finishPhase(approved, 4, "a".repeat(501)), approved);
});

test("The edited draft travels through the local queue, archive and final review", async () => {
  const reply = "  The annual plan is ready.\nGracias, Zoë.  ";
  let state = finishPhase(finishPhase(initialApproval, 3), 4, reply);
  assert.equal(phaseFile(state, 4).content, reply.trim());
  assert.equal(JSON.parse(phaseFile(state, 5).content).queued, false);
  state = finishPhase(state, 5);
  const notice = JSON.parse(await historyBlob(phaseFile(state, 5)).text());
  assert.equal(notice.message, reply.trim());
  assert.equal(notice.queued, true);
  assert.equal(notice.sent, false);
  state = finishPhase(state, 6);
  const archive = unzipSync(new Uint8Array(await historyBlob(phaseFile(state, 6)).arrayBuffer()));
  assert.ok(strFromU8(archive["summary.txt"]).includes(reply.trim()));
  assert.equal(finishPhase(state, 4, "late edit"), state);
  state = finishPhase(state, 7);
  assert.equal(state.completed, phases.length);
  assert.equal(finishPhase(state, 8), state);
  assert.equal(phaseTitle(state, 7), "Review Completed");
  assert.match(phaseFile(state, 7).content, /Snapshot Stored/);
  assert.equal(initialApproval.completed, 3);
});

test("The rollout list and approval rail export matching, nonempty sample formats", async () => {
  assert.equal(rolloutItems.length, 10);
  assert.equal(new Set(rolloutItems.map((item) => item.id)).size, 10);
  const files = [
    ...rolloutItems.flatMap((item) => (item.file ? [item.file] : [])),
    ...phases.map((_, index) => phaseFile(initialApproval, index)),
  ];
  assert.equal(files.length, 15);
  for (const file of files) {
    const blob = historyBlob(file);
    assert.ok(blob.size > 0);
    if (file.name.endsWith(".pdf")) {
      const pdf = await blob.text();
      assert.equal(blob.type, "application/pdf");
      assert.match(pdf, /^%PDF-1.4/);
      const line = Number(pdf.split("startxref\n")[1].split("\n")[0]);
      assert.equal(pdf.slice(line, line + 4), "xref");
      const offsets = pdf.slice(line).split("\n").slice(3, 8);
      offsets.forEach((offset, index) => {
        assert.ok(pdf.slice(Number(offset.slice(0, 10))).startsWith(index + 1 + " 0 obj\n"));
      });
    } else if (file.name.endsWith(".zip") || file.name.endsWith(".docx")) {
      const parts = unzipSync(new Uint8Array(await blob.arrayBuffer()));
      if (file.name.endsWith(".zip")) assert.equal(strFromU8(parts["summary.txt"]), file.content);
      else {
        assert.ok(parts["[Content_Types].xml"] && parts["_rels/.rels"]);
        assert.ok(strFromU8(parts["word/document.xml"]).includes(file.content.split("\n")[0]));
      }
    } else assert.equal(await blob.text(), file.content);
  }
});
