// Privacy controls use the free ReUI Frame, Item and Switch components.
// Saving and changing ad preferences applies only to the current local draft.
import { useState } from "react";
import {
  CircleUser,
  LocateFixed,
  Mail,
  MapPin,
  Search,
  Settings2,
  ShieldAlert,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { FrameFooter } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { DashboardDialog } from "./dash-shared";
import { PreferenceGroup, PreferenceRow, PreferenceSwitch } from "./preferences-rows";

const initial = {
  search: false,
  read: false,
  services: true,
  publicProfile: true,
  location: false,
  interests: false,
  activity: false,
  reporting: false,
};
const first = [
  [
    "search",
    "Show up in search results",
    "Control your visibility by choosing if you appear in search results.",
    Search,
  ],
  [
    "read",
    "Manage Read Receipts for Messages",
    "Enable or disable read receipts for private messages.",
    Mail,
  ],
  [
    "services",
    "Enable Location-Based Services",
    "Allow the app to access and use your location for personalized content.",
    MapPin,
  ],
] as const;
const last = [
  [
    "publicProfile",
    "Allow public profile",
    "Enable users to create and display a profile publicly.",
    CircleUser,
  ],
  [
    "location",
    "Allow use location",
    "Enable feature to use and share the user's location.",
    LocateFixed,
  ],
] as const;

function AdPreferences({
  trigger,
  draft,
  cancel,
  apply,
}: {
  trigger: HTMLElement;
  draft: typeof initial;
  cancel: () => void;
  apply: (settings: Pick<typeof initial, "interests" | "activity">) => void;
}) {
  const [interests, setInterests] = useState(draft.interests);
  const [activity, setActivity] = useState(draft.activity);
  return (
    <DashboardDialog
      title="Ad Personalization Settings"
      description="Choose which signals this preview can use. No browsing data is collected."
      onClose={cancel}
      returnTo={trigger}
    >
      <div className="divide-y rounded-xl border">
        <PreferenceSwitch
          title="Interests"
          description="Use topics you follow."
          value={interests}
          change={setInterests}
        />
        <PreferenceSwitch
          title="Workspace activity"
          description="Use recent activity in this workspace."
          value={activity}
          change={setActivity}
        />
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={cancel}>
          Cancel
        </Button>
        <Button onClick={() => apply({ interests, activity })}>Apply</Button>
      </DialogFooter>
    </DashboardDialog>
  );
}

export default function PrivacyPreferences() {
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [message, setMessage] = useState("");
  const [trigger, open] = useState<HTMLElement | null>(null);
  const patch = (next: Partial<typeof initial>) => {
    setDraft((prev) => ({ ...prev, ...next }));
    setMessage("");
  };
  function row([key, title, description, icon]: (typeof first)[number] | (typeof last)[number]) {
    return (
      <PreferenceSwitch
        key={key}
        title={title}
        description={description}
        icon={icon}
        badge={
          key === "search" || key === "read" ? (
            <Badge size="sm" variant="secondary">
              Pro
            </Badge>
          ) : undefined
        }
        value={draft[key]}
        change={(value) => patch({ [key]: value })}
        className="p-3.5 sm:gap-4 [&_[data-slot=item-title]]:font-semibold"
      />
    );
  }
  return (
    <section className="reui-reference min-h-svh p-8 text-sm max-[365px]:p-4 sm:p-16">
      <div className="mx-auto max-w-2xl">
        <PreferenceGroup
          title="Privacy & Preferences"
          description="Manage your account privacy settings and preferences to control how your data is used."
          footer={
            <FrameFooter className="flex-row flex-wrap items-center justify-between gap-2 py-2">
              <Button
                variant="outline"
                onClick={() => {
                  setDraft(saved);
                  setMessage("Changes discarded.");
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setSaved(draft);
                  setMessage("Privacy preferences saved in this preview.");
                }}
              >
                Save changes
              </Button>
            </FrameFooter>
          }
        >
          {first.map(row)}
          <PreferenceRow
            title="Ad Personalization Settings"
            description="Customize how ads are targeted to your interests."
            icon={Settings2}
            badge={
              <Badge size="sm" variant="focus-light">
                Beta
              </Badge>
            }
            className="p-3.5 sm:gap-4 [&_[data-slot=item-title]]:font-semibold"
          >
            <Button variant="outline" size="sm" onClick={(e) => open(e.currentTarget)}>
              Setup
            </Button>
          </PreferenceRow>
          {last.map(row)}
          <PreferenceRow
            title="Private vulnerability reporting"
            description="Confidential channel for reporting system vulnerabilities."
            icon={ShieldAlert}
            badge={
              <Badge size="sm" variant="focus-light">
                Beta
              </Badge>
            }
            stacked
            className="p-3.5 sm:gap-4 [&_[data-slot=item-title]]:font-semibold"
          >
            <Button
              size="sm"
              variant="ghost"
              className="aria-pressed:bg-destructive/10 aria-pressed:text-destructive"
              aria-pressed={!draft.reporting}
              onClick={() => patch({ reporting: false })}
            >
              Disable all
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="aria-pressed:border-success aria-pressed:bg-success/10 aria-pressed:text-success-foreground"
              aria-pressed={draft.reporting}
              onClick={() => patch({ reporting: true })}
            >
              Enable all
            </Button>
          </PreferenceRow>
        </PreferenceGroup>
        {message && (
          <p role="status" className="mt-3 text-center text-muted-foreground">
            {message}
          </p>
        )}
      </div>
      {trigger && (
        <AdPreferences
          draft={draft}
          trigger={trigger}
          cancel={() => open(null)}
          apply={(changes) => {
            patch(changes);
            open(null);
          }}
        />
      )}
    </section>
  );
}
