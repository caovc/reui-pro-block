// Official free ReUI c-select-1, c-combobox and c-file-upload-2 adapters shared
// with the project sheet and settings editor. MIT (c) Keenthemes.
import { AtSign, Globe, Upload } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Field, FieldLabel, FieldError, FieldDescription } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Choice } from "../data/grid-advanced-shared";
import { LocalAvatarUpload } from "./dialog-variants/workspace/free/avatar-upload";
import { PropertyPicker } from "./sheet-edit-shared";
import { memberOptions, type Member, type MemberIssues } from "./editor-member-model";
import type { useProfilePhoto } from "./editor-profile-photo";

export type MemberFormProps = {
  draft: Member;
  change: (patch: Partial<Member>) => void;
  id: (key: keyof Member) => string;
  errors: MemberIssues;
};

export function MemberGroup({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section aria-label={title} className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="text-muted-foreground">{description}</p>
        </div>
        {action && <div className="ms-auto">{action}</div>}
      </div>
      <Card className={"min-w-0 gap-0 rounded-2xl py-0 " + (className ?? "")}>{children}</Card>
    </section>
  );
}

function Row({
  name,
  detail,
  id,
  children,
  error,
}: {
  name: string;
  detail: string;
  id?: string;
  children: ReactNode;
  error?: string;
}) {
  return (
    <Field
      data-invalid={!!error}
      className="min-w-0 gap-3 px-5 py-4 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-center sm:gap-6"
    >
      <div className="space-y-1">
        {id ? (
          <FieldLabel htmlFor={id}>{name}</FieldLabel>
        ) : (
          <span className="font-medium">{name}</span>
        )}
        <FieldDescription className="max-w-xs leading-5 sm:max-w-[25ch]">{detail}</FieldDescription>
      </div>
      <div className="min-w-0">
        {children}
        {error && (
          <FieldError id={id + "-error"} className="mt-1">
            {error}
          </FieldError>
        )}
      </div>
    </Field>
  );
}

function MemberSelect({
  fields,
  field,
  name,
  detail,
}: {
  fields: MemberFormProps;
  field: Exclude<keyof typeof memberOptions, "country">;
  name: string;
  detail: string;
}) {
  const { draft, change } = fields;
  return (
    <Row name={name} detail={detail}>
      <Choice
        value={draft[field]}
        label={name}
        options={memberOptions[field]}
        className="w-full min-w-0"
        onChange={(value) =>
          change({
            [field]: value,
            ...(field === "mfa" && value === "Authenticator only" ? { passkey: false } : {}),
          })
        }
      />
    </Row>
  );
}

function attributes({ errors, id }: MemberFormProps, key: keyof MemberIssues) {
  return {
    id: id(key),
    "aria-invalid": !!errors[key],
    "aria-describedby": errors[key] ? id(key) + "-error" : undefined,
  };
}

export function ProfileFields({
  fields,
  image,
}: {
  fields: MemberFormProps;
  image: ReturnType<typeof useProfilePhoto>;
}) {
  const { draft, change, id, errors } = fields;
  return (
    <MemberGroup
      title="Personal Information"
      description="Edit the identity shown across assignments and handoffs."
    >
      <Row name="Profile Image" detail="Used in mentions, activity rows, and directory previews.">
        <LocalAvatarUpload
          key={image.version}
          {...image.bindings}
          label="Upload profile image"
          changeLabel={
            <>
              <Upload />
              Replace image
            </>
          }
          maxSize={4 * 1024 * 1024}
          accept="image/png,image/jpeg,image/webp"
          className="max-sm:flex-col max-sm:items-start [&>div:first-child>div]:size-16 [&>div:nth-child(2)]:flex-wrap [&>div:nth-child(2)>button:last-of-type]:border-transparent"
        />
        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          Recommended size 1:1. PNG, JPEG, or WebP up to 4MB.
        </p>
      </Row>
      <Row name="Name" detail="Keep legal and display naming aligned.">
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          {(["first", "last"] as const).map((field) => (
            <Field key={field} data-invalid={!!errors[field]} className="min-w-0 gap-2">
              <FieldLabel htmlFor={id(field)}>
                {field === "first" ? "First" : "Last"} Name
              </FieldLabel>
              <Input
                {...attributes(fields, field)}
                value={draft[field]}
                onChange={(event) => change({ [field]: event.target.value })}
                autoComplete="off"
              />
              {errors[field] && <FieldError id={id(field) + "-error"}>{errors[field]}</FieldError>}
            </Field>
          ))}
        </div>
      </Row>
      <Row
        id={id("handle")}
        name="Public Handle"
        detail="Used for mentions, profile links, and compact owner labels."
        error={errors.handle}
      >
        <InputGroup>
          <InputGroupInput
            {...attributes(fields, "handle")}
            value={draft.handle}
            autoCapitalize="off"
            onChange={(event) => change({ handle: event.target.value })}
          />
          <InputGroupAddon>
            <AtSign />
          </InputGroupAddon>
        </InputGroup>
      </Row>
      <MemberSelect
        fields={fields}
        field="role"
        name="Role"
        detail="Controls assignment labels and operational scope."
      />
      <Row name="Country" id={id("country")} detail="Sets the regional profile context.">
        <div className="[&>button]:w-full [&>button]:justify-start [&>button]:font-normal">
          <PropertyPicker
            id={id("country")}
            placeholder="Find a country"
            options={memberOptions.country}
            icon={<Globe className="size-4 text-muted-foreground" />}
            value={draft.country}
            change={(country) => change({ country })}
            contentClassName="reui-reference w-64 max-w-[calc(100vw-3rem)]"
          />
        </div>
      </Row>
      <MemberSelect
        fields={fields}
        field="locale"
        name="Locale"
        detail="Controls date, number, and interface formatting."
      />
      <MemberSelect
        fields={fields}
        field="zone"
        name="Time Zone"
        detail="Used for activity timestamps and notifications."
      />
      <Row name="Bio" id={id("bio")} detail="Short internal context for admins and collaborators.">
        <Textarea
          id={id("bio")}
          className="min-h-24"
          value={draft.bio}
          onChange={(event) => change({ bio: event.target.value })}
        />
      </Row>
      <MemberSelect
        fields={fields}
        field="visibility"
        name="Profile Visibility"
        detail="Decide who can see extended profile details."
      />
    </MemberGroup>
  );
}

export function OrganizationFields({ fields }: { fields: MemberFormProps }) {
  const { draft, id, change, errors } = fields;
  return (
    <MemberGroup
      title="Organization Membership"
      description="Control workspace ownership, role, and operational scope."
      className="divide-y"
    >
      <Row
        name="Default Organization"
        id={id("organization")}
        detail="Used when creating new records and reports."
        error={errors.organization}
      >
        <Input
          {...attributes(fields, "organization")}
          value={draft.organization}
          onChange={(event) => change({ organization: event.target.value })}
        />
      </Row>
      <MemberSelect
        fields={fields}
        field="membership"
        name="Membership Role"
        detail="Sets admin access for billing, teams, and releases."
      />
    </MemberGroup>
  );
}

const securitySettings = [
  [
    "passkey",
    "Require passkey on privileged actions",
    "Recommended for billing, role, and export changes.",
  ],
  ["notify", "Notify on new trusted device", "Send a profile alert when a device is approved."],
  [
    "privateEmail",
    "Hide personal email from workspace members",
    "Show only the workspace alias outside admin views.",
  ],
] as const;

export function SecurityFields({ fields }: { fields: MemberFormProps }) {
  const { draft, change, id, errors } = fields;
  return (
    <>
      <MemberGroup
        title="Sign-In Controls"
        description="Set recovery and session controls for this profile."
        className="divide-y"
      >
        <Row
          name="Recovery Email"
          id={id("recovery")}
          detail="Where admins can send secure reset notices."
          error={errors.recovery}
        >
          <Input
            {...attributes(fields, "recovery")}
            type="email"
            autoComplete="off"
            value={draft.recovery}
            onChange={(event) => change({ recovery: event.target.value })}
          />
        </Row>
        <MemberSelect
          fields={fields}
          field="mfa"
          name="MFA Method"
          detail="Required method for privileged actions."
        />
        <MemberSelect
          fields={fields}
          field="duration"
          name="Session Duration"
          detail="Maximum session age before re-authentication."
        />
      </MemberGroup>
      <MemberGroup
        title="Security Notifications"
        description="Account alerts and privacy defaults for this user."
        className="divide-y"
      >
        {securitySettings.map(([field, label, detail]) => (
          <Field orientation="horizontal" key={field} className="items-center gap-4 px-5 py-4">
            <div className="min-w-0 flex-1 space-y-1">
              <FieldLabel htmlFor={id(field)}>{label}</FieldLabel>
              <FieldDescription id={id(field) + "-description"}>{detail}</FieldDescription>
            </div>
            <Switch
              id={id(field)}
              aria-describedby={id(field) + "-description"}
              checked={draft[field]}
              onCheckedChange={(checked) =>
                change({
                  [field]: checked,
                  ...(field === "passkey" && checked && draft.mfa === "Authenticator only"
                    ? { mfa: memberOptions.mfa[0] }
                    : {}),
                })
              }
            />
          </Field>
        ))}
      </MemberGroup>
    </>
  );
}
