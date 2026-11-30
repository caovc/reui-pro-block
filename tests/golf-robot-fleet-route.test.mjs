import assert from "node:assert/strict";
import test from "node:test";
import { golfPages, readGolfRoute } from "../src/templates/workflow/golf-robot-fleet-route.ts";

test("Golf keeps each official section as its own path", () => {
  assert.deepEqual(Object.values(golfPages), [
    "/dashboard",
    "/tee-sheet",
    "/members",
    "/events",
    "/shop",
    "/requests",
    "/robots",
    "/course",
    "/alerts",
    "/settings",
  ]);
});

for (const mount of ["", "/templates/golf-robot-fleet", "/template-preview/golf-robot-fleet"]) {
  test(`Golf deep links retain their ${mount || "standalone"} mount and preset`, () => {
    const preset = JSON.stringify({ primitive: "base", style: "sera", mode: "dark" });
    const query = new URLSearchParams({ preset, theme: "forest", old: "discard" });
    const route = readGolfRoute(`#${mount}/members/member-12?${query}`);
    assert.equal(route.path, "/members/member-12");
    const destination = new URL(
      route.href("/shop?member=member-12").slice(1),
      "https://bricklane.local",
    );
    assert.equal(destination.pathname, `${mount}/shop`);
    assert.equal(destination.searchParams.get("member"), "member-12");
    assert.equal(destination.searchParams.get("preset"), preset);
    assert.equal(destination.searchParams.get("theme"), "forest");
    assert.equal(destination.searchParams.has("old"), false);
    assert.equal(readGolfRoute(`#${mount}`).path, "/dashboard");
  });
}
