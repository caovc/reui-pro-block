import assert from "node:assert/strict";
import test from "node:test";
import {
  initialIdentity,
  cleanIdentity,
  identityIssues,
  validSite,
} from "../src/blocks/application/preferences-personal-model.ts";

test("Personal, team and account profiles start independently with possible phone numbers", () => {
  for (const kind of ["personal", "team", "account"]) {
    const draft = initialIdentity(kind);
    assert.deepEqual(identityIssues(kind, draft), {});
    assert.equal(
      identityIssues(kind, { ...draft, phone: "+12" }).phone,
      "Enter a complete phone number.",
    );
    draft.name = "";
    assert.ok(initialIdentity(kind).name);
  }
});

test("Shared field validation rejects malformed usernames, invalid addresses and credential URLs", () => {
  const blank = {
    ...initialIdentity("personal"),
    name: " ",
    email: "a@",
    username: "@anna",
    phone: " +12",
    website: "https://user:pass@site.example",
  };
  assert.deepEqual(Object.keys(identityIssues("personal", blank)), [
    "name",
    "email",
    "username",
    "phone",
    "website",
  ]);
  for (const site of [
    "host",
    "//example.org",
    "file://demo.example",
    "place name.example",
    "example.org/path test",
    "demo.example\\test",
  ])
    assert.equal(validSite(site), false);
  assert.equal(validSite("example.org/path"), true);
  const next = cleanIdentity({
    ...initialIdentity("team"),
    website: "https://example.org/path",
    email: " AVA@bricklane.example ",
    username: " AVA ",
  });
  assert.equal(next.website, "example.org/path");
  assert.equal(next.email, "ava@bricklane.example");
  assert.equal(next.username, "ava");
});
