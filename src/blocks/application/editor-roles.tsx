// Free ReUI c-combobox-12, c-radio-group-3, c-switch-1, c-select-1 and c-tree-3.
// Drafts, recipients, feedback and invitations are scoped to the local preview.
import { useId, useRef, useState, type ReactNode } from "react";
import { MessageSquareText, Save, Search, Send, ShieldCheck, X } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SpecialtyPicker } from "./editor-profile-fields";
import { Choice, Hint } from "./wizard-billing-fields";
import {
  directory,
  expiries,
  initialInvite,
  invitationErrors,
  members,
  toggleRole,
  workspaces,
  type Invitation,
} from "./editor-roles-model";
import { PermissionTree } from "./editor-roles-tree";

function Section({
  label,
  help,
  hint,
  id,
  children,
}: {
  label: string;
  help: string;
  hint?: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <Field className="min-w-0 gap-3 border-t border-dashed py-4 last:pb-0 md:grid md:grid-cols-[37%_1fr] md:items-start md:gap-[2.5%]">
      <div className="min-w-0 space-y-1">
        <div className="flex min-h-6 items-center gap-2">
          {id ? (
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
          ) : (
            <span className="font-medium">{label}</span>
          )}
          {hint && <Hint name={label + " hint"} detail={hint} />}
        </div>
        <FieldDescription>{help}</FieldDescription>
      </div>
      <div className="min-w-0">{children}</div>
    </Field>
  );
}

function InviteFeedback() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState("");
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setMessage(saved);
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" className="max-sm:hidden">
          <MessageSquareText />
          Feedback
        </Button>
      </DialogTrigger>
      <DialogContent className="reui-reference max-w-md">
        <DialogHeader>
          <DialogTitle>Invitation feedback</DialogTitle>
          <DialogDescription>Only this preview keeps your note. Nothing is sent.</DialogDescription>
        </DialogHeader>
        <Textarea
          aria-label="Feedback note"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="What would improve this form?"
        />
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              setSaved(message.trim());
              setOpen(false);
            }}
          >
            Save note
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function InviteEditor() {
  const id = useId();
  const [draft, setDraft] = useState(initialInvite);
  const [saved, setSaved] = useState<Invitation>();
  const [message, setMessage] = useState("");
  const [closed, setClosed] = useState(false);
  const [query, setQuery] = useState("");
  const [checked, setChecked] = useState(false);
  const close = useRef<HTMLButtonElement>(null);
  const resume = useRef<HTMLButtonElement>(null);
  const errors = invitationErrors(draft);
  const valid = !errors.roles && !errors.recipients;
  function change(patch: Partial<Invitation>) {
    setMessage("");
    setDraft((previous) => ({ ...previous, ...patch }));
  }
  function send() {
    setChecked(true);
    if (!valid) {
      setMessage("");
      const target = document.getElementById(id + (errors.recipients ? "-recipients" : "-search"));
      target?.focus();
      target?.scrollIntoView({ block: "center" });
      return;
    }
    setMessage(
      [
        "Preview only. No email sent.",
        draft.recipients.length +
          " " +
          (draft.recipients.length === 1 ? "recipient" : "recipients"),
        draft.roles.length + " " + (draft.roles.length === 1 ? "role" : "roles"),
        draft.workspace,
        draft.expiry,
        draft.member,
        draft.sso ? "SSO required" : "SSO optional",
        draft.notify ? "Manager copied" : "Manager not copied",
      ].join(" · "),
    );
  }
  function reopen(invite: Invitation) {
    setDraft(invite);
    setMessage("");
    setChecked(false);
    setQuery("");
    setClosed(false);
    requestAnimationFrame(() => close.current?.focus());
  }
  if (closed)
    return (
      <div className="reui-reference flex min-h-svh flex-wrap content-center items-center justify-center gap-3 p-4">
        <Button ref={resume} onClick={() => reopen(draft)}>
          Resume invitation
        </Button>
        {saved && (
          <Button variant="outline" onClick={() => reopen(saved)}>
            Open saved draft
          </Button>
        )}
      </div>
    );
  return (
    <TooltipProvider>
      <div className="reui-reference min-h-svh min-w-0 text-sm">
        <header className="sticky top-0 z-20 flex h-14 min-w-0 items-center gap-2 border-b bg-background ps-2 pe-4 max-[360px]:gap-1 max-[360px]:pe-2">
          <Button
            ref={close}
            aria-label="Close member invite form"
            variant="ghost"
            size="icon-sm"
            onClick={() => {
              setClosed(true);
              requestAnimationFrame(() => resume.current?.focus());
            }}
          >
            <X />
          </Button>
          <Separator orientation="vertical" className="me-2 h-4! max-[360px]:hidden" />
          <div className="me-auto min-w-0">
            <h1 className="text-sm font-medium sm:text-base">Invite Member</h1>
            <p className="text-xs text-muted-foreground max-md:hidden">Enterprise access request</p>
          </div>
          <InviteFeedback />
          <Button
            className="max-sm:hidden"
            variant="outline"
            onClick={() => {
              setSaved(draft);
              setMessage("Draft saved in this preview.");
            }}
          >
            <Save />
            Save Draft
          </Button>
          <Button onClick={send}>
            <Send />
            Send Invite
          </Button>
        </header>
        {message && (
          <div
            role="status"
            className="sticky top-14 z-10 border-b bg-muted px-4 py-2 text-center text-sm wrap-anywhere"
          >
            {message}
          </div>
        )}
        <section aria-label="Enterprise member invitation form" className="px-4 py-7 sm:py-9">
          <Card className="mx-auto max-w-3xl">
            <CardContent className="px-5 sm:px-6">
              <div className="flex items-center justify-between gap-3 pb-4">
                <div className="space-y-1">
                  <CardTitle>Member Access</CardTitle>
                  <CardDescription>Add people and assign scoped workspace roles.</CardDescription>
                </div>
                <Badge variant={valid ? "success-light" : "warning-light"} className="shrink-0">
                  <ShieldCheck />
                  {valid ? "Policy Checked" : "Check access"}
                </Badge>
              </div>
              <Section
                label="Recipients"
                help="Directory email addresses."
                hint="Choose one or more addresses from the sample directory."
                id={id + "-recipients"}
              >
                <SpecialtyPicker
                  id={id + "-recipients"}
                  value={draft.recipients}
                  onChange={(recipients) => change({ recipients })}
                  items={directory}
                  label="Recipients"
                  placeholder="Add email"
                  empty="No directory entries found."
                  aria-invalid={checked && !!errors.recipients}
                  aria-describedby={
                    checked && errors.recipients ? id + "-address-error" : undefined
                  }
                />
                {checked && errors.recipients && (
                  <FieldError id={id + "-address-error"}>{errors.recipients}</FieldError>
                )}
              </Section>
              <Section
                label="Workspace"
                help="Workspace and expiry window."
                hint="Choose where the invitation grants access and how long it remains valid."
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <Choice
                    label="Workspace"
                    value={draft.workspace}
                    options={workspaces}
                    change={(workspace) => change({ workspace })}
                  />
                  <Choice
                    label="Invite Expires"
                    value={draft.expiry}
                    options={expiries}
                    change={(expiry) => change({ expiry })}
                  />
                </div>
              </Section>

              <Section label="Member Type" help="How the account is governed.">
                <RadioGroup
                  aria-label="Member Type"
                  value={draft.member}
                  onValueChange={(value) => {
                    const next = members.find(([name]) => name === value);
                    if (next) change({ member: next[0] });
                  }}
                  className="gap-5 py-1"
                >
                  {members.map(([name, detail], index) => (
                    <div key={name} className="flex items-start gap-2.5">
                      <RadioGroupItem
                        id={id + "-member-" + index}
                        className="mt-0.5 shrink-0"
                        value={name}
                      />
                      <div className="space-y-0.5">
                        <FieldLabel htmlFor={id + "-member-" + index}>{name}</FieldLabel>
                        <FieldDescription>{detail}</FieldDescription>
                      </div>
                    </div>
                  ))}
                </RadioGroup>
              </Section>
              <Section
                label="Guardrails"
                help="Sign-in and access-owner notice."
                hint="Require single sign-on or include the access owner on a request."
              >
                <div className="space-y-5 py-1">
                  {(
                    [
                      ["sso", "Require SSO", "Block password login."],
                      ["notify", "Notify Manager", "Copy the access owner."],
                    ] as const
                  ).map(([key, label, detail]) => (
                    <div className="flex items-start justify-between gap-3" key={key}>
                      <div className="space-y-0.5">
                        <FieldLabel htmlFor={id + key}>{label}</FieldLabel>
                        <FieldDescription>{detail}</FieldDescription>
                      </div>
                      <Switch
                        id={id + key}
                        checked={draft[key]}
                        onCheckedChange={(next) => change({ [key]: next })}
                      />
                    </div>
                  ))}
                </div>
              </Section>
              <Section label="Find Roles" help="Function or risk hint." id={id + "-search"}>
                <InputGroup>
                  <InputGroupInput
                    id={id + "-search"}
                    placeholder="Search roles..."
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    aria-describedby={checked && errors.roles ? id + "-roles-error" : undefined}
                  />
                  <InputGroupAddon>
                    <Search />
                  </InputGroupAddon>
                </InputGroup>
              </Section>
              <Section
                label="Permissions"
                help="Choose minimum access."
                hint="Selected roles stay assigned when hidden by a filter or a collapsed group."
              >
                <PermissionTree
                  query={query}
                  roles={draft.roles}
                  toggle={(role) => change({ roles: toggleRole(draft.roles, role) })}
                />
                {checked && errors.roles && (
                  <FieldError id={id + "-roles-error"}>{errors.roles}</FieldError>
                )}
              </Section>
              <Section
                label="Internal Note"
                help="Optional internal context."
                hint="This note stays in the local draft."
                id={id + "-note"}
              >
                <Textarea
                  rows={2}
                  id={id + "-note"}
                  value={draft.note}
                  onChange={(event) => change({ note: event.target.value })}
                />
              </Section>
            </CardContent>
          </Card>
        </section>
      </div>
    </TooltipProvider>
  );
}
