// Free ReUI c-combobox-6, c-checkbox-9 and c-radio-group-6, MIT (c) Keenthemes.
// https://reui.io/r/radix-nova/c-combobox-6.json
// https://reui.io/r/radix-nova/c-checkbox-9.json
// https://reui.io/r/radix-nova/c-radio-group-6.json
// Controlled answers and dialog-local portals keep the forms reusable.
import { useState } from "react";
import {
  Bot,
  BriefcaseBusiness,
  Check,
  CirclePlay,
  Ellipsis,
  Globe,
  Mail,
  MessageCircle,
  Monitor,
  Plus,
  Podcast,
  Search,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
} from "@/components/ui/combobox";
import { Field, FieldError, FieldLabel, FieldSet, FieldLegend } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { LocalAvatarUpload } from "./dialog-variants/workspace/free/avatar-upload";
import type { OnboardingFlow } from "./onboarding-shared";

type Props = { flow: OnboardingFlow };

const zones = [
  {
    value: "Americas",
    items: ["New York", "Los Angeles", "Chicago", "Toronto", "Vancouver", "São Paulo"],
  },
  { value: "Europe", items: ["London", "Paris", "Berlin", "Rome", "Madrid", "Amsterdam"] },
  {
    value: "Asia/Pacific",
    items: ["Tokyo", "Shanghai", "Singapore", "Dubai", "Sydney", "Seoul", "Kolkata"],
  },
  { value: "Africa", items: ["Cairo", "Lagos", "Nairobi", "Cape Town"] },
  { value: "Universal", items: ["UTC"] },
];

function Timezone({ flow }: Props) {
  const [portal, setPortal] = useState<HTMLElement | null>(null);
  return (
    <Field
      className="gap-2"
      ref={(node) => {
        if (node) setPortal(node.closest<HTMLElement>('[role="dialog"]'));
      }}
    >
      <FieldLabel htmlFor={flow.uid + "zone"}>Timezone</FieldLabel>
      <Combobox
        items={zones}
        value={flow.values.timezone || null}
        onValueChange={(value) => flow.patch({ timezone: value ?? "" })}
      >
        <ComboboxInput
          id={flow.uid + "zone"}
          placeholder="Select a timezone"
          aria-label="Timezone"
          className="w-full [&>[data-slot=input-group-addon]]:mr-0!"
          showClear
        />
        <ComboboxContent
          portalContainer={portal ?? undefined}
          className={"reui-reference " + (flow.variant === 8 ? "dark" : "")}
        >
          <ComboboxEmpty>No timezones found.</ComboboxEmpty>
          <ComboboxList>
            {(group) => (
              <ComboboxGroup key={group.value} items={group.items}>
                <ComboboxLabel>{group.value}</ComboboxLabel>
                <ComboboxCollection>
                  {(item) => (
                    <ComboboxItem key={item} value={item}>
                      {item}
                    </ComboboxItem>
                  )}
                </ComboboxCollection>
              </ComboboxGroup>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  );
}

function SetupInput({
  flow,
  field,
  label,
  required = true,
}: {
  field: "name" | "jobTitle" | "workspace" | "workspaceUrl";
  label: string;
  required?: boolean;
} & Props) {
  const error = flow.error?.field === field ? flow.error.message : "";
  const id = flow.uid + field;
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>
        {label}
        {required && (
          <span aria-hidden className="text-destructive">
            *
          </span>
        )}
      </FieldLabel>
      <Input
        id={id}
        aria-label={label}
        autoComplete="off"
        aria-required={required}
        aria-invalid={!!error}
        aria-describedby={error ? id + "-error" : undefined}
        value={flow.values[field]}
        onChange={(event) => flow.patch({ [field]: event.target.value })}
      />
      <FieldError id={id + "-error"}>{error}</FieldError>
    </Field>
  );
}

function Profile({ flow }: Props) {
  const { values, patch, variant } = flow;
  return (
    <FieldSet className="min-w-0 gap-4">
      <FieldLegend className="sr-only">Profile details</FieldLegend>
      {variant !== 7 && (
        <div className="relative min-w-0">
          <LocalAvatarUpload
            label="Upload photo"
            maxSize={10 * 1024 * 1024}
            changeLabel={values.avatar ? "Change photo" : "Upload photo"}
            defaultAvatar={values.avatar}
            onFileChange={(file) => patch({ avatar: file?.preview ?? "" })}
            onDefaultRemove={() => patch({ avatar: "" })}
            className="items-start [&_button:disabled]:hidden"
          />
          <p className="ml-[3.75rem] text-xs leading-4 text-muted-foreground min-[375px]:-mt-4">
            PNG or JPG, up to 10 MB. We recommend 400 × 400 px.
          </p>
        </div>
      )}
      <SetupInput flow={flow} field="name" label="Full name" />
      <SetupInput flow={flow} field="jobTitle" label="Job title" required={false} />
      <Timezone flow={flow} />
      <Field orientation="horizontal" className="items-start">
        <Checkbox
          id={flow.uid + "updates"}
          checked={values.updates}
          onCheckedChange={(checked) => patch({ updates: checked === true })}
          className="mt-0.5"
        />
        <FieldLabel htmlFor={flow.uid + "updates"} className="font-normal text-muted-foreground">
          Send me product updates and workspace tips.
        </FieldLabel>
      </Field>
    </FieldSet>
  );
}

const roles = [
  "Product Manager",
  "Engineering Manager",
  "Designer",
  "Developer",
  "Founder or Executive",
  "Operations Manager",
];
const goals = [
  "Product roadmaps",
  "Engineering sprints",
  "Cross-functional projects",
  "Replace our current tool",
  "Just exploring",
];
const sources = [
  ["Google", Search],
  ["LinkedIn", BriefcaseBusiness],
  ["Facebook", Users],
  ["Instagram", Globe],
  ["Reddit", MessageCircle],
  ["X.com", Globe],
  ["YouTube", CirclePlay],
  ["Podcast", Podcast],
  ["Newsletter", Mail],
  ["Friend / coworker", Users],
  ["AI assistant", Bot],
  ["Billboard / outside", Monitor],
  ["Other", Ellipsis],
] as const;
const sizes = [
  "Just myself",
  "2-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1,000",
  "1,001-5,000",
  "5,000+",
];

function Roles({ flow }: Props) {
  return (
    <FieldSet className="gap-2">
      <FieldLegend className="mb-0 text-sm font-medium">Select one</FieldLegend>
      <RadioGroup
        value={flow.values.role}
        onValueChange={(role) => flow.patch({ role })}
        aria-label="Role"
        className="gap-2.5"
      >
        {roles.map((role, index) => (
          <Field
            key={role}
            orientation="horizontal"
            className="gap-3 rounded-lg border pr-3 pl-3 hover:bg-muted/40"
          >
            <RadioGroupItem
              id={flow.uid + "role" + index}
              aria-label={role}
              value={role}
              aria-invalid={!!flow.error && index === 0}
            />
            <FieldLabel
              className="cursor-pointer py-2 font-normal"
              htmlFor={flow.uid + "role" + index}
            >
              {role}
            </FieldLabel>
          </Field>
        ))}
      </RadioGroup>
      <FieldError>{flow.error?.message}</FieldError>
    </FieldSet>
  );
}

function Goals({ flow }: Props) {
  const selected = flow.values.goals;
  return (
    <FieldSet className="gap-2.5">
      <FieldLegend className="mb-0 text-sm font-medium">Select one or more</FieldLegend>
      {goals.map((goal, index) => (
        <FieldLabel key={goal} className="w-full cursor-pointer font-normal">
          <Field orientation="horizontal" className="gap-3 hover:bg-muted/40">
            <Checkbox
              aria-label={goal}
              checked={selected.includes(goal)}
              aria-invalid={!!flow.error && index === 0}
              onCheckedChange={(checked) =>
                flow.patch({
                  goals: checked ? [...selected, goal] : selected.filter((name) => name !== goal),
                })
              }
            />
            {goal}
          </Field>
        </FieldLabel>
      ))}
      <FieldError>{flow.error?.message}</FieldError>
    </FieldSet>
  );
}

function Source({ flow }: Props) {
  return (
    <FieldSet className="gap-2">
      <FieldLegend className="sr-only">Discovery source</FieldLegend>
      <div className="flex flex-wrap gap-2">
        {sources.map(([name, Icon]) => (
          <Button
            key={name}
            type="button"
            variant="outline"
            className="h-9 aria-pressed:border-primary/50 aria-pressed:bg-primary/10"
            aria-pressed={flow.values.source === name}
            onClick={() => flow.patch({ source: flow.values.source === name ? "" : name })}
          >
            <Icon className="size-3.5 text-muted-foreground" />
            {name}
          </Button>
        ))}
      </div>
    </FieldSet>
  );
}

function Workspace({ flow }: Props) {
  return (
    <FieldSet className="gap-4">
      <FieldLegend className="sr-only">Workspace setup</FieldLegend>
      <SetupInput flow={flow} field="workspace" label="Workspace name" />
      <div className="space-y-2">
        <SetupInput flow={flow} field="workspaceUrl" label="Workspace URL" />
        <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
          Your workspace will open at app.bricklane.example/{flow.values.workspaceUrl.trim()}.
        </p>
      </div>
      <p className="mt-1 font-medium">How many people will use this workspace?</p>
      <div className="flex flex-wrap gap-2 pe-1.5">
        {sizes.map((size, index) => {
          const active = flow.values.teamSize === size;
          return (
            <Button
              key={size}
              type="button"
              variant="outline"
              aria-pressed={active}
              aria-invalid={flow.error?.field === "teamSize" && index === 0}
              onClick={() => flow.patch({ teamSize: size })}
              className="relative px-4 aria-pressed:border-foreground/25 aria-pressed:bg-muted sm:px-5"
            >
              {size}
              {active && (
                <span
                  aria-hidden
                  className="absolute -end-1.5 -top-2 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground ring-2 ring-background"
                >
                  <Check className="size-3" />
                </span>
              )}
            </Button>
          );
        })}
      </div>
      {flow.error?.field === "teamSize" && <FieldError>{flow.error.message}</FieldError>}
    </FieldSet>
  );
}

function Invitations({ flow }: Props) {
  const { invites, inviteRoles, summary } = flow.values;
  function add() {
    flow.patch({ invites: [...invites, ""], inviteRoles: [...inviteRoles, "Member"] });
    requestAnimationFrame(() =>
      document.getElementById(flow.uid + "invite" + invites.length)?.focus(),
    );
  }
  const row = "grid min-w-0 grid-cols-[minmax(0,2fr)_minmax(6rem,1fr)] items-start gap-2 sm:gap-3";
  return (
    <FieldSet className="min-w-0 gap-2.5">
      <FieldLegend className="sr-only">Invite teammates</FieldLegend>
      <div className={row + " px-1 text-xs font-medium text-muted-foreground"}>
        <span>Email</span>
        <span>Role</span>
      </div>
      {invites.map((email, index) => {
        const key = flow.uid + "invite" + index;
        const title = "Invitee " + (index + 1);
        const invalid = flow.error?.index === index;
        return (
          <div key={key} className={row}>
            <div className="min-w-0 space-y-1">
              <Input
                type="email"
                aria-label={title + " email"}
                id={key}
                aria-invalid={invalid}
                aria-describedby={invalid ? key + "-error" : undefined}
                placeholder="teammate@company.com"
                value={email}
                onChange={(event) =>
                  flow.patch({
                    invites: invites.map((value, i) => (index === i ? event.target.value : value)),
                  })
                }
              />
              {invalid && <FieldError id={key + "-error"}>{flow.error?.message}</FieldError>}
            </div>
            <Select
              value={inviteRoles[index]}
              onValueChange={(next) =>
                flow.patch({
                  inviteRoles: inviteRoles.map((role, i) => (index === i ? next : role)),
                })
              }
            >
              <SelectTrigger className="w-full min-w-0 px-2" aria-label={title + " role"}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={"reui-reference " + (flow.variant === 8 ? "dark" : "")}>
                {["Admin", "Member", "Viewer"].map((role) => (
                  <SelectItem key={role} value={role}>
                    {role}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );
      })}
      <Button variant="ghost" type="button" className="self-end" onClick={add}>
        <Plus />
        Add another
      </Button>
      <div className="flex items-start justify-between gap-3 pt-1 pr-3">
        <div className="space-y-1">
          <FieldLabel htmlFor={flow.uid + "summary"}>Send invitation summary</FieldLabel>
          <p className="text-sm text-muted-foreground">Include workspace details.</p>
        </div>
        <Switch
          id={flow.uid + "summary"}
          checked={summary}
          onCheckedChange={(summary) => flow.patch({ summary })}
        />
      </div>
    </FieldSet>
  );
}

export function OnboardingFields({ flow }: Props) {
  switch (flow.id) {
    case "profile":
      return <Profile flow={flow} />;
    case "role":
      return <Roles flow={flow} />;
    case "source":
      return <Source flow={flow} />;
    case "workspace":
      return <Workspace flow={flow} />;
    case "goals":
      return <Goals flow={flow} />;
    case "invites":
      return <Invitations flow={flow} />;
    default:
      return null;
  }
}
