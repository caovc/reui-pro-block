import assert from "node:assert/strict";
import test from "node:test";
import {
  initialPolicy,
  nameError,
  policySummary,
  policyTargets,
  updatePolicy,
  validatePolicy,
} from "../src/blocks/application/editor-auth-model.ts";

test("Each policy target owns its edits and keeps the selected identifier available", () => {
  const drafts = policyTargets();
  const current = drafts.Staging;
  drafts.Staging = updatePolicy(current, "identifier", "Username");
  assert.equal(drafts.Staging.usernameSignup, true);
  assert.equal(current.usernameSignup, false);
  assert.deepEqual(drafts.Preview, initialPolicy);
  assert.deepEqual(drafts.Production, initialPolicy);
  const summary = policySummary(drafts.Staging);
  assert.equal(summary[0].value, "Username");
  assert.equal(summary[1].status, "Required");
  const email = updatePolicy(
    { ...drafts.Staging, emailSignup: false, emailRequired: false },
    "identifier",
    "Email address",
  );
  assert.equal(email.emailRequired, true);
  assert.equal(email.emailSignup, true);
  assert.equal(validatePolicy(email), undefined);
});

test("Verification and sign-in controls are checked against the enabled method", () => {
  const issue = (change) => validatePolicy({ ...initialPolicy, ...change })?.section;
  assert.equal(issue({ verifyCode: false }), "Email");
  assert.equal(issue({ verifyCode: false, verifyEmail: false }), undefined);
  assert.equal(issue({ loginCode: false, loginLink: true }), undefined);
  assert.equal(issue({ phoneLogin: true, sms: false }), "Phone");
  assert.equal(issue({ platform: false, securityKey: false }), "Passkeys");
  assert.equal(issue({ platform: false, securityKey: false, passkeyLogin: false }), undefined);
  assert.equal(
    issue({ emailLogin: false, phoneLogin: false, passkeyLogin: false, passwordLogin: false }),
    "Email",
  );
});

test("Rule bounds reject fractions, empty values and inverted name ranges", () => {
  assert.equal(
    nameError({ minName: "48", maxName: "4" }),
    "Maximum length must be at least the minimum.",
  );
  assert.equal(nameError({ minName: "4", maxName: "4" }), "");
  for (const [field, value, section] of [
    ["minName", "0", "Username"],
    ["maxName", "65", "Username"],
    ["minLength", "7", "Password"],
    ["retries", "2.5", "Phone"],
    ["attempts", "101", "Protection"],
    ["duration", "", "Protection"],
  ]) {
    assert.equal(validatePolicy({ ...initialPolicy, [field]: value })?.section, section);
  }
  assert.equal(
    validatePolicy({ ...initialPolicy, duration: "", lockoutType: "Indefinite lockout" }),
    undefined,
  );
  assert.equal(
    validatePolicy({ ...initialPolicy, duration: "", attempts: "", lockout: false }),
    undefined,
  );
});
