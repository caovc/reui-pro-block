// Echo's existing local account model plus the shared c-tabs-3/c-alert-3 profile.
import { useId, useState } from "react";
import { Bell, CreditCard, Shield, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import type { BlockProps } from "@/data/types";
import {
  useEchoSettingsModel,
  type EchoSettingsModel,
} from "@/templates/workflow/echo-settings-data";
import {
  SettingsChoice,
  SettingsFields,
  SettingsRow,
} from "./dialog-variants/workspace/settings-panel";
import { AccountCard, AccountTabs, ProfileRows, SaveIdentity } from "./preferences-personal-layout";
import { ProfileNotice } from "./preferences-personal-fields";
import { useIdentity } from "./preferences-personal-state";
import { AccountSecurity } from "./preferences-account-security";
import { AccountPayment } from "./preferences-account-payment";

function MyProfile() {
  const profile = useIdentity("account");
  const review = () => document.getElementById(profile.id("name"))?.focus();
  return (
    <>
      <ProfileNotice
        title="Complete your profile."
        description="Add a photo and keep your role and timezone current."
        icon={User}
        review={review}
        onDismiss={review}
      >
        Update
      </ProfileNotice>
      <form
        aria-label="My profile"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          profile.save();
        }}
      >
        <AccountCard
          title="My profile"
          description="Public account details"
          footer={<SaveIdentity profile={profile} />}
        >
          <ProfileRows profile={profile} />
        </AccountCard>
      </form>
    </>
  );
}

const quietChoices = [
  ["quietStart", "Start", ["6:00 PM", "8:00 PM", "10:00 PM", "11:00 PM"]],
  ["quietEnd", "End", ["6:00 AM", "8:00 AM", "9:00 AM", "10:00 AM"]],
] as const;

function AccountNotifications({ model }: { model: EchoSettingsModel }) {
  const uid = useId();
  const [message, setMessage] = useState("");
  function change(key: string, value: string | boolean) {
    model.change(key, value);
    setMessage("");
  }
  const fields = { idPrefix: uid, value: model.draft, onValueChange: change };
  return (
    <>
      <AccountCard title="Activity alerts" description="Desktop and badge">
        <SettingsFields
          {...fields}
          fields={[
            {
              id: "desktop",
              label: "Desktop notifications",
              description: "Show alerts for mentions and approvals.",
              type: "switch",
            },
          ]}
        />
        <SettingsRow title="Quiet hours" description="Hold non-urgent alerts outside your workday.">
          <div className="grid min-w-0 grid-cols-2 gap-3 max-[350px]:grid-cols-1">
            {quietChoices.map(([key, label, options]) => (
              <Field key={key} className="min-w-0">
                <FieldLabel htmlFor={uid + key}>{label}</FieldLabel>
                <SettingsChoice
                  id={uid + key}
                  value={String(model.draft[key])}
                  options={options}
                  onChange={(value) => change(key, value)}
                />
              </Field>
            ))}
          </div>
        </SettingsRow>
        <SettingsFields
          {...fields}
          fields={[
            {
              id: "unread",
              label: "Unread badge",
              description: "Display a badge when new activity arrives.",
              type: "switch",
            },
            {
              id: "dismiss",
              label: "Auto dismiss",
              description: "Choose how long alerts stay visible.",
              options: ["5 minutes", "10 minutes", "15 minutes", "30 minutes"],
            },
          ]}
        />
      </AccountCard>
      <AccountCard
        title="Email updates"
        description="Inbox preferences"
        footer={
          <>
            <span role="status" className="me-auto text-xs text-muted-foreground empty:hidden">
              {message}
            </span>
            <Button
              variant="outline"
              onClick={() => {
                model.resetNotifications();
                setMessage("Restored the preview defaults.");
              }}
            >
              Reset
            </Button>
            <Button
              onClick={() => {
                if (model.save("Notifications")) setMessage("Preferences saved locally.");
              }}
            >
              Save preferences
            </Button>
          </>
        }
      >
        <SettingsFields
          {...fields}
          fields={[
            {
              id: "team",
              label: "Team communication",
              description: "Messages, approvals, and activity summaries.",
              type: "switch",
            },
            {
              id: "announcements",
              label: "Product announcements",
              description: "Releases, improvements, and launches.",
              type: "switch",
            },
            {
              id: "digest",
              label: "Weekly digest",
              description: "A recap of workspaces, mentions, and tasks.",
              type: "switch",
            },
            {
              id: "cadence",
              label: "Digest cadence",
              description: "Set how often summary emails arrive.",
              options: ["Daily summary", "Weekly digest", "Only mentions"],
              disabled: !model.draft.digest,
            },
          ]}
        />
      </AccountCard>
    </>
  );
}

function AccountPreview({ label, restart }: { label: string; restart: () => void }) {
  const model = useEchoSettingsModel();
  if (model.signedOut)
    return (
      <section aria-label={label} className="reui-reference mx-auto max-w-xl p-5 md:pt-12">
        <Card>
          <CardContent className="space-y-4 text-sm">
            <h1 className="text-lg font-semibold">Preview account cleared</h1>
            <p className="text-muted-foreground">
              The local session and its drafts have been removed. Your real account is unchanged.
            </p>
            <Button
              ref={(button) => {
                button?.focus();
              }}
              onClick={restart}
            >
              Start a new preview
            </Button>
          </CardContent>
        </Card>
      </section>
    );
  return (
    <AccountTabs
      label={label}
      sections={[
        { label: "My Profile", icon: User, panel: <MyProfile /> },
        {
          label: "Security",
          icon: Shield,
          panel: <AccountSecurity model={model} />,
          keepMounted: false,
        },
        { label: "Notifications", icon: Bell, panel: <AccountNotifications model={model} /> },
        { label: "Billing", icon: CreditCard, panel: <AccountPayment model={model} /> },
      ]}
    />
  );
}

export default function AccountPreferences({ block }: BlockProps) {
  const [revision, setRevision] = useState(0);
  return (
    <AccountPreview
      key={revision}
      label={block.name}
      restart={() => setRevision((value) => value + 1)}
    />
  );
}
