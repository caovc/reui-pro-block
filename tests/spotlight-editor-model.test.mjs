import test from "node:test";
import assert from "node:assert/strict";
import {
  models,
  exampleScript,
  scriptPreview,
} from "../src/blocks/commerce/spotlight-editor-model.ts";

test("Script validation keeps the editor and model picker independent", () => {
  assert.equal(scriptPreview("    \n", "GPT-5").field, "script");
  assert.equal(scriptPreview(exampleScript, "").field, "model");
  assert.equal(scriptPreview(exampleScript, "not listed").field, "model");
  for (const model of models)
    assert.deepEqual(scriptPreview(exampleScript, model), {
      model,
      lines: 1,
      output: "Hello, world!",
    });
});

test("Only standalone log lines with literal messages appear in the preview", () => {
  const source = ["// Release", "console.log('Design');", "", 'console.log("Ship it 🚀")'].join(
    "\r\n",
  );
  assert.deepEqual(scriptPreview(source, models[2]), {
    model: "GPT-5",
    lines: 4,
    output: "Design\nShip it 🚀",
  });
  for (const code of [
    "console.log(2+2)",
    "console.log('A'); console.log('B')",
    "console.log('A');\nthrow 3",
    "console.log('A\\nB')",
    "// comment only",
  ])
    assert.equal(scriptPreview(code, models[2]).output, null);
});
