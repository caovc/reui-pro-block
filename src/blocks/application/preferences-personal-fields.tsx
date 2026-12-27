// Actual free ReUI c-alert-3, c-file-upload-2, c-combobox-6 and PhoneInput.
// https://reui.io/r/radix-nova/c-alert-3.json, MIT (c) Keenthemes.
import { AtSign, ShieldCheck, Trash2, Upload, X, type LucideIcon } from "lucide-react";
import { useState } from "react";
import type { Value as PhoneValue } from "react-phone-number-input";
import { Alert, AlertTitle, AlertDescription, AlertAction } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldDescription, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupInput,
  InputGroupAddon,
  InputGroupButton,
} from "@/components/ui/input-group";
import { Textarea } from "@/components/ui/textarea";
import { DrivePhoneInput, DriveTimezone } from "@/templates/collaboration/drive-settings-free";
import { LocalAvatarUpload } from "./dialog-variants/workspace/free/avatar-upload";
import { SettingsChoice } from "./dialog-variants/workspace/settings-panel";
import { Hint } from "./wizard-billing-fields";
import type { IdentityState } from "./preferences-personal-state";
import type { Identity } from "./preferences-personal-model";

export function ProfileNotice({
  title,
  description,
  review,
  onDismiss,
  children,
  icon: Icon = ShieldCheck,
}: {
  title: string;
  description: string;
  review: () => void;
  onDismiss?: () => void;
  children: string;
  icon?: LucideIcon;
}) {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;
  return (
    <Alert variant="warning">
      <Icon />
      <AlertTitle className="line-clamp-none">{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
      <AlertAction className="flex-wrap">
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={() => {
            setVisible(false);
            onDismiss?.();
          }}
        >
          Dismiss
        </Button>
        <Button type="button" size="xs" onClick={review}>
          {children}
        </Button>
      </AlertAction>
    </Alert>
  );
}

export function EmailStatus({ verified }: { verified: boolean }) {
  return (
    <Badge size="sm" variant={verified ? "success-light" : "warning-light"}>
      {verified ? "Verified" : "Unverified"}
    </Badge>
  );
}

export function ProfileUpload({ profile }: { profile: IdentityState }) {
  const { photo, kind } = profile;
  const personal = kind === "personal";
  return (
    <LocalAvatarUpload
      {...photo.bindings}
      key={photo.version}
      label={personal ? "Upload profile image" : "Upload profile photo"}
      maxSize={10 * 1024 * 1024 - 1}
      accept="image/png,image/jpeg,image/gif"
      changeLabel={
        <>
          <Upload />
          {personal ? "Upload" : "Change"}
        </>
      }
      removeLabel={
        personal ? (
          <>
            <Trash2 />
            <span className="sr-only">Remove current image</span>
          </>
        ) : (
          <>
            <X />
            Remove
          </>
        )
      }
      className={
        personal
          ? "mt-3 [&>div:first-child]:absolute [&>div:first-child]:start-0 [&>div:first-child]:top-0 [&>div:first-child>div]:size-16 [&>div:first-child>div]:border-solid [&>div:first-child>div]:bg-muted [&>div:nth-child(2)]:flex-wrap [&>div:nth-child(2)>button]:h-[1.625rem] [&>div:nth-child(2)>button]:border-transparent [&>div:nth-child(2)>button:first-child]:bg-primary [&>div:nth-child(2)>button:first-child]:text-primary-foreground [&>div:nth-child(2)>button:last-child]:w-[1.625rem] [&>div:nth-child(2)>button:last-child]:bg-destructive/10 [&>div:nth-child(2)>button:last-child]:p-0 [&>div:nth-child(2)>button:last-child]:text-destructive"
          : "gap-2 [&>div:first-child>div]:size-10 [&>div:first-child>div]:border-solid [&>div:first-child>div]:bg-muted [&>div:nth-child(2)]:flex-wrap"
      }
    />
  );
}

type IdentityControlProps = {
  profile: IdentityState;
  field: keyof Identity;
  label: string;
  options?: readonly string[];
  placeholder?: string;
};
export function IdentityControl({
  profile,
  field,
  label,
  options,
  placeholder,
}: IdentityControlProps) {
  const { change, id, draft, errors } = profile;
  const value = draft[field];
  const error = errors[field];
  const props = {
    id: id(field),
    value,
    "aria-label": label,
    "aria-invalid": !!error,
    "aria-describedby": error ? id(field) + "-error" : undefined,
  };
  const update = (next: string) => change({ [field]: next });
  function control() {
    if (options)
      return <SettingsChoice id={id(field)} value={value} options={options} onChange={update} />;
    if (field === "timezone")
      return <DriveTimezone id={id(field)} value={value} onChange={update} />;
    if (field === "phone")
      return (
        <DrivePhoneInput
          {...props}
          value={value as PhoneValue}
          onChange={(number) => update(number || "")}
          className="min-w-0"
          defaultCountry="US"
          popupClassName="reui-reference max-w-[calc(100vw-2rem)]"
          placeholder="Enter phone number"
        />
      );
    if (field === "username" || field === "website")
      return (
        <InputGroup>
          <InputGroupInput
            {...props}
            autoCapitalize="off"
            onChange={(event) => update(event.target.value)}
          />
          <InputGroupAddon>{field === "website" ? "https://" : <AtSign />}</InputGroupAddon>
        </InputGroup>
      );
    if (field === "email" && !profile.editingEmail)
      return (
        <InputGroup>
          <InputGroupInput {...props} type="email" readOnly />
          <InputGroupAddon align="inline-end">
            <InputGroupButton variant="outline" onClick={profile.editEmail}>
              Edit
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      );
    if (field === "bio")
      return (
        <Textarea
          {...props}
          className="min-h-24"
          onChange={(event) => update(event.target.value)}
        />
      );
    return (
      <Input
        {...props}
        autoComplete="off"
        placeholder={placeholder}
        type={field === "email" ? "email" : "text"}
        onChange={(event) => update(event.target.value)}
      />
    );
  }
  return (
    <>
      {control()}
      {error && <FieldError id={id(field) + "-error"}>{error}</FieldError>}
    </>
  );
}

export function IdentityField({
  hint,
  description,
  ...props
}: IdentityControlProps & { hint?: string; description?: string }) {
  const { profile, field, label } = props;
  return (
    <Field data-invalid={!!profile.errors[field]} className="min-w-0 gap-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <FieldLabel htmlFor={profile.id(field)}>{label}</FieldLabel>
        {hint && <Hint name={label + " info"} detail={hint} />}
        {field === "email" && <EmailStatus verified={profile.verified} />}
      </div>
      <IdentityControl {...props} />
      {description && <FieldDescription>{description}</FieldDescription>}
    </Field>
  );
}
