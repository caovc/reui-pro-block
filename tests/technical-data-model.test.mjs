import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  configuration,
  configurationErrors,
  createConnections,
  changeDataset,
  editConnection,
  nextSync,
  sampleData,
} from "../src/blocks/application/technical-data-model.ts";
import {
  setStrataSourceEnabled,
  syncStrataSources,
} from "../src/templates/workflow/strata-sources-model.ts";
import { STRATA_SOURCE_PROVIDERS } from "../src/templates/workflow/strata-source-providers.ts";

test("setup offers sample tables for every integration and refuses duplicate names and invalid hosts", () => {
  const { sources } = createConnections();
  for (const provider of STRATA_SOURCE_PROVIDERS) {
    const source = sources.find((entry) => entry.provider === provider.name);
    assert.ok(source?.datasets.length, provider.name);
    assert.deepEqual(configurationErrors(source, configuration(source), sources, false), {});
  }
  const source = sources.find(({ id }) => id === "checkout-db");
  const config = {
    ...configuration(source),
    name: " CHECKOUT-DB ",
    endpoint: "https://demo.example/test",
  };
  const errors = configurationErrors(source, config, sources, true);
  assert.match(errors.name, /already/);
  assert.match(errors.endpoint, /hostname/);
  const redis = sources.find((row) => row.provider === "Redis");
  assert.equal(nextSync(redis), "Streaming");
  for (const port of ["0", "99999", "admin"]) {
    const draft = { ...configuration(redis), endpoint: "cache.example:" + port };
    assert.match(configurationErrors(redis, draft, sources, false).endpoint, /Redis hostname/);
  }
});

test("sync uses the current table selection without silently accepting a pending field", () => {
  const initial = createConnections();
  const id = "checkout-db";
  const connection = (state) => state.sources.find((source) => source.id === id);
  const refunds = connection(initial).datasets.find((row) => row.name === "public.refunds");
  const update = (state, change) =>
    editConnection(state, id, (source) => changeDataset(source, refunds.id, change));
  const state = update(initial, { linked: false });
  const run = syncStrataSources(state, [id]);
  assert.equal(run.runs.at(-1).rows, 36_000);
  assert.equal(nextSync(connection(run)), "14:15 UTC");
  const paused = setStrataSourceEnabled(run, id, false);
  assert.equal(nextSync(connection(paused)), "Paused");
  assert.equal(syncStrataSources(paused, [id]), paused);
  const restored = update(paused, { linked: true });
  const status = (data) =>
    connection(data).datasets.find((record) => record.id === refunds.id).state;
  assert.equal(status(restored), "drifted");
  const accepted = update(restored, { accepted: true });
  assert.equal(status(accepted), "in-sync");
  assert.equal(status(update(accepted, { accepted: false })), "drifted");
  assert.equal(status(initial), "drifted");
});

test("sample rows and query agree on masking, offsets and newly accepted fields", () => {
  const source = createConnections().sources.find((row) => row.id === "stripe-live");
  const charges = source.datasets.find((row) => row.name === "charges");
  const masked = sampleData(charges, 0, true);
  assert.equal(masked.rows.length, 8);
  assert.match(masked.query, /AS "receipt_email"/);
  assert.doesNotMatch(masked.rows.flat().join(" "), /member\d+@/);
  const visible = sampleData(charges, 0, false);
  assert.ok(visible.rows[0].includes("member100@bricklane.example"));
  const fresh = sampleData(charges, 1, true);
  assert.notEqual(masked.rows[0][0], fresh.rows[0][0]);
  assert.match(fresh.query, /LIMIT 8 OFFSET 8/);
  const refunds = source.datasets.find((row) => row.name === "refunds");
  assert.doesNotMatch(sampleData(refunds, 0, true).query, /review_code/);
  const accepted = sampleData({ ...refunds, accepted: true }, 0, true);
  assert.match(accepted.query, /"review_code"/);
  assert.equal(accepted.rows[0].length, accepted.columns.length);
});
