// Free c-field-1, c-item-4 and c-alert-dialog-1 with local Echo session state.
import { useId, useRef, useState } from "react";
import { LogOut, Monitor, Smartphone } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import type { EchoSettingsModel } from "@/templates/workflow/echo-settings-data";
import { SettingsRow, SettingsFields } from "./dialog-variants/workspace/settings-panel";
import { ExampleConfirmation } from "./preferences-keys-confirm";
import { AccountCard } from "./preferences-personal-layout";
import { previewPasswordErrors, recoveryPhoneIssue } from "./preferences-account-model";

function PasswordExample() {
  const uid = useId();
  const [errors, setErrors] = useState<ReturnType<typeof previewPasswordErrors>>({});
  const [complete, setComplete] = useState(false);
  const label = "Use fictional passwords only. This check runs locally.";
  function submit(form: HTMLFormElement) {
    const data = new FormData(form);
    const issues = previewPasswordErrors(
      String(data.get("current") ?? ""),
      String(data.get("next") ?? ""),
      String(data.get("confirm") ?? ""),
    );
    setErrors(issues);
    const first = Object.keys(issues)[0];
    if (first) {
      document.getElementById(uid + first)?.focus();
      return;
    }
    form.reset();
    setComplete(true);
  }
  function input(key: keyof typeof errors, placeholder: string) {
    const id = uid + key;
    return (
      <>
        <Input
          id={id}
          name={key}
          type="password"
          autoComplete="new-password"
          placeholder={placeholder}
          aria-invalid={!!errors[key]}
          aria-describedby={errors[key] ? id + "-error" : uid + "-message"}
          onChange={() => {
            setErrors((previous) => ({ ...previous, [key]: undefined }));
            setComplete(false);
          }}
        />
        {errors[key] && <FieldError id={id + "-error"}>{errors[key]}</FieldError>}
      </>
    );
  }
  return (
    <form
      aria-label="Change password"
      autoComplete="off"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit(event.currentTarget);
      }}
    >
      <AccountCard
        title="Change password"
        description="Access protection"
        footer={
          <>
            <span
              className="me-auto text-xs text-muted-foreground"
              id={uid + "-message"}
              role="status"
            >
              {complete ? "Preview check passed. All three fields were cleared." : label}
            </span>
            <Button type="submit">Update password</Button>
          </>
        }
      >
        <SettingsRow
          id={uid + "current"}
          title="Current password"
          description="Verify your identity before making changes."
          invalid={!!errors.current}
        >
          {input("current", "Enter current password")}
        </SettingsRow>
        <SettingsRow
          title="New password"
          description="Use at least 12 characters and a unique phrase."
        >
          <div className="grid min-w-0 gap-4">
            <Field data-invalid={!!errors.next}>
              <FieldLabel htmlFor={uid + "next"}>New password</FieldLabel>
              {input("next", "Create a new password")}
            </Field>
            <Field data-invalid={!!errors.confirm}>
              <FieldLabel htmlFor={uid + "confirm"}>Confirm password</FieldLabel>
              {input("confirm", "Confirm the new password")}
            </Field>
          </div>
        </SettingsRow>
      </AccountCard>
    </form>
  );
}

function TwoStep({ model }: { model: EchoSettingsModel }) {
  const uid = useId();
  const [number, setNumber] = useState(String(model.draft.phone));
  const issue = recoveryPhoneIssue(number);
  return (
    <AccountCard title="Two-step verification" description="Extra sign-in checks">
      <SettingsFields
        idPrefix={uid}
        fields={[
          {
            id: "authenticator",
            type: "switch",
            label: "Authenticator app",
            badge: (
              <Badge variant="focus-light" size="sm">
                Recommended
              </Badge>
            ),
            description: "Use one-time codes from an app.",
          },
          {
            id: "phone",
            label: "Recovery phone",
            prefix: "+1",
            description: "Used if you lose access to your authenticator app.",
            error: issue,
          },
          {
            id: "delivery",
            label: "Delivery method",
            description: "Choose how backup verification requests are delivered.",
            options: ["Authenticator first", "SMS fallback", "Email fallback"],
          },
          {
            id: "trusted",
            type: "switch",
            label: "Trusted devices",
            description: "Skip repeat prompts on known devices.",
          },
        ]}
        value={{ ...model.draft, phone: number }}
        onValueChange={(key, value) => {
          if (key === "phone") {
            setNumber(String(value));
            if (recoveryPhoneIssue(String(value))) return;
          }
          if (key === "authenticator" && !value && model.draft.delivery === "Authenticator first")
            model.immediate("delivery", "Email fallback");
          if (key === "delivery" && value === "Authenticator first")
            model.immediate("authenticator", true);
          model.immediate(key, value);
        }}
      />
    </AccountCard>
  );
}

const sessions = [
  { name: "Chrome on macOS", detail: "San Francisco, CA · Active now", icon: Monitor },
  { name: "Safari on iPhone", detail: "San Francisco, CA · 2 hours ago", icon: Smartphone },
  { name: "Firefox on Windows", detail: "New York, NY · 3 days ago", icon: Monitor },
];

export function AccountSecurity({ model }: { model: EchoSettingsModel }) {
  const [confirm, setConfirm] = useState<{ anchor: HTMLElement; session?: string } | null>(null);
  const [removed, setRemoved] = useState("");
  const undo = useRef<HTMLButtonElement>(null);
  const closeAccount = useRef<HTMLButtonElement>(null);
  return (
    <>
      <PasswordExample />
      <TwoStep model={model} />
      <AccountCard
        title="Active sessions"
        description="Signed-in devices"
        footer={
          removed ? (
            <>
              <span role="status" className="me-auto text-xs text-muted-foreground">
                Revoked {removed} locally.
              </span>
              <Button
                ref={undo}
                variant="outline"
                onClick={() => {
                  model.setSessions((current) => [...current, removed]);
                  setRemoved("");
                }}
              >
                Undo
              </Button>
            </>
          ) : undefined
        }
      >
        {sessions.map(({ name, detail, icon: Icon }, index) => {
          if (index && !model.sessions.includes(name)) return null;
          return (
            <Item
              key={name}
              role="group"
              aria-label={name}
              className="gap-4 rounded-none border-x-0 border-y-0 px-5 py-3.5"
            >
              <IconTile variant="elevated" size="sm" className="text-muted-foreground">
                <Icon />
              </IconTile>
              <ItemContent className="min-w-0 basis-36 gap-0.5">
                <ItemTitle className="line-clamp-none flex-wrap">
                  {name}
                  {!index && (
                    <Badge variant="success-light" size="sm">
                      Current
                    </Badge>
                  )}
                </ItemTitle>
                <ItemDescription className="line-clamp-none">{detail}</ItemDescription>
              </ItemContent>
              <ItemActions className="ms-auto">
                {index === 0 ? (
                  <Button disabled variant="outline" size="sm">
                    This device
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={(event) => setConfirm({ session: name, anchor: event.currentTarget })}
                  >
                    <LogOut />
                    Revoke
                  </Button>
                )}
              </ItemActions>
            </Item>
          );
        })}
      </AccountCard>
      <AccountCard title="Delete account" description="Irreversible changes">
        <SettingsRow
          title="Close account"
          description="Permanently remove your local account, sessions, and recovery settings."
        >
          <div className="flex flex-col items-start gap-2.5 md:items-end">
            <p className="text-xs text-muted-foreground">This action cannot be undone.</p>
            <Button
              ref={closeAccount}
              variant="destructive"
              className="bg-destructive/10 text-destructive hover:bg-destructive/20"
              onClick={(event) => setConfirm({ anchor: event.currentTarget })}
            >
              Delete account
            </Button>
          </div>
        </SettingsRow>
      </AccountCard>
      {confirm && (
        <ExampleConfirmation
          destructive
          anchor={confirm.anchor}
          fallback={confirm.session ? undo : closeAccount}
          close={() => setConfirm(null)}
          title={confirm.session ? "Revoke session?" : "Delete preview account?"}
          description={
            confirm.session
              ? "Remove " +
                confirm.session +
                " from this local session list. No device will be contacted."
              : "Clear this preview and its local drafts. Your real account will remain unchanged."
          }
          label={confirm.session ? "Revoke session" : "Delete preview account"}
          apply={() => {
            if (confirm.session) {
              setRemoved(confirm.session);
              model.setSessions((current) => current.filter((name) => name !== confirm.session));
            } else model.clearAccount();
          }}
        />
      )}
    </>
  );
}
