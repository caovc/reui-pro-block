import assert from "node:assert/strict";
import test from "node:test";
import {
  checkoutErrors,
  checkoutSummary,
  initialCheckout,
  optionGroups,
  toggleCheckout,
} from "../src/blocks/application/editor-checkout-model.ts";

test("checkout option groups stay independent of the saved draft and lock disconnected terms", () => {
  const saved = initialCheckout();
  assert.deepEqual(
    optionGroups.map((g) => g.options.length),
    [3, 3, 3],
  );
  const selected = toggleCheckout(saved.selected, "companyName");
  assert.deepEqual(selected, [
    "customerName",
    "managedAuthorization",
    "receiptCopy",
    "companyName",
  ]);
  assert.equal(toggleCheckout(selected, "termsRequired"), selected);
  assert.deepEqual(toggleCheckout(selected, "companyName"), saved.selected);
  assert.deepEqual(saved, initialCheckout());
});

test("redirects require an explicit HTTPS return address and no embedded credentials", () => {
  const draft = initialCheckout();
  assert.deepEqual(checkoutErrors({ ...draft, url: "" }), {});
  assert.ok(checkoutErrors({ ...draft, offer: " " }).offer);
  assert.ok(checkoutErrors({ ...draft, offer: "x".repeat(101) }).offer);
  for (const url of [
    "",
    "https://",
    "http://birch.example",
    "https://hello:pass@birch.example/",
    "https://birch.example/space here",
    "javascript:void(0)",
  ]) {
    assert.ok(checkoutErrors({ ...draft, handoff: "Redirect to product", url }).url, url);
  }
  assert.deepEqual(
    checkoutErrors({
      ...draft,
      handoff: "Redirect to product",
      url: "https://birch.example/go?next=one%20two#checkout",
    }),
    {},
  );
});

test("local review describes the selected add-ons, handoff and each checkout group", () => {
  const draft = initialCheckout();
  const review = Object.fromEntries(
    checkoutSummary({
      ...draft,
      offer: "  Launch  ",
      extras: ["Team training", "Guided setup"],
      url: "",
      handoff: "Send workspace invite",
      selected: ["companyName", "receiptCopy", "promoFollowUp"],
    }),
  );
  assert.equal(review.Offer, "Launch");
  assert.equal(review["Add-ons"], "Team training, Guided setup");
  assert.equal(review["Customer Details"], "Ask for company name");
  assert.equal(review["Checkout Rules"], "None");
  assert.equal(review["Receipt Details"], "Send branded receipt, Allow follow-up offers");
  assert.equal(review["Return URL"], "None");
  assert.equal(review.Handoff, "Send workspace invite");
});
