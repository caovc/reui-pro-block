// Merchant settings compose the installed free ReUI Frame, DataGrid, Filters,
// c-file-upload-2 and c-combobox-19 implementations with local retail state.
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  Building2,
  CalendarDays,
  Check,
  Columns3,
  Download,
  Ellipsis,
  KeyRound,
  ListFilter,
  Monitor,
  Moon,
  Receipt,
  Search,
  ShoppingCart,
  Sun,
  Upload,
  UserPlus,
  Warehouse,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  SettingsChoice,
  SettingsRow,
} from "@/blocks/application/dialog-variants/workspace/settings-panel";
import { LocalAvatarUpload } from "@/blocks/application/dialog-variants/workspace/free/avatar-upload";
import { DriveTimezone } from "@/templates/collaboration/drive-settings-free";
import { Identity } from "@/blocks/data/grid-base-common";
import {
  matchesRules,
  type FilterRule as LegacyFilterRule,
} from "@/blocks/data/grid-filter-controls";
import {
  NativeGrid,
  NativePager,
  NativeSettings,
  NativeTable,
  selectionColumn,
  useGridDisplay,
  useGridTable,
  type GridColumn,
} from "@/blocks/data/grid-base-engine";
import {
  DomainGridSurface,
  useDomainGrid,
  type DomainColumn,
  type ExpandedState,
} from "@/blocks/data/grid-advanced-model-grid";
import { useGlobalTheme } from "@/components/site/global-theme-store";
import { Badge } from "@/components/reui/badge";
import { ProgressCircle } from "@/components/reui/progress-circle";
import { DataGridTableRowExpand } from "@/components/reui/data-grid/data-grid-table";
import {
  Filters,
  createFilterQuery,
  createFilterRule,
  flattenFilterRules,
  type FilterField,
  type FilterQuery,
} from "@/components/reui/filters/filters";
import {
  Frame,
  FrameDescription,
  FrameFooter,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { commitCommerceAccountThemeMode } from "./commerce-account-theme";
import { type MerchantInventoryBook } from "./merchant-inventory-model";
import {
  createMerchantConnections,
  initialMerchantProfile,
  createMerchantHierarchy,
  downloadMerchantSettingsCsv,
  merchantConnectionGroups,
  merchantDigestOptions,
  merchantLandingPages,
  merchantPlanningRoles,
  saveMerchantPreferences,
  validateMerchantProfile,
  type MerchantConnection,
  type MerchantHierarchyNode,
  type MerchantMember,
  type MerchantPreferences,
  type MerchantProfile,
} from "./merchant-settings-model";
import type { MerchantSettingsModel } from "./merchant-settings-state";
import "./merchant-settings.css";
export type { MerchantProfile } from "./merchant-settings-model";

const sections = ["Profile", "Preferences", "Team", "Hierarchy", "Integrations"];
const statusVariant = (status: string) =>
  status === "Active" || status === "Connected"
    ? ("success-light" as const)
    : status === "Invited" || status === "Needs review"
      ? ("warning-light" as const)
      : ("secondary" as const);

function SettingsFrame({
  title,
  description,
  action,
  children,
  footer,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Frame dense className="merchant-settings-frame">
      <FrameHeader>
        <div>
          <FrameTitle>{title}</FrameTitle>
          <FrameDescription>{description}</FrameDescription>
        </div>
        {action}
      </FrameHeader>
      <FramePanel fit>
        <FieldGroup className="merchant-settings-fields">{children}</FieldGroup>
      </FramePanel>
      {footer && <FrameFooter>{footer}</FrameFooter>}
    </Frame>
  );
}

function MerchantProfileSettings({
  profile,
  onChange,
}: {
  profile: MerchantProfile;
  onChange: (value: MerchantProfile) => void;
}) {
  const [draft, setDraft] = useState(profile);
  const [errors, setErrors] = useState({ name: "", email: "" });
  const [avatarRevision, setAvatarRevision] = useState(0);
  const [avatarPending, setAvatarPending] = useState(false);
  const avatarRequest = useRef(0);
  const dirty = JSON.stringify(draft) !== JSON.stringify(profile);
  function cancel() {
    avatarRequest.current += 1;
    setDraft(profile);
    setErrors({ name: "", email: "" });
    setAvatarPending(false);
    setAvatarRevision((value) => value + 1);
  }
  function field<K extends keyof MerchantProfile>(key: K, value: MerchantProfile[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  }
  return (
    <form
      aria-label="Profile details"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const next = { ...draft, name: draft.name.trim(), email: draft.email.trim().toLowerCase() };
        const nextErrors = validateMerchantProfile(next);
        setErrors(nextErrors);
        if (nextErrors.name || nextErrors.email) return;
        onChange(next);
        setDraft(next);
        toast.success("Profile changes saved");
      }}
    >
      <SettingsFrame
        title="Profile details"
        description="How you appear across Merchant."
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={!dirty && !avatarPending}
              onClick={cancel}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!dirty || avatarPending}>
              Save changes
            </Button>
          </>
        }
      >
        <SettingsRow
          title="Profile photo"
          description="Shown in the sidebar and beside your plans."
          className="merchant-photo-row"
        >
          <LocalAvatarUpload
            key={avatarRevision}
            label="Upload profile photo"
            defaultAvatar={draft.avatar || undefined}
            changeLabel={
              <>
                <Upload aria-hidden />
                Change
              </>
            }
            removeLabel={
              <>
                <X aria-hidden />
                Remove
              </>
            }
            onDefaultRemove={() => {
              avatarRequest.current += 1;
              field("avatar", null);
              setAvatarPending(false);
            }}
            onFileChange={(file) => {
              if (!(file?.file instanceof File)) return;
              const request = ++avatarRequest.current;
              setAvatarPending(true);
              const reader = new FileReader();
              reader.onload = () => {
                if (request === avatarRequest.current) {
                  field("avatar", String(reader.result));
                  setAvatarPending(false);
                }
              };
              reader.onerror = () => {
                if (request === avatarRequest.current) {
                  setAvatarPending(false);
                  toast.error("The image could not be read. Choose another file.");
                }
              };
              reader.readAsDataURL(file.file);
            }}
          />
          <p className="merchant-settings-hint">JPG, PNG or GIF, up to 2MB.</p>
        </SettingsRow>
        <SettingsRow
          id="merchant-profile-name"
          title="Full name"
          description="Used across Merchant."
          invalid={Boolean(errors.name)}
        >
          <Input
            id="merchant-profile-name"
            autoComplete="name"
            value={draft.name}
            maxLength={120}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "merchant-profile-name-error" : undefined}
            onChange={(event) => field("name", event.target.value)}
          />
          {errors.name && <FieldError id="merchant-profile-name-error">{errors.name}</FieldError>}
        </SettingsRow>
        <SettingsRow
          id="merchant-profile-email"
          title="Email address"
          description="Where approvals and digests go."
          invalid={Boolean(errors.email)}
          badge={
            draft.email === initialMerchantProfile.email ? (
              <Badge variant="success-light" size="sm">
                Verified
              </Badge>
            ) : undefined
          }
        >
          <Input
            id="merchant-profile-email"
            type="email"
            autoComplete="email"
            value={draft.email}
            maxLength={160}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "merchant-profile-email-error" : undefined}
            onChange={(event) => field("email", event.target.value)}
          />
          {errors.email && (
            <FieldError id="merchant-profile-email-error">{errors.email}</FieldError>
          )}
        </SettingsRow>
        <SettingsRow title="Work details" description="Your role in planning, and your clock.">
          <FieldGroup className="merchant-work-details">
            <Field>
              <FieldLabel htmlFor="merchant-profile-role">Role</FieldLabel>
              <SettingsChoice
                id="merchant-profile-role"
                value={draft.role}
                options={merchantPlanningRoles}
                onChange={(value) => field("role", value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="merchant-profile-timezone">Time zone</FieldLabel>
              <DriveTimezone
                id="merchant-profile-timezone"
                value={draft.timeZone}
                onChange={(value) => field("timeZone", value)}
              />
            </Field>
          </FieldGroup>
        </SettingsRow>
      </SettingsFrame>
    </form>
  );
}

function MerchantPreferencesSettings({
  sidebarOpen,
  preferences,
  onPreferencesChange,
  onSidebarChange,
}: {
  sidebarOpen: boolean;
  preferences: MerchantPreferences;
  onPreferencesChange: (value: MerchantPreferences) => void;
  onSidebarChange: (value: boolean) => void;
}) {
  const theme = useGlobalTheme();
  const mode =
    theme.theme.mode === "light" || theme.theme.mode === "dark" ? theme.theme.mode : "system";
  function update(patch: Partial<MerchantPreferences>) {
    const next = { ...preferences, ...patch };
    onPreferencesChange(next);
    saveMerchantPreferences(next);
    toast.success("Preferences updated");
  }
  return (
    <div className="merchant-settings-stack">
      <SettingsFrame title="Workspace" description="Where Merchant opens, and how it looks.">
        <SettingsRow
          id="merchant-preferences-landing"
          title="Landing page"
          description="Opens after you sign in, and from the bare address."
          className="merchant-preference-row"
        >
          <SettingsChoice
            id="merchant-preferences-landing"
            value={
              merchantLandingPages.find((page) => page.path === preferences.landingPage)?.label ||
              "Home"
            }
            options={merchantLandingPages.map((page) => page.label)}
            onChange={(label) =>
              update({
                landingPage: merchantLandingPages.find((page) => page.label === label)!.path,
              })
            }
          />
        </SettingsRow>
        <SettingsRow
          title="Theme"
          description="Light, dark, or your system's."
          className="merchant-preference-row"
        >
          <RadioGroup
            value={mode}
            orientation="horizontal"
            aria-label="Theme"
            className="merchant-theme-options"
            onValueChange={(value) => {
              if (value === "light" || value === "dark" || value === "system")
                commitCommerceAccountThemeMode(value, theme.theme);
            }}
          >
            {(
              [
                { value: "light", label: "Light", icon: Sun },
                { value: "dark", label: "Dark", icon: Moon },
                { value: "system", label: "System", icon: Monitor },
              ] as const
            ).map(({ value, label, icon: Icon }) => (
              <Label
                key={value}
                htmlFor={`merchant-theme-${value}`}
                className="merchant-theme-option"
              >
                <RadioGroupItem
                  id={`merchant-theme-${value}`}
                  value={value}
                  aria-label={label}
                  className="sr-only"
                />
                <Icon aria-hidden />
              </Label>
            ))}
          </RadioGroup>
        </SettingsRow>
        <SettingsRow
          id="merchant-preferences-sidebar"
          title="Icon sidebar"
          description="Fold the sidebar to its icons on wider screens."
          className="merchant-preference-row"
        >
          <Switch
            id="merchant-preferences-sidebar"
            checked={!sidebarOpen}
            onCheckedChange={(checked) => onSidebarChange(!checked)}
          />
        </SettingsRow>
      </SettingsFrame>
      <SettingsFrame title="Email digest" description="A planning summary in your inbox.">
        <SettingsRow
          id="merchant-preferences-digest"
          title="Digest cadence"
          description="Sales, margin and open buys against plan."
          className="merchant-preference-row"
        >
          <SettingsChoice
            id="merchant-preferences-digest"
            value={preferences.digest}
            options={merchantDigestOptions}
            onChange={(value) => update({ digest: value as MerchantPreferences["digest"] })}
          />
        </SettingsRow>
        <SettingsRow
          id="merchant-preferences-briefing"
          title="Morning briefing"
          description="Late orders and stockouts before the trading call."
          className="merchant-preference-row"
        >
          <Switch
            id="merchant-preferences-briefing"
            checked={preferences.morningBriefing}
            onCheckedChange={(morningBriefing) => update({ morningBriefing })}
          />
        </SettingsRow>
      </SettingsFrame>
    </div>
  );
}

const memberFilterFields: FilterField[] = [
  {
    id: "member",
    label: "Member",
    type: "text",
    placeholder: "Search...",
    operators: ["contains", "does not contain", "is", "is not"].map((value) => ({
      value,
      label: value,
    })),
  },
  {
    id: "role",
    label: "Role",
    type: "select",
    options: merchantPlanningRoles.map((value) => ({ value, label: value })),
  },
  {
    id: "status",
    label: "Status",
    type: "select",
    options: ["Active", "Invited", "Suspended", "Deactivated"].map((value) => ({
      value,
      label: value,
    })),
  },
];
function MerchantTeamSettings({
  members,
  onChange,
}: {
  members: MerchantMember[];
  onChange: (value: MerchantMember[]) => void;
}) {
  const [query, setQuery] = useState<FilterQuery>(() =>
    createFilterQuery([
      createFilterRule({ id: "member-search", path: ["member"], operator: "contains", value: "" }),
    ]),
  );
  const [editingId, setEditingId] = useState<number | null>(null);
  const [invite, setInvite] = useState(false);
  const [removing, setRemoving] = useState<MerchantMember | null>(null);
  const [error, setError] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("Buyer");
  const opener = useRef<HTMLButtonElement | null>(null);
  const inviteButton = useRef<HTMLButtonElement | null>(null);
  const openingDialog = useRef(false);
  const editing = members.find((member) => member.id === editingId);
  const display = useGridDisplay();
  const filter = useCallback(
    (member: MerchantMember) => {
      const rules: LegacyFilterRule[] = flattenFilterRules(query).map((rule) => ({
        id: rule.id,
        field: rule.path[0],
        operator: rule.operator,
        values:
          rule.value === undefined
            ? []
            : (Array.isArray(rule.value) ? rule.value : [rule.value]).map(String),
        negated: rule.negated,
      }));
      return matchesRules({ ...member, member: `${member.name} ${member.email}` }, rules);
    },
    [query],
  );
  const changeStatus = useCallback(
    (member: MerchantMember) => {
      const status = member.status === "Active" ? "Suspended" : "Active";
      onChange(members.map((entry) => (entry.id === member.id ? { ...entry, status } : entry)));
      toast.success(status === "Active" ? "Member reinstated" : "Member suspended");
    },
    [members, onChange],
  );
  const fields = useMemo<GridColumn<MerchantMember>[]>(
    () => [
      selectionColumn<MerchantMember>(),
      {
        id: "name",
        title: "Member",
        width: 216,
        value: (member) => member.name,
        cell: (member) => <Identity name={member.name} detail={member.email} photo={false} />,
      },
      {
        id: "role",
        title: "Role",
        width: 170,
        cell: (member) => (
          <Badge variant="secondary" size="sm">
            {member.role}
          </Badge>
        ),
      },
      {
        id: "teams",
        title: "Teams",
        width: 140,
        value: (member) => member.teams.join(", "),
        cell: (member) => (
          <div className="merchant-member-tags">
            {member.teams.map((team) => (
              <Badge key={team} variant="info-light" size="sm">
                {team}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        id: "status",
        title: "Status",
        width: 120,
        cell: (member) => (
          <Badge variant={statusVariant(member.status)} size="sm">
            {member.status}
          </Badge>
        ),
      },
      {
        id: "auth",
        title: "Auth",
        width: 200,
        cell: (member) => (
          <div className="merchant-member-tags">
            <Badge variant="outline" size="sm">
              {member.auth}
            </Badge>
            <Badge
              variant={member.secondFactor === "No 2FA" ? "destructive-light" : "secondary"}
              size="sm"
            >
              {member.secondFactor}
            </Badge>
          </div>
        ),
      },
      {
        id: "lastActive",
        title: "Last Active",
        width: 125,
        cell: (member) => <span className="text-muted-foreground">{member.lastActive}</span>,
      },
      {
        id: "_actions",
        width: 42,
        cell: (member) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Actions for ${member.name}`}
                // Radix opens on pointerdown; its later click can target the page.
                onPointerDownCapture={(event) => {
                  opener.current = event.currentTarget;
                }}
                onKeyDownCapture={(event) => {
                  opener.current = event.currentTarget;
                }}
                onClick={(event) => {
                  opener.current = event.currentTarget;
                }}
              >
                <Ellipsis aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="reui-reference"
              onCloseAutoFocus={(event) => {
                if (openingDialog.current) {
                  openingDialog.current = false;
                  event.preventDefault();
                }
              }}
            >
              <DropdownMenuGroup>
                {["View Profile", "Edit Role"].map((label) => (
                  <DropdownMenuItem
                    key={label}
                    onSelect={() => {
                      openingDialog.current = true;
                      setEditingId(member.id);
                    }}
                  >
                    {label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem onSelect={() => changeStatus(member)}>
                  {member.status === "Active" ? "Suspend" : "Reinstate"}
                </DropdownMenuItem>
                {member.status === "Invited" && (
                  <DropdownMenuItem
                    onSelect={() =>
                      toast.success(`Invitation reminder recorded for ${member.email}`)
                    }
                  >
                    Resend invitation
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => {
                    openingDialog.current = true;
                    setRemoving(member);
                  }}
                >
                  Remove
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [changeStatus],
  );
  const table = useGridTable({ data: members, fields, pageSize: 10, filter });
  function restoreFocus(event: Event) {
    const target = opener.current?.isConnected ? opener.current : inviteButton.current;
    if (target) {
      target.focus();
      event.preventDefault();
    }
  }
  const seats = members.filter(
    (member) => member.status !== "Deactivated" && member.status !== "Invited",
  ).length;
  function inviteMembers() {
    const emails = inviteEmail
      .split(/[,\n]/)
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean);
    if (!emails.length || emails.some((email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))
      return setError("Enter valid email addresses, separated with commas or new lines.");
    if (
      new Set(emails).size !== emails.length ||
      emails.some((email) => members.some((member) => member.email.toLowerCase() === email))
    )
      return setError("Each email must be unique and must not already belong to a member.");
    if (seats + members.filter((member) => member.status === "Invited").length + emails.length > 25)
      return setError("There are not enough available seats for these invitations.");
    const firstId = Math.max(0, ...members.map((member) => member.id)) + 1;
    const next: MerchantMember[] = emails.map((email, index) => ({
      id: firstId + index,
      name: email.split("@")[0],
      email,
      role: inviteRole,
      teams: ["Planning"],
      status: "Invited",
      auth: "Password",
      secondFactor: "No 2FA",
      lastActive: "Invited today",
    }));
    onChange([...members, ...next]);
    setInvite(false);
    toast.success(
      `${emails.length} invitation${emails.length === 1 ? "" : "s"} added to this workspace`,
    );
  }
  return (
    <>
      <SettingsFrame
        title="Members"
        description={`${seats} of 25 seats · ${members.filter((member) => member.status === "Invited").length} pending invites`}
        action={
          <Button
            ref={inviteButton}
            // Radix opens on pointerdown; its later click can target the page.
            onPointerDownCapture={(event) => {
              opener.current = event.currentTarget;
            }}
            onKeyDownCapture={(event) => {
              opener.current = event.currentTarget;
            }}
            onClick={(event) => {
              opener.current = event.currentTarget;
              setError("");
              setInviteEmail("");
              setInvite(true);
            }}
          >
            <UserPlus aria-hidden />
            Invite people
          </Button>
        }
      >
        <NativeGrid table={table} {...display} className="merchant-members-grid">
          <div className="merchant-settings-toolbar">
            <Filters
              fields={memberFilterFields}
              query={query}
              onQueryChange={(value) => {
                setQuery(value);
                table.setPageIndex(0);
              }}
              menuClassName="reui-reference"
              fieldPickerClassName="reui-reference"
              showClear
              trigger={
                <Button variant="outline">
                  <ListFilter aria-hidden />
                  Filters
                </Button>
              }
            />
            <NativeSettings table={table} {...display} />
          </div>
          <NativeTable />
          <NativePager />
        </NativeGrid>
      </SettingsFrame>
      <Dialog open={invite} onOpenChange={setInvite}>
        <DialogContent
          className="reui-reference merchant-settings-dialog"
          onCloseAutoFocus={restoreFocus}
        >
          <DialogHeader>
            <DialogTitle>Invite people</DialogTitle>
            <DialogDescription>
              They join the chain's planning workspace once they accept.
            </DialogDescription>
          </DialogHeader>
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              inviteMembers();
            }}
          >
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="merchant-invite-emails">Email addresses</FieldLabel>
                <Textarea
                  id="merchant-invite-emails"
                  value={inviteEmail}
                  placeholder="alex@your-team.test, robin@your-team.test"
                  aria-describedby="merchant-invite-help"
                  onChange={(event) => {
                    setError("");
                    setInviteEmail(event.target.value);
                  }}
                />
                <p id="merchant-invite-help" className="text-muted-foreground text-sm">
                  Separate addresses with commas or new lines.
                </p>
              </Field>
              <Field>
                <FieldLabel htmlFor="merchant-invite-role">Role</FieldLabel>
                <SettingsChoice
                  id="merchant-invite-role"
                  value={inviteRole}
                  options={merchantPlanningRoles}
                  onChange={setInviteRole}
                />
              </Field>
              {error && <FieldError role="alert">{error}</FieldError>}
            </FieldGroup>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setInvite(false)}>
                Cancel
              </Button>
              <Button type="submit">
                <UserPlus aria-hidden />
                Send invite
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditingId(null);
        }}
      >
        <DialogContent
          className="reui-reference merchant-settings-dialog"
          onCloseAutoFocus={restoreFocus}
        >
          <DialogHeader>
            <DialogTitle>Member Profile</DialogTitle>
            <DialogDescription>
              Review role, teams, and authentication for this member.
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <>
              <Identity name={editing.name} detail={editing.email} photo={false} />
              <dl className="merchant-member-profile">
                <div>
                  <dt>
                    <Label htmlFor="merchant-member-role">Role</Label>
                  </dt>
                  <dd>
                    <SettingsChoice
                      id="merchant-member-role"
                      value={editing.role}
                      options={merchantPlanningRoles}
                      onChange={(role) => {
                        onChange(
                          members.map((member) =>
                            member.id === editing.id ? { ...member, role } : member,
                          ),
                        );
                        toast.success("Member role updated");
                      }}
                    />
                  </dd>
                </div>
                {[
                  ["Status", editing.status],
                  ["Permission scope", editing.role === "Admin" ? "Admin" : "Write"],
                  ["Teams", editing.teams.join(", ")],
                  ["Sign-in", editing.auth],
                  ["Two-factor", editing.secondFactor],
                  ["Provisioning", editing.auth === "Password" ? "Manual" : "Directory"],
                  ["Last active", editing.lastActive],
                  ["Member ID", `member-${editing.id}`],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <DialogFooter>
                <Button variant="outline" onClick={() => changeStatus(editing)}>
                  {editing.status === "Active" ? "Suspend" : "Reinstate"}
                </Button>
                <Button onClick={() => setEditingId(null)}>Close</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={Boolean(removing)}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
      >
        <AlertDialogContent className="reui-reference" onCloseAutoFocus={restoreFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove member</AlertDialogTitle>
            <AlertDialogDescription>
              Remove {removing?.name} from this planning workspace?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                onChange(members.filter((member) => member.id !== removing?.id));
                setRemoving(null);
                toast.success("Member removed");
              }}
            >
              Remove member
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function MerchantHierarchySettings({
  book,
  href,
}: {
  book: MerchantInventoryBook;
  href: (path: string) => string;
}) {
  const [search, setSearch] = useState("");
  const [density, setDensity] = useState("Comfortable");
  const [rowDetail, setRowDetail] = useState(false);
  const [stock, setStock] = useState("All stock");
  const [expanded, setExpanded] = useState<ExpandedState>({
    "dep-0": true,
    "dep-1": true,
    "dep-2": true,
    "dep-3": true,
  });
  const rows = useMemo(() => createMerchantHierarchy(book), [book]);
  const totalStock = book.skus.reduce((total, sku) => total + sku.onHand, 0);
  const columns = useMemo<DomainColumn<MerchantHierarchyNode>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        accessorKey: "name",
        size: 270,
        minSize: 210,
        enableHiding: false,
        cell: ({ row }) => (
          <div className="merchant-hierarchy-name">
            <DataGridTableRowExpand row={row} indent={20} />
            <span className="merchant-hierarchy-label">
              <span>{row.original.name}</span>
              {rowDetail && <small>{row.original.detail}</small>}
            </span>
          </div>
        ),
      },
      {
        id: "code",
        header: "Code",
        accessorKey: "code",
        size: 126,
        cell: ({ row }) => (
          <a
            href={href(
              row.original.category
                ? `/assortment/lines?category=${encodeURIComponent(row.original.category.toLowerCase().replaceAll(" ", "-"))}`
                : "/plan/forecast",
            )}
            aria-label={`Open in ${row.original.category ? "Lines" : "Forecast"}: ${row.original.name}`}
            className="merchant-hierarchy-code"
          >
            {row.original.code}
          </a>
        ),
      },
      {
        id: "buyer",
        header: "Buyer",
        accessorKey: "buyer",
        size: 155,
        cell: ({ row }) => <Identity name={row.original.buyer} photo={false} />,
      },
      {
        id: "skuCount",
        header: "SKUs",
        accessorKey: "skuCount",
        size: 72,
        meta: { cellClassName: "text-right tabular-nums", headerClassName: "text-right" },
      },
      {
        id: "onHand",
        header: "On Hand",
        accessorKey: "onHand",
        size: 150,
        cell: ({ row }) => (
          <div className="merchant-stock-quantity">
            <ProgressCircle
              value={(100 * row.original.onHand) / Math.max(1, totalStock)}
              size={20}
              strokeWidth={3}
              role="img"
              aria-label={`${((100 * row.original.onHand) / Math.max(1, totalStock)).toFixed(1)}% of the chain's stock`}
            />
            <span className="merchant-stock-share-label">
              {new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(
                (100 * row.original.onHand) / Math.max(1, totalStock),
              )}
              %
            </span>
            <span>{row.original.onHand.toLocaleString("en-US")}</span>
          </div>
        ),
      },
      {
        id: "cover",
        header: "Cover",
        accessorKey: "cover",
        size: 82,
        cell: ({ row }) => (row.original.cover === null ? "—" : `${row.original.cover}d`),
      },
      {
        id: "stock",
        header: "Stock",
        accessorKey: "stock",
        size: 155,
        cell: ({ row }) => (
          <Badge
            size="sm"
            variant={
              row.original.stock.includes("out of stock") ||
              row.original.stock.includes("backordered")
                ? "destructive-light"
                : row.original.attention
                  ? "warning-light"
                  : "success-light"
            }
          >
            {row.original.stock}
          </Badge>
        ),
      },
      {
        id: "actions",
        size: 42,
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Actions for ${row.original.code}`}
              >
                <Ellipsis aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="reui-reference">
              <DropdownMenuGroup>
                <DropdownMenuItem asChild>
                  <a
                    href={href(
                      row.original.category
                        ? `/assortment/lines?category=${encodeURIComponent(row.original.category.toLowerCase().replaceAll(" ", "-"))}`
                        : "/plan/forecast",
                    )}
                  >
                    Open in {row.original.category ? "Lines" : "Forecast"}
                  </a>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={async () => {
                    try {
                      await navigator.clipboard.writeText(row.original.code);
                      toast.success("Code copied");
                    } catch {
                      toast.error("The code could not be copied.");
                    }
                  }}
                >
                  Copy code
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [href, totalStock, rowDetail],
  );
  const table = useDomainGrid({
    data: rows,
    columns,
    getSubRows: (row) => row.children,
    getRowId: (row) => row.id,
    expanded,
    onExpandedChange: setExpanded,
    search: `${search}\u0000${stock}`,
    globalFilterFn: (row, value) => {
      const [query, filter] = value.split("\u0000");
      return (
        `${row.name} ${row.code} ${row.buyer}`.toLowerCase().includes(query.trim().toLowerCase()) &&
        (filter === "All stock" ||
          (filter === "Needs attention" ? row.attention > 0 : row.attention === 0))
      );
    },
  });
  function setDepth(depth: number) {
    setExpanded(
      depth === 2 ? true : depth === 1 ? Object.fromEntries(rows.map((row) => [row.id, true])) : {},
    );
  }
  const attention = rows.reduce((total, row) => total + row.attention, 0);
  return (
    <SettingsFrame
      title="Merchandise Hierarchy"
      description="Departments, categories, SKUs · Stock as of Nov 24"
      action={
        <div className="merchant-hierarchy-summary">
          <span>
            Categories <strong>{new Set(book.skus.map((sku) => sku.category)).size}</strong>
          </span>
          <span>
            SKUs <strong>{book.skus.length}</strong>
          </span>
          <span>
            Need attention <strong>{attention}</strong>
          </span>
          <Button
            variant="outline"
            onClick={() =>
              downloadMerchantSettingsCsv("merchant-hierarchy.csv", [
                ["Name", "Code", "Buyer", "SKUs", "On Hand", "Cover", "Stock"],
                ...table
                  .getRowModel()
                  .rows.map(({ original }) => [
                    original.name,
                    original.code,
                    original.buyer,
                    original.skuCount,
                    original.onHand,
                    original.cover === null ? "" : `${original.cover}d`,
                    original.stock,
                  ]),
              ])
            }
          >
            <Download aria-hidden />
            Export
          </Button>
        </div>
      }
    >
      <DomainGridSurface
        table={table}
        scrollArea="horizontal"
        className={`merchant-hierarchy-grid ${density === "Compact" ? "merchant-hierarchy-compact" : ""}`}
        layout={{ cellBorder: true, dense: density === "Compact" }}
        renderFrame={(content) => (
          <>
            <div className="merchant-settings-toolbar">
              <div className="merchant-hierarchy-tools">
                <div className="merchant-hierarchy-search">
                  <Search aria-hidden />
                  <Input
                    aria-label="Search the hierarchy"
                    placeholder="Search codes, names, buyers..."
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      if (event.target.value) setExpanded(true);
                    }}
                  />
                </div>
                <div className="merchant-hierarchy-depth" aria-label="Hierarchy depth">
                  <span>Depth</span>
                  {["Departments", "Categories", "SKUs"].map((label, index) => (
                    <Button
                      key={label}
                      variant="ghost"
                      aria-label={
                        ["Collapse to departments", "Expand to categories", "Expand to all SKUs"][
                          index
                        ]
                      }
                      onClick={() => setDepth(index)}
                    >
                      {label}
                    </Button>
                  ))}
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline">
                      <ListFilter aria-hidden />
                      Stock
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="reui-reference">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>Stock</DropdownMenuLabel>
                      {["All stock", "Needs attention", "In stock"].map((label) => (
                        <DropdownMenuCheckboxItem
                          key={label}
                          checked={stock === label}
                          onCheckedChange={() => {
                            setStock(label);
                            setExpanded(true);
                          }}
                        >
                          {label}
                        </DropdownMenuCheckboxItem>
                      ))}
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline">
                    <Columns3 aria-hidden />
                    Display
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="reui-reference merchant-hierarchy-display">
                  <p>Table</p>
                  <Field orientation="horizontal">
                    <FieldLabel htmlFor="merchant-hierarchy-density">Density</FieldLabel>
                    <SettingsChoice
                      id="merchant-hierarchy-density"
                      value={density}
                      options={["Compact", "Comfortable"]}
                      onChange={setDensity}
                    />
                  </Field>
                  <Field orientation="horizontal">
                    <FieldLabel htmlFor="merchant-hierarchy-detail">Row detail</FieldLabel>
                    <Switch
                      id="merchant-hierarchy-detail"
                      checked={rowDetail}
                      onCheckedChange={setRowDetail}
                    />
                  </Field>
                  <div className="merchant-hierarchy-properties">
                    <p>Display properties</p>
                    <div>
                      {["code", "buyer", "cover", "stock"].map((id) => {
                        const column = table.getColumn(id)!;
                        return (
                          <Button
                            key={id}
                            type="button"
                            variant={column.getIsVisible() ? "secondary" : "outline"}
                            size="sm"
                            aria-pressed={column.getIsVisible()}
                            onClick={() => column.toggleVisibility()}
                          >
                            {column.columnDef.meta?.headerTitle}
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
            {content}
            <div className="merchant-hierarchy-footer">
              <strong>All departments</strong>
              <span>{book.skus.length} SKUs</span>
              <strong>{totalStock.toLocaleString("en-US")} on hand</strong>
            </div>
          </>
        )}
      />
    </SettingsFrame>
  );
}

const connectionIcons = {
  pos: Receipt,
  web: ShoppingCart,
  warehouse: Warehouse,
  edi: ArrowLeftRight,
  ledger: Building2,
  sso: KeyRound,
  slack: Check,
  calendar: CalendarDays,
};
function MerchantIntegrationsSettings({
  connections,
  onChange,
}: {
  connections: MerchantConnection[];
  onChange: (value: MerchantConnection[]) => void;
}) {
  const [confirming, setConfirming] = useState<{
    connection: MerchantConnection;
    remove: boolean;
  } | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const newButton = useRef<HTMLButtonElement | null>(null);
  const handingOff = useRef(false);
  const [synced, setSynced] = useState<Record<string, string>>({});
  const catalog = useMemo<MerchantConnection[]>(
    () => [
      ...createMerchantConnections(),
      {
        id: "freight",
        name: "Freight tracking",
        description: "Delivery milestones for open purchase orders.",
        group: "Buying and finance",
        status: "Disconnected",
        account: "Bricklane Retail",
      },
      {
        id: "meet",
        name: "Google Meet",
        description: "Planning calls and review meetings for the team.",
        group: "People and alerts",
        status: "Disconnected",
        account: "Bricklane Retail",
      },
    ],
    [],
  );
  function restoreFocus(event: Event) {
    const target = opener.current?.isConnected ? opener.current : newButton.current;
    if (target) {
      target.focus();
      event.preventDefault();
    }
  }
  function commit(next: MerchantConnection[], title: string, description: string) {
    const previous = connections;
    onChange(next);
    toast.success(title, {
      description,
      action: {
        label: "Undo",
        onClick: () => {
          onChange(previous);
          toast.success("Connection change undone");
        },
      },
    });
  }
  function connect(connection: MerchantConnection) {
    const next = { ...connection, status: "Connected" as const };
    commit(
      connections.some((entry) => entry.id === connection.id)
        ? connections.map((entry) => (entry.id === connection.id ? next : entry))
        : [...connections, next],
      "Connected",
      `${connection.name} is connected in this workspace.`,
    );
  }
  function menuClose(event: Event) {
    if (handingOff.current) {
      handingOff.current = false;
      event.preventDefault();
    }
  }
  const available = catalog.filter(
    (candidate) => !connections.some((connection) => connection.id === candidate.id),
  );
  return (
    <>
      <SettingsFrame
        title="Connections"
        description="The systems that feed the plan, and where its alerts go."
        action={
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                ref={newButton}
                // Radix opens on pointerdown; its later click can target the page.
                onPointerDownCapture={(event) => {
                  opener.current = event.currentTarget;
                }}
                onKeyDownCapture={(event) => {
                  opener.current = event.currentTarget;
                }}
                onClick={(event) => {
                  opener.current = event.currentTarget;
                }}
              >
                New Connection
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="reui-reference">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Add a connection</DropdownMenuLabel>
                {available.map((connection) => (
                  <DropdownMenuItem key={connection.id} onSelect={() => connect(connection)}>
                    {connection.name}
                  </DropdownMenuItem>
                ))}
                {!available.length && (
                  <DropdownMenuItem disabled>All connections added</DropdownMenuItem>
                )}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      >
        {merchantConnectionGroups.map((group) => (
          <section key={group.name} className="merchant-connection-group">
            <header>
              <h2>{group.name}</h2>
              <p>{group.description}</p>
            </header>
            <div>
              {connections
                .filter((connection) => connection.group === group.name)
                .map((connection) => {
                  const Icon =
                    connectionIcons[connection.id as keyof typeof connectionIcons] || Building2;
                  return (
                    <div key={connection.id} className="merchant-connection-row">
                      <span className="merchant-connection-icon">
                        <Icon aria-hidden />
                      </span>
                      <div className="merchant-connection-copy">
                        <span>{connection.name}</span>
                        <p>{connection.description}</p>
                        {synced[connection.id] && (
                          <small role="status">{synced[connection.id]}</small>
                        )}
                      </div>
                      <Badge size="sm" variant={statusVariant(connection.status)}>
                        {connection.status}
                      </Badge>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            size="icon-xs"
                            variant="outline"
                            aria-label={`Open actions for ${connection.name}`}
                            // Radix opens on pointerdown; its later click can target the page.
                            onPointerDownCapture={(event) => {
                              opener.current = event.currentTarget;
                            }}
                            onKeyDownCapture={(event) => {
                              opener.current = event.currentTarget;
                            }}
                            onClick={(event) => {
                              opener.current = event.currentTarget;
                            }}
                          >
                            <Ellipsis aria-hidden />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="reui-reference"
                          onCloseAutoFocus={menuClose}
                        >
                          <DropdownMenuGroup>
                            {connection.status === "Connected" ? (
                              <DropdownMenuItem
                                onSelect={() => {
                                  setSynced((current) => ({
                                    ...current,
                                    [connection.id]: "Workspace sync completed just now",
                                  }));
                                  toast.success("Synced", {
                                    description: `${connection.name}: workspace records are up to date.`,
                                  });
                                }}
                              >
                                Sync now
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem onSelect={() => connect(connection)}>
                                Connect
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() => {
                                handingOff.current = true;
                                setConfirming({
                                  connection,
                                  remove: connection.status !== "Connected",
                                });
                              }}
                            >
                              {connection.status === "Connected"
                                ? "Disconnect"
                                : "Remove connection"}
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  );
                })}
              {!connections.some((connection) => connection.group === group.name) && (
                <p>No connections in this group.</p>
              )}
            </div>
          </section>
        ))}
      </SettingsFrame>
      <AlertDialog
        open={Boolean(confirming)}
        onOpenChange={(open) => {
          if (!open) setConfirming(null);
        }}
      >
        <AlertDialogContent className="reui-reference" onCloseAutoFocus={restoreFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirming?.remove ? "Remove" : "Disconnect"} {confirming?.connection.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirming?.remove
                ? "Remove this connection from the planning workspace. You can add it again from New Connection."
                : "It stops sending to Merchant until you reconnect it."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (!confirming) return;
                const { connection, remove } = confirming;
                commit(
                  remove
                    ? connections.filter((entry) => entry.id !== connection.id)
                    : connections.map((entry) =>
                        entry.id === connection.id ? { ...entry, status: "Disconnected" } : entry,
                      ),
                  remove ? "Connection removed" : "Disconnected",
                  `${connection.name} ${remove ? "was removed from" : "is disconnected in"} this workspace.`,
                );
                setConfirming(null);
              }}
            >
              {confirming?.remove ? "Remove connection" : "Disconnect"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function MerchantSettings({
  settings,
  book,
  path,
  href,
  profile,
  onProfileChange,
  sidebarOpen,
  onSidebarChange,
}: {
  settings: MerchantSettingsModel;
  book: MerchantInventoryBook;
  path: string;
  href: (path: string) => string;
  profile: MerchantProfile;
  onProfileChange: (profile: MerchantProfile) => void;
  sidebarOpen: boolean;
  onSidebarChange: (open: boolean) => void;
}) {
  const { members, setMembers, connections, setConnections } = settings;
  const selected = path.split("/")[2] || "profile";
  const title = sections.find((section) => section.toLowerCase() === selected) || "Profile";
  return (
    <div className="merchant-settings">
      <nav aria-label="Settings">
        {sections.map((section) => (
          <Button key={section} variant="ghost" asChild>
            <a
              href={href(`/settings/${section.toLowerCase()}`)}
              aria-current={title === section ? "page" : undefined}
            >
              {section}
            </a>
          </Button>
        ))}
      </nav>
      <section className="merchant-settings-page" aria-label={title}>
        <h1 className="sr-only">{title}</h1>
        {selected === "preferences" ? (
          <MerchantPreferencesSettings
            preferences={settings.preferences}
            onPreferencesChange={settings.setPreferences}
            sidebarOpen={sidebarOpen}
            onSidebarChange={onSidebarChange}
          />
        ) : selected === "team" ? (
          <MerchantTeamSettings members={members} onChange={setMembers} />
        ) : selected === "hierarchy" ? (
          <MerchantHierarchySettings book={book} href={href} />
        ) : selected === "integrations" ? (
          <MerchantIntegrationsSettings connections={connections} onChange={setConnections} />
        ) : (
          <MerchantProfileSettings
            profile={profile}
            onChange={(next) => {
              onProfileChange(next);
              setMembers((current) =>
                current.map((member) =>
                  member.id === 1
                    ? { ...member, name: next.name, email: next.email, role: next.role }
                    : member,
                ),
              );
            }}
          />
        )}
      </section>
    </div>
  );
}
