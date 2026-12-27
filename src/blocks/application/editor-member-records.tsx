// ReUI free c-item-3 list structure, with per-record action menus. MIT (c) Keenthemes.
import {
  Building2,
  CircleCheck,
  Copy,
  EllipsisVertical,
  Globe,
  KeyRound,
  Mail,
  Plus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Item,
  ItemContent,
  ItemMedia,
  ItemTitle,
  ItemDescription,
  ItemActions,
  ItemGroup,
} from "@/components/ui/item";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { DashboardDialog } from "./dash-shared";
import { MemberGroup, type MemberFormProps } from "./editor-member-fields";
import { reviewAddress, type Member } from "./editor-member-model";

type MenuAction = {
  name: string;
  dialog?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  run: (trigger: HTMLElement | null) => void;
};
export function MemberMenu({
  label,
  copy,
  copyLabel = "Copy value",
  actions,
}: {
  label: string;
  copy: string;
  copyLabel?: string;
  actions: MenuAction[];
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef(false);
  async function copyText() {
    try {
      await navigator.clipboard.writeText(copy);
      toast.success("Copied to clipboard.");
    } catch {
      toast.error("Select the value and copy it manually.");
    }
  }
  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) dialog.current = false;
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          ref={trigger}
          type="button"
          variant={copyLabel === "Copy value" ? "ghost" : "outline"}
          size="icon-sm"
          aria-label={label}
        >
          <EllipsisVertical />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="reui-reference"
        onCloseAutoFocus={(event) => {
          if (dialog.current) event.preventDefault();
        }}
      >
        <DropdownMenuItem onSelect={() => void copyText()}>
          <Copy />
          {copyLabel}
        </DropdownMenuItem>
        {actions.map(({ name, run, destructive, disabled, dialog: opensDialog }) => (
          <DropdownMenuItem
            key={name}
            disabled={disabled}
            variant={destructive ? "destructive" : "default"}
            onSelect={() => {
              dialog.current = !!opensDialog;
              run(trigger.current);
            }}
          >
            {name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type RecordRow = {
  key: string;
  icon: LucideIcon;
  name: string;
  description: string;
  status: string;
  tag?: "Default" | "Primary" | "Managed";
  verified?: boolean;
  remove?: Partial<Member>;
};

type RecordKind = "emails" | "accounts" | "workspaces";
const captions = {
  emails: ["Email Addresses", "Verified addresses used for sign-in and notifications."],
  accounts: ["Connected Accounts", "Identity sources and public destinations linked to this user."],
  workspaces: ["Workspace Access", "Active organizations and groups connected to this user."],
};

function records(kind: RecordKind, draft: Member): RecordRow[] {
  if (kind === "emails")
    return draft.emails.map((email, index) => ({
      key: email,
      icon: Mail,
      name: email,
      description:
        index === 0
          ? "Primary sign-in, recovery, and workspace notification email."
          : email === "launches@bricklane.example"
            ? "Shared launch review alias for customer-facing updates."
            : "Additional email for workspace notifications.",
      status:
        index === 0
          ? "Added 3h ago"
          : email === "launches@bricklane.example"
            ? "Linked 2d ago"
            : "Added just now",
      tag: index === 0 ? "Primary" : undefined,
      verified: index === 0,
      remove: index ? { emails: draft.emails.filter((address) => address !== email) } : undefined,
    }));
  const rows: RecordRow[] = [];
  if (kind === "accounts") {
    if (draft.sso)
      rows.push({
        key: "sso",
        name: "Bricklane SSO",
        icon: KeyRound,
        tag: "Managed",
        verified: true,
        description: "SAML identity source with profile sync enabled.",
        status: "Synced 12m ago",
        remove: { sso: false },
      });
    if (draft.portal)
      rows.push({
        key: "portal",
        name: "Customer docs portal",
        icon: Globe,
        description: "Public author profile for changelogs and launch notes.",
        status: "Visible",
        remove: { portal: false },
      });
  } else {
    rows.push({
      key: "workspace",
      name: draft.organization.trim() || "Default workspace",
      icon: Building2,
      tag: "Default",
      description: "Production workspace for team and release management.",
      status: draft.membership.replace("Workspace ", "").replace(/^./, (v) => v.toUpperCase()),
    });
    if (draft.council)
      rows.push({
        key: "council",
        name: "Launch Council",
        icon: Users,
        description: "Cross-functional approval group for customer releases.",
        status: "Admin",
        remove: { council: false },
      });
  }
  return rows;
}

type EntryDialog = ({ kind: "add" } | { kind: "review" | "remove"; row: RecordRow }) & {
  trigger: HTMLElement | null;
};

export function MemberRecords({ kind, fields }: { kind: RecordKind; fields: MemberFormProps }) {
  const { draft, change } = fields;
  const [title, description] = captions[kind];
  const rows = records(kind, draft);
  const [dialog, setDialog] = useState<EntryDialog | null>(null);
  const [address, setAddress] = useState("");
  const [attempted, setAttempted] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const { email, error } = reviewAddress(address, draft.emails);
  function close() {
    setDialog(null);
  }
  const add =
    kind === "emails" ? (
      <Button
        variant="ghost"
        type="button"
        onClick={(event) => {
          setAddress("");
          setAttempted(false);
          setDialog({ kind: "add", trigger: event.currentTarget });
        }}
      >
        <Plus />
        Add Email
      </Button>
    ) : null;
  return (
    <div ref={root} tabIndex={-1} className="min-w-0">
      <MemberGroup title={title} description={description} action={add}>
        <ItemGroup className="min-w-0 gap-0 divide-y">
          {rows.map((row) => (
            <Item
              key={row.key}
              role="listitem"
              className="min-w-0 flex-nowrap rounded-none border-0 px-4 py-3"
            >
              <ItemMedia variant="icon">
                <row.icon />
              </ItemMedia>
              <ItemContent className="min-w-0">
                <ItemTitle className="w-full min-w-0 flex-wrap gap-x-2 gap-y-1">
                  <span className="min-w-0 wrap-anywhere">{row.name}</span>
                  {row.tag && (
                    <Badge
                      variant={
                        row.tag === "Primary"
                          ? "success-light"
                          : row.tag === "Managed"
                            ? "primary-light"
                            : "info-light"
                      }
                    >
                      {row.tag}
                    </Badge>
                  )}
                  {row.verified && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          className="text-success"
                          aria-label={row.name + " verification details"}
                          onClick={(event) =>
                            setDialog({ kind: "review", row, trigger: event.currentTarget })
                          }
                        >
                          <CircleCheck className="size-4" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>Verified identity</TooltipContent>
                    </Tooltip>
                  )}
                </ItemTitle>
                <ItemDescription className="block truncate">{row.description}</ItemDescription>
              </ItemContent>
              <ItemActions>
                <span className="hidden text-xs text-muted-foreground sm:block">{row.status}</span>
                <MemberMenu
                  label={"Open actions for " + row.name}
                  copy={row.name}
                  actions={[
                    {
                      name: "Review settings",
                      dialog: true,
                      run: (trigger) => setDialog({ kind: "review", row, trigger }),
                    },
                    {
                      name: "Remove record",
                      destructive: true,
                      dialog: true,
                      disabled: !row.remove,
                      run: (trigger) => setDialog({ kind: "remove", row, trigger }),
                    },
                  ]}
                />
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
        {!rows.length && <p className="p-4 text-muted-foreground">No connected accounts.</p>}
      </MemberGroup>
      {dialog && (
        <DashboardDialog
          title={
            dialog.kind === "add"
              ? "Add Email"
              : dialog.kind === "review"
                ? "Review settings"
                : "Remove record?"
          }
          description={
            dialog.kind === "add"
              ? "Add a local contact for this member. No email will be sent."
              : dialog.row.name
          }
          onClose={close}
          returnTo={dialog.trigger}
        >
          {dialog.kind === "add" ? (
            <form
              className="grid min-w-0 gap-4"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                setAttempted(true);
                if (error) {
                  document.getElementById(id)?.focus();
                  return;
                }
                change({ emails: [...draft.emails, email] });
                close();
              }}
            >
              <Field data-invalid={attempted && !!error}>
                <FieldLabel htmlFor={id}>Email address</FieldLabel>
                <Input
                  autoFocus
                  id={id}
                  type="email"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  aria-invalid={attempted && !!error}
                  aria-describedby={attempted && error ? id + "-error" : undefined}
                />
                {attempted && error && <FieldError id={id + "-error"}>{error}</FieldError>}
              </Field>
              <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" variant="outline" onClick={close}>
                  Cancel
                </Button>
                <Button type="submit">Add Email</Button>
              </div>
            </form>
          ) : dialog.kind === "review" ? (
            <div className="space-y-3 text-sm">
              <p>{dialog.row.description}</p>
              <p>
                {[dialog.row.status, dialog.row.tag, dialog.row.verified && "Verified"]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {!dialog.row.remove && (
                <p className="text-muted-foreground">
                  This {dialog.row.tag?.toLowerCase()} record is required.
                </p>
              )}
              <Button onClick={close}>Done</Button>
            </div>
          ) : (
            <>
              <p className="text-sm">
                This removes the link from your draft. Save Profile to keep the change.
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" variant="outline" onClick={close}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => {
                    if (dialog.row.remove) change(dialog.row.remove);
                    close();
                    requestAnimationFrame(() => root.current?.focus());
                  }}
                >
                  Remove record
                </Button>
              </div>
            </>
          )}
        </DashboardDialog>
      )}
    </div>
  );
}
