import assert from "node:assert/strict";
import test from "node:test";
import {
  previewCondition,
  recentTraffic,
  requestDecision,
  sampledLog,
  savedRule,
  validateCondition,
} from "../src/blocks/application/technical-firewall-model.ts";

const rule = (key, operator, value, negated = false) => ({
  type: "rule",
  id: key,
  path: [key],
  operator,
  value,
  negated,
});
const group = (combinator, ...rules) => ({ id: combinator, type: "group", combinator, rules });

test("changing one condition preserves the other operators and historic decisions", () => {
  const initial = previewCondition(savedRule.query);
  assert.equal(recentTraffic.filter(initial.matches).length, 9);
  const [first, second, ...rest] = savedRule.query.rules;
  const edited = previewCondition(group("or", { ...first, operator: "is" }, second, ...rest));
  assert.match(edited.expression, /http\.path is "\/private\/" or http\.path contains/);
  assert.equal(recentTraffic.filter(edited.matches).length, 6);
  assert.equal(
    sampledLog.filter((item) => requestDecision(item).match.label === savedRule.name).length,
    9,
  );
  assert.deepEqual(
    sampledLog.filter(initial.matches).map((item) => item.ray),
    sampledLog
      .filter((item) => requestDecision(item).match.label === savedRule.name)
      .map((item) => item.ray),
  );
});

test("nested conditions preserve grouping, literal text, negative predicates and inclusive limits", () => {
  const sample = sampledLog[1];
  const query = group(
    "and",
    rule("method", "is", "GET"),
    group("or", rule("country", "is_any_of", ["CA", "VN"]), rule("botScore", "gt", 90)),
    rule("rate", "between", [80, 98]),
    rule("path", "starts_with", "/reports", true),
  );
  const { matches, expression } = previewCondition(query);
  assert.match(
    expression,
    /and \(ip\.country is_any_of \["CA","VN"\] or client\.bot_score gt 90\)/,
  );
  assert.equal(matches(sample), true);
  assert.equal(matches({ ...sample, country: "DE" }), false);
  assert.equal(matches({ ...sample, country: "DE", botScore: 99 }), true);
  assert.equal(matches({ ...sample, path: "/reports/report" }), false);
  assert.equal(matches({ ...sample, rate: 99 }), false);
  const quoted = 'sample "text"';
  assert.equal(
    previewCondition(rule("userAgent", "is", quoted)).expression,
    "http.user_agent is " + JSON.stringify(quoted),
  );
  const lists = previewCondition(rule("lists", "has_none_of", ["Office network"]));
  assert.equal(lists.matches(sampledLog[0]), false);
  assert.equal(lists.matches(sample), true);
});

test("unfinished conditions and invalid network values cannot produce a broad match", () => {
  for (const incomplete of [
    rule("path", "", undefined),
    rule("path", "contains", "  "),
    rule("botScore", "lt", 100),
    rule("ip", "is", "192.0.2.300"),
    rule("ip", "is", "192.0.2"),
    rule("rate", "gt", -1),
    rule("asn", "eq", 1.5),
    rule("country", "is", "Unavailable"),
    rule("rate", "between", [100, 25]),
    rule("rate", "between", [4]),
    rule("lists", "has_any_of", []),
  ]) {
    assert.ok(validateCondition(incomplete));
    assert.equal(previewCondition(group("or", savedRule.query, incomplete)), null);
  }
  assert.equal(previewCondition(group("and", savedRule.query, group("or"))), null);
  assert.equal(previewCondition(group("and")), null);
});

test("request trace, copied JSON and sampled event refer to the same immutable verdict", () => {
  assert.equal(new Set(sampledLog.map((event) => event.ray)).size, 112);
  for (const event of sampledLog) {
    const decision = requestDecision(event);
    assert.deepEqual(
      decision.steps.filter((step) => step.hit),
      [decision.match],
    );
    assert.equal(decision.steps.at(-1), decision.match);
    const json = JSON.parse(decision.json);
    assert.equal(json.client.ip, event.ip);
    assert.equal(json.ray_id, event.ray);
    assert.equal(json.request.path, event.path);
    assert.equal(json.matched.label, decision.match.label);
    assert.equal(json.status, decision.status);
  }
});
