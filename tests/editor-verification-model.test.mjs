import assert from "node:assert/strict";
import test from "node:test";
import {
  reviewDate,
  reviewHost,
  reviewRows,
  reviewSection,
  sampleProfile,
} from "../src/blocks/application/editor-verification-model.ts";

test("each business review field belongs to one editor and only that editor can change it", () => {
  const fields = Object.values(reviewRows)
    .flat(2)
    .map((field) => field.key);
  assert.deepEqual(fields.sort(), Object.keys(sampleProfile).sort());
  for (const section of Object.keys(reviewRows)) {
    assert.deepEqual(reviewSection(sampleProfile, section, {}).errors, {});
  }
  const { profile, errors } = reviewSection(sampleProfile, "business", {
    legalName: "  Pine Studio  ",
    country: "Canada",
    publicName: "Ignored",
    owner: "Ignored",
    taxId: "Do not store",
    identity: "Do not store",
  });
  assert.deepEqual(errors, {});
  assert.deepEqual(profile, { ...sampleProfile, legalName: "Pine Studio", country: "Canada" });
  const next = reviewSection(profile, "management", {
    identity: "Blocked",
    owner: "Cameron",
    ownerStatus: "Pending review",
  });
  assert.deepEqual(next.profile, { ...profile, owner: "Cameron", ownerStatus: "Pending review" });
});

test("profile save is atomic for invalid URLs, contact details and unknown options", () => {
  const invalid = reviewSection(sampleProfile, "business", {
    country: "Unknown",
    website: "http://example.test",
    legalName: " ",
  });
  assert.equal(invalid.profile, sampleProfile);
  assert.deepEqual(Object.keys(invalid.errors).sort(), ["country", "legalName", "website"]);
  for (const website of [
    "https://user:pw@store.example",
    "https:///store.example",
    "https://shop.example/a b",
    "https://localhost",
    "javascript:void(0)",
  ]) {
    assert.equal(reviewHost(website), "");
  }
  assert.equal(reviewHost("https://Shop.Example/path?x=1"), "shop.example");
  const broken = reviewSection(sampleProfile, "public", {
    publicName: "Still not applied",
    supportPhone: "555",
    supportEmail: "hello",
    descriptor: "1234567",
    supportUrl: "//demo.example",
  });
  assert.equal(broken.profile, sampleProfile);
  assert.deepEqual(Object.keys(broken.errors).sort(), [
    "descriptor",
    "supportEmail",
    "supportPhone",
    "supportUrl",
  ]);
});

test("management distinguishes the owner and validates real calendar days in UTC", () => {
  assert.equal(reviewDate("1999-02-29"), null);
  assert.equal(reviewDate("2000-02-29").toISOString().slice(0, 10), "2000-02-29");
  const today = "2026-06-10";
  for (const birthDate of ["2026-06-11", today, "2001-02-29", "no date"]) {
    const result = reviewSection(
      sampleProfile,
      "management",
      { birthDate, ownerEmail: sampleProfile.email.toUpperCase() },
      today,
    );
    assert.ok(result.errors.birthDate);
    assert.ok(result.errors.ownerEmail);
    assert.equal(result.profile, sampleProfile);
  }
  const accepted = reviewSection(
    sampleProfile,
    "management",
    { birthDate: "2000-02-29", ownerRole: "Director" },
    today,
  );
  assert.deepEqual(accepted.errors, {});
  assert.equal(accepted.profile.ownerRole, "Director");
});
