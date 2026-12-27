import test from "node:test";
import assert from "node:assert/strict";
import {
  deploymentErrors,
  initialDeployment,
  launchMenus,
  launchPreview,
  launchReceipt,
} from "../src/blocks/application/editor-deployment-model.ts";

test("Launch summary reflects four independent selections without replacing a brief or name", () => {
  const draft = {
    ...initialDeployment,
    starter: "Signal Board",
    source: "field-log",
    runtime: "Edge Worker",
    region: "Singapore",
    name: "Field notes",
    slug: "field-notes",
  };
  assert.deepEqual(launchPreview(draft), {
    title: "Signal Board",
    description: launchMenus.starter.options[2][1],
    details: [
      { label: "Source", value: "field-log" },
      { label: "Runtime", value: "Edge Worker" },
      { label: "Region", value: "Singapore" },
    ],
  });
  assert.match(launchReceipt(draft), /Field notes · \/field-notes · Edge Worker · Singapore/);
  assert.equal(draft.brief, initialDeployment.brief);
  assert.equal(initialDeployment.starter, "Incident Desk");
});

test("A launch needs a brief, app name and a single local slug", () => {
  assert.deepEqual(deploymentErrors(initialDeployment), {});
  assert.deepEqual(
    Object.keys(
      deploymentErrors({
        ...initialDeployment,
        brief: " ",
        name: "",
        slug: "https://example.test",
      }),
    ),
    ["brief", "name", "slug"],
  );
  assert.ok(deploymentErrors({ ...initialDeployment, slug: "one--two" }).slug);
  assert.deepEqual(deploymentErrors({ ...initialDeployment, slug: "job-3" }), {});
});
