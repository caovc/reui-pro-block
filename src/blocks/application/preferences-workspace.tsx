// Free ReUI c-frame-1, c-item-1, c-switch-2 and c-badge-1. Member avatars
// and the overflow popover share the timeline's free ReUI participants list.
import { useId, useState } from "react";
import { Bell, Bot, FileText, Globe, Link, Mail, Sparkles, Users } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Choice } from "../data/grid-advanced-shared";
import { DashboardDialog } from "./dash-shared";
import { Participants } from "./history-shared";
import {
  PreferenceGroup,
  PreferencePage,
  PreferenceRow,
  PreferenceSwitch,
} from "./preferences-rows";
import {
  activeTeam,
  collaborators,
  publishingHost,
  roles,
  workspaceAccess,
  workspaceOwner,
} from "./preferences-workspace-model";

const publishing = [
  {
    key: "subdomain",
    title: "Subdomain",
    action: "Edit subdomain",
    icon: Globe,
    hint: "Short hostname visitors use before your custom domain.",
  },
  {
    key: "domain",
    title: "Custom domain",
    action: "Connect domain",
    icon: Link,
    hint: "Bring your brand URL and serve it over HTTPS.",
  },
  {
    key: "content",
    title: "Default content",
    action: "Change default",
    icon: FileText,
    hint: "What new visitors see when they land on your site.",
  },
] as const;

const landingOptions = ["Homepage", "Latest updates", "Documentation"];

const switches = {
  semantic: {
    title: "Enable AI semantic search",
    description: "Find content by meaning, not exact wording.",
    icon: Bot,
    badge: (
      <Badge size="xs" variant="secondary">
        Smart
      </Badge>
    ),
  },
  insight: {
    title: "Enable AI insight",
    description: "Surface patterns and highlights from your workspace.",
    icon: Sparkles,
    badge: (
      <Badge size="xs" variant="focus-light">
        Beta
      </Badge>
    ),
  },
  digest: {
    title: "Email digest",
    description: "Weekly summary of activity and mentions in this workspace.",
    icon: Mail,
    badge: (
      <Badge size="xs" variant="outline">
        Weekly
      </Badge>
    ),
  },
  alerts: {
    title: "In-app alerts",
    description: "Show real-time notifications while you are working here.",
    icon: Bell,
    badge: (
      <Badge size="xs" variant="focus-light">
        Instant
      </Badge>
    ),
  },
};

type PublishingKey = (typeof publishing)[number]["key"];
type PublishingState = Record<PublishingKey, string>;
type Editing = {
  trigger: HTMLElement;
  key: PublishingKey | "members";
};

function PublishingDialog({
  editing,
  current,
  close,
  save,
}: {
  editing: Editing & { key: PublishingKey };
  current: string;
  close: () => void;
  save: (next: string) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(current);
  const [issue, setIssue] = useState("");
  const { key } = editing;
  const setting = publishing.find((item) => item.key === key)!;

  return (
    <DashboardDialog
      title={setting.action}
      description="This preview saves local settings only. It never updates a live site or DNS record."
      onClose={close}
      returnTo={editing.trigger}
    >
      <form
        className="grid min-w-0 gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (key === "content") {
            save(draft);
            return;
          }
          const next = publishingHost(draft, key);
          if (!next) {
            setIssue(
              key === "domain"
                ? "Enter a hostname such as notes.example, without a URL or path."
                : "Use 1–63 letters, numbers or internal hyphens.",
            );
            return;
          }
          save(next);
        }}
      >
        {key === "content" ? (
          <Choice
            className="w-full"
            value={draft}
            onChange={setDraft}
            label="Default content"
            options={landingOptions}
          />
        ) : (
          <Field data-invalid={Boolean(issue)}>
            <FieldLabel htmlFor={id}>{setting.title}</FieldLabel>
            <Input
              id={id}
              value={draft}
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="none"
              placeholder={key === "domain" ? "notes.example" : "studio"}
              aria-invalid={Boolean(issue)}
              aria-describedby={issue ? id + "-error" : undefined}
              onChange={(event) => {
                setDraft(event.target.value);
                setIssue("");
              }}
            />
            {issue && <FieldError id={id + "-error"}>{issue}</FieldError>}
          </Field>
        )}
        <DialogFooter>
          {key === "domain" && current && (
            <Button className="sm:me-auto" type="button" variant="outline" onClick={() => save("")}>
              Disconnect
            </Button>
          )}
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit">Save changes</Button>
        </DialogFooter>
      </form>
    </DashboardDialog>
  );
}

function TeamDialog({
  trigger,
  access,
  close,
  save,
}: {
  trigger: HTMLElement;
  access: Record<string, string>;
  close: () => void;
  save: (next: Record<string, string>) => void;
}) {
  const [draft, setDraft] = useState(access);

  return (
    <DashboardDialog
      title="Manage members"
      description="Edit access in this example workspace. No invitations will be sent."
      onClose={close}
      returnTo={trigger}
    >
      <div className="grid min-w-0 divide-y text-sm">
        <div className="flex items-center justify-between gap-2 py-2">
          {workspaceOwner}
          <Badge variant="outline">Owner</Badge>
        </div>
        {collaborators.map((name) => (
          <div key={name} className="flex min-w-0 items-center justify-between gap-2 py-2">
            <span className="wrap-anywhere">{name}</span>
            <Choice
              label={name + " access"}
              options={roles}
              value={draft[name]}
              onChange={(next) => setDraft((previous) => ({ ...previous, [name]: next }))}
            />
          </div>
        ))}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={() => setDraft(workspaceAccess())}>
          Reset access
        </Button>
        <Button variant="outline" onClick={close}>
          Cancel
        </Button>
        <Button onClick={() => save(draft)}>Save members</Button>
      </DialogFooter>
    </DashboardDialog>
  );
}

export default function WorkspacePreferences() {
  const [features, setFeatures] = useState({
    semantic: true,
    insight: true,
    digest: true,
    alerts: true,
  });
  const [site, setSite] = useState<PublishingState>({
    subdomain: "",
    domain: "",
    content: landingOptions[0],
  });
  const [access, setAccess] = useState(workspaceAccess);
  const [editing, setEditing] = useState<Editing | null>(null);
  const members = activeTeam(access);
  const close = () => setEditing(null);
  const toggle = (key: keyof typeof switches) => (
    <PreferenceSwitch
      {...switches[key]}
      value={features[key]}
      change={(next) => setFeatures((previous) => ({ ...previous, [key]: next }))}
    />
  );

  return (
    <PreferencePage>
      <PreferenceGroup title="AI features">
        {toggle("semantic")}
        {toggle("insight")}
      </PreferenceGroup>

      <PreferenceGroup title="Publishing">
        {publishing.map(({ key, icon, title, hint, action }) => (
          <PreferenceRow
            key={key}
            title={title}
            icon={icon}
            className="max-sm:[&_[data-slot=item-description]]:line-clamp-2"
            compact
            description={key === "content" ? hint : site[key] || hint}
            badge={
              key === "subdomain" ? (
                <Badge size="xs" variant="outline">
                  Fallback
                </Badge>
              ) : key === "domain" ? (
                <Badge size="xs" variant="success-light">
                  HTTPS
                </Badge>
              ) : (
                <Badge size="xs" variant="warning-light">
                  {site.content}
                </Badge>
              )
            }
          >
            <Button
              variant="outline"
              size="sm"
              onClick={(event) => setEditing({ trigger: event.currentTarget, key })}
            >
              {key === "domain" && site.domain ? "Edit domain" : action}
            </Button>
          </PreferenceRow>
        ))}
      </PreferenceGroup>

      <PreferenceGroup title="Collaboration">
        <PreferenceRow
          title="Workspace team"
          icon={Users}
          compact
          description={<Participants names={members} visible={3} initialsOnly />}
          badge={
            <Badge size="xs" variant="outline" aria-live="polite">
              {members.length} {members.length === 1 ? "member" : "members"}
            </Badge>
          }
        >
          <Button
            variant="outline"
            size="sm"
            onClick={(event) => setEditing({ trigger: event.currentTarget, key: "members" })}
          >
            Manage members
          </Button>
        </PreferenceRow>
      </PreferenceGroup>

      <PreferenceGroup title="Notifications">
        {toggle("digest")}
        {toggle("alerts")}
      </PreferenceGroup>

      {editing &&
        (editing.key === "members" ? (
          <TeamDialog
            trigger={editing.trigger}
            access={access}
            close={close}
            save={(next) => {
              setAccess(next);
              close();
            }}
          />
        ) : (
          <PublishingDialog
            editing={{ trigger: editing.trigger, key: editing.key }}
            current={site[editing.key]}
            close={close}
            save={(next) => {
              setSite({ ...site, [editing.key]: next });
              close();
            }}
          />
        ))}
    </PreferencePage>
  );
}
