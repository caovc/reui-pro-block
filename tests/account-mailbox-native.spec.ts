import { expect, test, type Page } from "@playwright/test";

async function openInboxes(page: Page, primitive: "base" | "radix", width: number) {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style: "nova", mode: "light" }),
  });
  const mount = primitive === "base" ? "./base/" : "./";
  await page.goto(`${mount}#/preview/application/profile/profile-4?${preset}`);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.getByRole("heading", { name: "Outreach Inboxes", exact: true })).toBeVisible();
  await page.evaluate(() => {
    document.addEventListener("submit", (event) => {
      const submitter = event.submitter;
      if (submitter?.textContent !== "Save routing") console.error("Unexpected form submission");
    });
  });
  const section = (name: string) => page.getByRole("region", { name, exact: true });
  const connected = section("Connected Accounts");
  const replies = section("Reply Routing");
  const signature = section("Sender Signature");
  const actions = (email: string) =>
    page.getByRole("button", { name: `Open actions for ${email}`, exact: true });
  const menu = (name: string) => page.getByRole("menuitem", { name, exact: true });
  return { connected, replies, signature, actions, menu };
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test(`Account mailboxes ${primitive} ${width} keep unique inboxes after reconnecting`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("console", (entry) => {
        if (entry.type() === "error") errors.push(entry.text());
      });
      const { connected, replies, signature, actions, menu } = await openInboxes(
        page,
        primitive,
        width,
      );
      await expect(connected.getByRole("button", { name: /^Open actions for / })).toHaveCount(2);
      await expect(replies.getByRole("button", { name: /^Open actions for / })).toHaveCount(3);
      await expect(signature.getByRole("switch")).toHaveCount(3);
      const box = (await connected.locator('[data-slot="card"]').boundingBox())!;
      expect(box.width).toBeCloseTo(width === 390 ? 358 : 768, 0);
      const loom = connected.getByRole("button", { name: "Connect Loom workspace" });
      await loom.click();
      await expect(actions("new-account-3@acme.com")).toBeVisible();
      await actions("alex@acme.com").click();
      await menu("Disconnect account").click();
      await expect(actions("alex@acme.com")).toHaveCount(0);
      await connected.getByRole("button", { name: "Connect Slack handoff" }).click();
      await expect(actions("new-account-3@acme.com")).toHaveCount(1);
      await expect(actions("new-account-4@acme.com")).toHaveCount(1);
      await actions("new-account-3@acme.com").click();
      await menu("Disconnect account").click();
      await expect(actions("new-account-3@acme.com")).toHaveCount(0);
      await expect(actions("new-account-4@acme.com")).toBeVisible();
      const gmail = actions("appointments@bricklane.example");
      await gmail.click();
      await menu("Review connection").click();
      const review = page.getByRole("dialog", { name: "Review connection" });
      await expect(review).toContainText("Gmail");
      const sync = review.getByRole("switch", { name: "Sync incoming emails" });
      await sync.click();
      await expect(sync).not.toBeChecked();
      await page.keyboard.press("Escape");
      await expect(gmail).toBeFocused();
      await gmail.click();
      await menu("Review connection").click();
      await expect(sync).not.toBeChecked();
      await review.getByRole("button", { name: "Done" }).click();
      await expect(gmail).toBeFocused();
      await gmail.click();
      await menu("Run sync now").click();
      await expect(connected.getByText("Sync complete", { exact: true })).toBeVisible();
      expect(errors).toEqual([]);
    });

    test(`Account mailboxes ${primitive} ${width} edit reply routes and retain the signature`, async ({
      page,
      context,
    }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      const { replies, signature, actions, menu } = await openInboxes(page, primitive, width);
      const opener = actions("riley@bricklane.example");
      await opener.click();
      await menu("Copy address").click();
      await expect
        .poll(() => page.evaluate(() => navigator.clipboard.readText()))
        .toBe("riley@bricklane.example");
      await opener.click();
      await menu("Manage routing").click();
      const dialog = page.getByRole("dialog", { name: "Manage routing" });
      const email = dialog.getByRole("textbox", { name: "Reply address" });
      await email.fill("cameron@bricklane.example");
      await dialog.getByRole("button", { name: "Save routing" }).click();
      await expect(dialog.getByRole("alert")).toContainText("already");
      await email.fill("contact@bricklane.example");
      await dialog.getByRole("button", { name: "Save routing" }).click();
      await expect(dialog).toBeHidden();
      const edited = actions("contact@bricklane.example");
      await expect(edited).toBeFocused();
      await expect(opener).toHaveCount(0);
      await edited.click();
      await menu("Remove mailbox").click();
      await expect(edited).toHaveCount(0);
      await expect(replies.getByRole("button", { name: /^Open actions for / })).toHaveCount(2);
      const support = signature.getByRole("switch", { name: "Show support footer" });
      await expect(support).not.toBeChecked();
      await support.press("Space");
      await expect(support).toBeChecked();
      const back = page.getByRole("button", { name: "Back to profile", exact: true });
      await back.click();
      await expect(page.getByRole("heading", { name: "Personal Profile" })).toBeVisible();
      await page.getByRole("button", { name: "Return to inboxes" }).click();
      await expect(back).toBeFocused();
      await expect(support).toBeChecked();
      await expect(edited).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    });
  }
}
