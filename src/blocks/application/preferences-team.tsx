// Reuse the Drive settings Frame, team DataGrid (free c-data-grid-23) and billing controls.
import { useId, useMemo, useState } from "react";
import { Building2, CreditCard, User, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import type { BlockProps } from "@/data/types";
import {
  DriveSettingsCard,
  DriveSettingsDialog,
} from "@/templates/collaboration/drive-settings-components";
import { DriveRichChoice } from "@/templates/collaboration/drive-settings-free";
import {
  useDriveSettingsModel,
  type DriveSettingsModel,
} from "@/templates/collaboration/drive-settings-model";
import {
  driveDigestOptions,
  driveLanguageOptions,
} from "@/templates/collaboration/drive-settings-options";
import {
  DriveMemberAvatar,
  DriveMemberStatusBadge,
  DriveTeamSettings,
} from "@/templates/collaboration/drive-settings-team";
import "@/templates/collaboration/drive-settings.css";
import { SettingsRow } from "./dialog-variants/workspace/settings-panel";
import { reviewAddress } from "./editor-member-model";
import { AccountTabs, ProfileRows, SaveIdentity } from "./preferences-personal-layout";
import { useIdentity, type IdentityState } from "./preferences-personal-state";
import { TeamBilling } from "./preferences-team-finance";
import { teamPreviewMembers, landingViews } from "./preferences-team-model";
import { WorkspacePanel } from "./preferences-team-workspace";

function TeamProfile({ profile }: { profile: IdentityState }) {
  const uid = useId();
  const [preferences, setPreferences] = useState({
    language: "English (US)",
    landing: "Priority inbox",
    digest: "Weekly summary",
    briefing: true,
  });
  return (
    <>
      <form
        noValidate
        aria-label="Profile details"
        onSubmit={(event) => {
          event.preventDefault();
          profile.save();
        }}
      >
        <DriveSettingsCard
          title="Profile Details"
          description="Personal account info."
          dense={false}
          footer={<SaveIdentity profile={profile} />}
        >
          <ProfileRows profile={profile} />
        </DriveSettingsCard>
      </form>
      <DriveSettingsCard
        title="Profile Preferences"
        description="Default workspace behavior."
        dense={false}
      >
        {(
          [
            ["language", "Language", driveLanguageOptions],
            ["landing", "Landing View", landingViews],
            ["digest", "Digest Cadence", driveDigestOptions],
          ] as const
        ).map(([key, label, options]) => (
          <SettingsRow key={key} id={uid + key} title={label}>
            <DriveRichChoice
              id={uid + key}
              value={preferences[key]}
              options={options}
              onChange={(value) => setPreferences({ ...preferences, [key]: value })}
            />
          </SettingsRow>
        ))}
        <SettingsRow
          id={uid + "briefing"}
          title="Daily Briefing"
          description="Morning recap before meetings."
        >
          <Switch
            id={uid + "briefing"}
            checked={preferences.briefing}
            onCheckedChange={(briefing) => setPreferences({ ...preferences, briefing })}
          />
        </SettingsRow>
      </DriveSettingsCard>
    </>
  );
}

function MemberPanel({ model }: { model: DriveSettingsModel }) {
  const [view, setView] = useState<{ id: string; trigger: HTMLElement | null } | null>(null);
  const [feedback, setFeedback] = useState("");
  const selected = model.members.find((member) => member.id === view?.id);
  const invite: DriveSettingsModel["invite"] = (email, access, note) => {
    const next = reviewAddress(
      email,
      model.members.map((member) => member.email),
    );
    if (next.error) {
      setFeedback(next.error);
      return;
    }
    model.invite(next.email, access, note.trim());
    setFeedback("Invitation added locally for " + next.email + ". No email was sent.");
  };
  return (
    <>
      {feedback && (
        <p role="status" className="text-muted-foreground [overflow-wrap:anywhere]">
          {feedback}
        </p>
      )}
      <DriveTeamSettings
        initialPageSize={5}
        model={{ ...model, invite }}
        navigation={{
          href: () => window.location.href,
          onNavigate: (_, id, trigger) => {
            const member = model.members.find((member) => member.id === id);
            if (member) setView({ id: member.id, trigger: trigger ?? null });
          },
        }}
      />
      {selected && (
        <DriveSettingsDialog
          title={selected.name}
          description={selected.email}
          returnFocus={view?.trigger}
          onClose={() => setView(null)}
        >
          <div className="flex items-center gap-2">
            <DriveMemberAvatar name={selected.name} />
            <strong>{selected.access}</strong>
            <DriveMemberStatusBadge status={selected.status} />
          </div>
          <p>
            {selected.role} · {selected.department}
          </p>
          {selected.note && (
            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{selected.note}</p>
          )}
          <p role="status">Local session resets: {model.sessionResets[selected.id] ?? 0}</p>
          <Button type="button" variant="outline" onClick={() => model.resetSession(selected.id)}>
            Reset session
          </Button>
        </DriveSettingsDialog>
      )}
    </>
  );
}

export default function TeamPreferences({ block }: BlockProps) {
  const profile = useIdentity("team");
  const base = useDriveSettingsModel({ initialMembers: teamPreviewMembers });
  const members = useMemo(
    () =>
      base.members.map((member) =>
        member.id === "alex-rivera"
          ? { ...member, name: profile.saved.name, email: profile.saved.email }
          : member,
      ),
    [base.members, profile.saved.name, profile.saved.email],
  );
  const model = { ...base, members };
  return (
    <AccountTabs
      team
      label={block.name}
      sections={[
        { label: "Profile", icon: User, panel: <TeamProfile profile={profile} /> },
        { label: "Workspace", icon: Building2, panel: <WorkspacePanel model={model} /> },
        { label: "Team", icon: Users, panel: <MemberPanel model={model} /> },
        { label: "Billing", icon: CreditCard, panel: <TeamBilling model={model} /> },
      ]}
    />
  );
}
