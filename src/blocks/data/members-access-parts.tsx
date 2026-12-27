import { useState, type ReactNode } from "react";
import { Mail, Send } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import {
  Item,
  ItemGroup,
  ItemMedia,
  ItemContent,
  ItemTitle,
  ItemDescription,
  ItemActions,
} from "@/components/ui/item";
import { Field, FieldLabel, FieldDescription, FieldTitle } from "@/components/ui/field";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  type InviteRole,
  guestRoles,
  userRoles,
  type GuestRole,
  type SeatRole,
} from "./members-access-model";
import { Initials, PeopleForm, type ReturnPoint } from "./members-controls";

const roleHelp: Record<GuestRole | SeatRole, string> = {
  Admin: "Manages people and settings",
  Billing: "Invoices and payment only",
  Member: "Works in every project",
  Viewer: "Reads and comments",
  Editor: "Edits shared projects",
};
export function RoleSelect({
  guest,
  role,
  change,
  label,
  wide,
}: {
  guest?: boolean;
  role: GuestRole | SeatRole;
  change: (role: GuestRole | SeatRole) => void;
  label: string;
  wide?: boolean;
}) {
  return (
    <Select value={role} onValueChange={(value) => change(value as GuestRole | SeatRole)}>
      <SelectTrigger
        aria-label={label}
        className={cn(
          "w-full min-w-0",
          !wide && "max-[380px]:gap-0.5 max-[380px]:px-1.5 max-[380px]:text-xs",
        )}
      >
        <SelectValue>{role}</SelectValue>
      </SelectTrigger>
      <SelectContent className="reui-reference min-w-56">
        {(guest ? guestRoles : userRoles).map((value) => (
          <SelectItem key={value} value={value} textValue={value}>
            <span className="flex flex-col items-start">
              <span>{value}</span>
              <span className="text-xs text-muted-foreground">{roleHelp[value]}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function InviteForm({
  remaining,
  controls,
  submit,
}: {
  remaining: number;
  controls: ReturnPoint;
  submit: (emails: string, role: InviteRole) => string;
}) {
  const [emails, setEmails] = useState("");
  const [guest, setGuest] = useState(false);
  const [role, setRole] = useState<GuestRole | SeatRole>("Member");
  const [error, setError] = useState("");
  return (
    <PeopleForm
      controls={controls}
      title="Invite People"
      className="sm:max-w-lg"
      description="Each invite lapses after 7 days unanswered."
      error={error}
      accept={
        <>
          <Send />
          Send Invite
        </>
      }
      disabled={!emails.trim()}
      submit={() => setError(submit(emails, (guest ? "Guest " + role : role) as InviteRole))}
    >
      <Field>
        <FieldLabel htmlFor="team-emails">Emails</FieldLabel>
        <Textarea
          id="team-emails"
          className="min-h-24"
          autoComplete="off"
          placeholder={"jordan@birch.example\nsam@partner.example"}
          value={emails}
          onChange={(event) => {
            setError("");
            setEmails(event.target.value);
          }}
        />
        <FieldDescription>One per line, or separated by commas. No email is sent.</FieldDescription>
      </Field>
      <Field>
        <FieldTitle>Invite As</FieldTitle>
        <ToggleGroup
          type="single"
          aria-label="Invite as"
          value={guest ? "Guest" : "Member"}
          spacing={0}
          variant="outline"
          onValueChange={(next) => {
            if (next) {
              setGuest(next === "Guest");
              setRole(next === "Guest" ? "Viewer" : "Member");
              setError("");
            }
          }}
        >
          <ToggleGroupItem value="Member">Member</ToggleGroupItem>
          <ToggleGroupItem value="Guest">Guest</ToggleGroupItem>
        </ToggleGroup>
        <FieldDescription>
          {guest
            ? "Guests use no seats and have access for 90 days."
            : "Each member takes a seat. " + remaining + " left."}
        </FieldDescription>
      </Field>
      <Field>
        <FieldTitle>Role</FieldTitle>
        <RoleSelect
          guest={guest}
          role={role}
          change={setRole}
          label="Role for these invites"
          wide
        />
      </Field>
    </PeopleForm>
  );
}

export function AccessFrame({
  title,
  description,
  tools,
  empty,
  children,
}: {
  title: string;
  description: string;
  tools: ReactNode;
  empty: boolean;
  children: ReactNode;
}) {
  return (
    <Frame className="min-w-0">
      <FrameHeader className="flex-row flex-wrap items-center justify-between gap-3">
        <div className="grid gap-0.5">
          <FrameTitle>{title}</FrameTitle>
          <FrameDescription>{description}</FrameDescription>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-3">{tools}</div>
      </FrameHeader>
      <FramePanel className="min-w-0 p-0">
        {empty ? (
          <Empty>
            <EmptyDescription>No matching {title.toLowerCase()}.</EmptyDescription>
          </Empty>
        ) : (
          <ItemGroup aria-label={title} className="gap-0">
            {children}
          </ItemGroup>
        )}
      </FramePanel>
    </Frame>
  );
}

export function AccessRow({
  name,
  email,
  sent,
  noFactor,
  info,
  status,
  role,
  children,
}: {
  name: string;
  email?: string;
  sent?: string;
  noFactor?: boolean;
  info: ReactNode;
  status: ReactNode;
  role: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Item
      role="listitem"
      className="grid min-h-29 min-w-0 grid-cols-[minmax(0,1fr)_5.5rem_4rem] items-center gap-x-1 gap-y-3 rounded-none border-0 border-b border-border px-3 py-3 last:border-b-0 min-[380px]:grid-cols-[minmax(0,1fr)_7rem_4.5rem] min-[380px]:gap-x-2 min-[380px]:px-4 lg:min-h-18.5 lg:grid-cols-[minmax(0,1fr)_9rem_7rem_8rem_4.5rem] lg:gap-4"
    >
      <div className="col-span-full flex min-w-0 items-center gap-3 lg:col-span-1">
        <ItemMedia>
          {sent ? (
            <span className="flex size-8 items-center justify-center rounded-full border bg-muted text-muted-foreground">
              <Mail className="size-4" />
            </span>
          ) : (
            <Initials name={name} />
          )}
        </ItemMedia>
        <ItemContent className="min-w-0">
          <ItemTitle className="line-clamp-none w-full flex-wrap gap-2 wrap-anywhere">
            {name}
            {noFactor && (
              <Badge className="lg:hidden" variant="warning-light">
                No 2FA
              </Badge>
            )}
          </ItemTitle>
          <ItemDescription className="line-clamp-none text-xs leading-4 wrap-anywhere">
            {sent ?? email}
          </ItemDescription>
        </ItemContent>
      </div>
      <div className="hidden min-w-0 items-center gap-1.5 text-xs text-muted-foreground lg:flex">
        {info}
      </div>
      <div className="min-w-0 text-xs text-muted-foreground">{status}</div>
      <div className="min-w-0 text-xs text-muted-foreground">{role}</div>
      <ItemActions className="justify-end gap-0 min-[380px]:gap-1">{children}</ItemActions>
    </Item>
  );
}
