// Free ReUI c-file-upload-2, ColorPicker swatches and c-select-27 with the Drive settings Frame.
import { useId, useState } from "react";
import { Upload, X } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { ColorPicker, ColorPickerSwatches } from "@/components/reui/color-picker";
import { Button } from "@/components/ui/button";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import {
  DriveSettingsCard,
  DriveSettingsDialog,
} from "@/templates/collaboration/drive-settings-components";
import { DriveRichChoice } from "@/templates/collaboration/drive-settings-free";
import type { DriveSettingsModel } from "@/templates/collaboration/drive-settings-model";
import logo from "@/templates/collaboration/drive-settings-free/bricklane-logo.svg";
import { LocalAvatarUpload } from "./dialog-variants/workspace/free/avatar-upload";
import { SettingsFields, SettingsRow } from "./dialog-variants/workspace/settings-panel";
import { useProfilePhoto } from "./editor-profile-photo";
import { landingViews, reviewWorkspace } from "./preferences-team-model";

const accents = [
  { label: "Graphite", value: "#5b6172" },
  { label: "Cobalt", value: "#526fff" },
  { label: "Teal", value: "#0f9e99" },
  { label: "Mint", value: "#40ba88" },
  { label: "Orange", value: "#ef7b15" },
  { label: "Rose", value: "#e75a8d" },
];

export function WorkspacePanel({ model }: { model: DriveSettingsModel }) {
  const uid = useId();
  const photo = useProfilePhoto(logo);
  const [draft, setDraft] = useState({ ...model.workspace, accent: accents[2]! });
  const [savedColor, setSavedColor] = useState(draft.accent.label);
  const [preview, setPreview] = useState<HTMLElement | null>(null);
  const [attempted, setAttempted] = useState(false);
  const [message, setMessage] = useState("");
  const [preferences, setPreferences] = useState({
    ...model.workspacePreferences,
    landingView: "Pipeline board",
  });
  const { value, errors } = reviewWorkspace(draft);
  function save() {
    const first = Object.keys(errors)[0];
    setAttempted(true);
    if (first) {
      document.getElementById(uid + "-" + first)?.focus();
      setMessage("Check your workspace details.");
      return;
    }
    model.saveWorkspace(value);
    setSavedColor(draft.accent.label);
    setDraft({ ...value, accent: draft.accent });
    setAttempted(false);
    photo.save();
    setMessage("Workspace saved in this preview.");
  }
  return (
    <>
      <form
        aria-label="Workspace details"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <DriveSettingsCard
          title="Workspace Details"
          description="Brand and contact info."
          dense={false}
          footer={
            <>
              <span className="me-auto text-xs text-muted-foreground empty:hidden" role="status">
                {photo.dirty ? "Logo changes are ready to save." : message}
              </span>
              <Button
                type="button"
                variant="outline"
                onClick={(event) => setPreview(event.currentTarget)}
              >
                Preview brand
              </Button>
              <Button type="submit">Save workspace</Button>
            </>
          }
        >
          <SettingsRow title="Workspace Logo" description="Used in navigation and shared links.">
            <div className="ds-upload ds-upload-logo">
              <LocalAvatarUpload
                key={photo.version}
                {...photo.bindings}
                accept="image/png,image/jpeg,image/gif"
                label="Upload workspace logo"
                changeLabel={
                  <>
                    <Upload />
                    Change
                  </>
                }
                removeLabel={
                  <>
                    <X />
                    Remove
                  </>
                }
                className="[&>div:nth-child(2)]:flex-wrap"
              />
            </div>
          </SettingsRow>
          <SettingsFields
            idPrefix={uid}
            fields={[
              {
                id: "workspaceName",
                label: "Workspace Name",
                error: attempted ? errors.workspaceName : undefined,
              },
              {
                id: "subdomain",
                label: "Workspace URL",
                description: "Link for teammates and clients.",
                suffix: ".brick.test",
                error: attempted ? errors.subdomain : undefined,
              },
              {
                id: "supportEmail",
                label: "Support Email",
                type: "email",
                description: "Shown on help surfaces.",
                error: attempted ? errors.supportEmail : undefined,
              },
            ]}
            value={{
              workspaceName: draft.workspaceName,
              subdomain: draft.subdomain,
              supportEmail: draft.supportEmail,
            }}
            onValueChange={(key, next) => {
              setDraft({ ...draft, [key]: next });
              setMessage("");
            }}
          />
          <SettingsRow
            title="Accent Color"
            description="Used for highlights and links. Select one accent."
          >
            <ColorPicker
              value={draft.accent.value}
              onValueChange={(hex) => {
                const accent = accents.find((option) => option.value === hex?.toLowerCase());
                if (accent) {
                  setDraft({ ...draft, accent });
                  setMessage("");
                }
              }}
            >
              <ColorPickerSwatches
                aria-label="Accent Color"
                shape="circle"
                colors={accents}
                className="flex flex-wrap justify-start gap-2 md:justify-end [--color-picker-swatch-size:1.5rem] [&_[aria-selected=true]]:ring-2 [&_[aria-selected=true]]:ring-foreground/65 [&_[aria-selected=true]]:ring-offset-2 [&_[aria-selected=true]]:ring-offset-background [&_[aria-selected=true]_svg]:sr-only"
              />
            </ColorPicker>
          </SettingsRow>
        </DriveSettingsCard>
      </form>
      <DriveSettingsCard
        title="Workspace Preferences"
        description="Sharing and automation defaults."
        dense={false}
      >
        <SettingsRow id={uid + "-landing"} title="Default Landing View">
          <DriveRichChoice
            id={uid + "-landing"}
            value={preferences.landingView}
            options={landingViews}
            onChange={(landingView) => setPreferences({ ...preferences, landingView })}
          />
        </SettingsRow>
        <SettingsFields
          idPrefix={uid}
          value={preferences}
          fields={[
            {
              id: "externalSharing",
              label: "External Sharing",
              type: "switch",
              description: "Create client-safe links.",
            },
            {
              id: "aiProjectRecaps",
              label: "AI Project Recaps",
              type: "switch",
              description: "Short recaps as work changes.",
            },
          ]}
          onValueChange={(key, next) => setPreferences({ ...preferences, [key]: next })}
        />
      </DriveSettingsCard>
      <DriveSettingsCard
        title="Workspace Summary"
        description="Brand, routing, and region."
        dense={false}
      >
        <ItemGroup className="gap-0 divide-y px-3">
          {[
            [
              "Verified domain",
              model.workspace.subdomain + ".brick.test",
              "Custom links, invites, and shared pages resolve here.",
            ],
            ["Data region", "US East", "Primary routing for customer and workspace data."],
            [
              "Brand posture",
              savedColor + " accent",
              "Applied to shared flows and workspace navigation.",
            ],
          ].map(([name, detail, description], index) => (
            <Item key={name} className="items-start rounded-none border-0 px-0 py-3">
              <ItemContent>
                <p className="text-xs text-muted-foreground">{name}</p>
                <ItemTitle className="break-all">{detail}</ItemTitle>
                <ItemDescription className="line-clamp-none">{description}</ItemDescription>
              </ItemContent>
              {!index && (
                <Badge variant="success-light" size="sm">
                  Active
                </Badge>
              )}
            </Item>
          ))}
        </ItemGroup>
      </DriveSettingsCard>
      {preview && (
        <DriveSettingsDialog
          returnFocus={preview}
          title="Preview brand"
          description="This is how your current draft appears on a shared page."
          onClose={() => setPreview(null)}
        >
          <div
            className="min-w-0 rounded-xl border border-t-4 p-4 [overflow-wrap:anywhere]"
            style={{ borderTopColor: draft.accent.value }}
          >
            <div className="flex flex-wrap items-center gap-2">
              {photo.photo && (
                <img
                  alt="Workspace logo"
                  src={photo.photo}
                  className="size-10 rounded-lg object-cover"
                />
              )}
              <strong>{value.workspaceName || "Untitled workspace"}</strong>
            </div>
            <p className="mt-4 text-sm">{value.subdomain}.brick.test</p>
            <p className="text-sm text-muted-foreground">{value.supportEmail}</p>
            <Badge className="mt-3" variant="secondary">
              {draft.accent.label} accent
            </Badge>
          </div>
        </DriveSettingsDialog>
      )}
    </>
  );
}
