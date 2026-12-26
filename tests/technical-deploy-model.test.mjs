import assert from "node:assert/strict";
import test from "node:test";
import {
  applyDeploy,
  deployChanges,
  deployHealth,
  deployHistory,
  deployLog,
  deployStages,
  deploySummary,
  deployTraffic,
} from "../src/blocks/application/technical-deploy-model.ts";

function settle(run) {
  for (let tick = 0; tick < 160 && run.phase === "running"; tick++) {
    run = applyDeploy(run, "tick");
  }
  assert.notEqual(
    run.phase,
    "running",
    "the simulated release reached a decision or a terminal state",
  );
  return run;
}

test("a paused canary keeps its exact sample and needs a manual gate", () => {
  const [start] = deployHistory();
  assert.equal(deploySummary(start), "Canary 50%");
  assert.equal(deployTraffic(start), 50);
  assert.equal(deployStages(start).filter((s) => s.state === "Passed").length, 4);
  assert.equal(applyDeploy(start, "promote"), start);
  const paused = applyDeploy(start, "pause");
  assert.equal(applyDeploy(paused, "tick"), paused);
  assert.deepEqual(deployHealth(start), deployHealth(paused));
  assert.match(deployLog(paused), /Paused by operator/);
  const waiting = settle(applyDeploy(paused, "resume"));
  assert.equal(waiting.phase, "approval");
  assert.equal(applyDeploy(waiting, "tick"), waiting);
  assert.equal(deployStages(waiting)[5].state, "Waiting");
  assert.equal(deployTraffic(waiting), 50);
  assert.doesNotMatch(deployLog(waiting), /Full rollout started/);
  const promoted = applyDeploy(waiting, "promote");
  assert.equal(deployTraffic(promoted), 100);
  assert.equal(deploySummary(promoted), "Full rollout");
  const done = settle(promoted);
  assert.equal(done.phase, "succeeded");
  assert.equal(
    deployStages(done).every((s) => s.state === "Passed"),
    true,
  );
  assert.match(deployLog(done), /Approved full rollout/);
  assert.deepEqual(applyDeploy(done, "undo"), waiting);
});

test("rollback and undo restore the selected deployment and leave other history intact", () => {
  const rows = deployHistory();
  assert.equal(rows.length, 23);
  const paused = applyDeploy(rows[0], "pause");
  const rolled = applyDeploy(paused, "rollback");
  assert.equal(deployTraffic(rolled), 0);
  assert.equal(applyDeploy(rolled, "tick"), rolled);
  assert.equal(applyDeploy(rolled, "promote"), rolled);
  assert.match(deployLog(rolled), /Restored v1\.13\.2/);
  assert.deepEqual(applyDeploy(rolled, "undo"), paused);
  assert.deepEqual(rows, deployHistory());
});

test("a failed staging wave serves no traffic until a separate attempt passes readiness", () => {
  const failed = deployHistory()[4];
  assert.equal(deployTraffic(failed), 0);
  assert.equal(deployHealth(failed).length, 0);
  assert.deepEqual(
    deployStages(failed)
      .slice(3)
      .map((s) => s.state),
    ["Failed", "Skipped", "Skipped"],
  );
  assert.equal(applyDeploy(failed, "pause"), failed);
  assert.match(deployLog(failed), /OOMKilled/);
  const retry = applyDeploy(failed, "retry");
  assert.equal(retry.attempt, 2);
  assert.equal(deploySummary(retry), "Build");
  assert.equal(deployTraffic(retry), 0);
  assert.equal(applyDeploy(retry, "retry"), retry);
  assert.doesNotMatch(deployLog(retry), /OOMKilled|Wave 1 failed/);
  const done = settle(retry);
  assert.equal(done.phase, "succeeded");
  assert.equal(deployTraffic(done), 100);
  assert.ok(deployHealth(done).length > 0);
  assert.match(deployLog(done), /Wave 3 of 3 passed/);
  assert.doesNotMatch(deployLog(done), /approval|OOMKilled/);
});

test("stage durations, release changes and logs belong to the selected history row", () => {
  for (const row of deployHistory()) {
    const steps = deployStages(row);
    assert.equal(steps.length, 6);
    assert.equal(
      steps.reduce((total, step) => total + step.elapsed, 0),
      row.elapsed,
    );
    const changes = deployChanges(row);
    assert.deepEqual(changes[0], { message: row.release.summary, commit: row.release.commit });
    assert.equal(new Set(changes.map((change) => change.commit)).size, changes.length);
    assert.ok(deployLog(row).includes(row.release.id));
    assert.ok(deployLog(row).includes(row.release.serviceId));
  }
});
