import { useRef, useState, type ReactNode } from "react";
import {
  Aperture,
  ArrowLeft,
  CalendarDays,
  MessagesSquare,
  MoreVertical,
  Video,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import { toast } from "./shared";

const providers = {
  calendar: {
    name: "Google Workspace",
    icon: CalendarDays,
    color: "text-blue-600",
    detail: "Sender mailbox and booking calendar",
  },
  meet: {
    name: "Gmail",
    icon: Video,
    color: "text-emerald-600",
    detail: "Meeting links for scheduled demos",
  },
  loom: {
    name: "Loom",
    icon: Aperture,
    color: "text-indigo-500",
    detail: "Recorded introductions for outbound messages",
  },
  slack: {
    name: "Slack",
    icon: MessagesSquare,
    color: "text-fuchsia-600",
    detail: "Team handoff alerts for new replies",
  },
};

type Mailbox = {
  email: string;
  provider: keyof typeof providers;
  sync: boolean;
  synced?: boolean;
};

const initialMailboxes: Mailbox[] = [
  { email: "alex@acme.com", provider: "calendar", sync: true },
  { email: "appointments@bricklane.example", provider: "meet", sync: true },
];

const routing = [
  {
    id: "owner",
    initials: "RL",
    email: "riley@bricklane.example",
    description: "Primary contact for replies to campaigns",
    badge: "Verified",
    color: "bg-muted text-muted-foreground",
  },
  {
    id: "archive",
    initials: "CS",
    email: "cameron@bricklane.example",
    description: "Compliance copy for outgoing messages",
    color: "bg-amber-100 text-amber-900",
  },
  {
    id: "team",
    initials: "MT",
    email: "team@bricklane.example",
    description: "Shared inbox for the support team",
    badge: "Shared",
    color: "bg-sky-100 text-sky-900",
  },
];

const signatureOptions = [
  {
    title: "Attach workspace signature",
    description: "Add sender details and a scheduling link to outbound emails.",
    enabled: true,
  },
  {
    title: "Include booking link",
    description: "Show a link to your calendar in the first email to a lead.",
    enabled: true,
  },
  {
    title: "Show support footer",
    description: "Include the team phone number and support address in follow-ups.",
    enabled: false,
  },
];

function InboxSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={title}>
      <h2 className="text-base leading-6 font-semibold">{title}</h2>
      <p className="mb-3 text-sm leading-[21px] text-muted-foreground">{description}</p>
      <Card className="gap-0 divide-y py-0 shadow-none">{children}</Card>
    </section>
  );
}

function MailboxRow({
  email,
  description,
  badge,
  media,
  children,
  onOpen,
}: {
  email: string;
  description: string;
  badge?: string;
  media: ReactNode;
  children: ReactNode;
  onOpen: (button: HTMLButtonElement) => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <Item className="flex-nowrap gap-3 rounded-none border-0 border-border px-4 py-3">
      <div className="flex size-10 shrink-0 items-center justify-center">{media}</div>
      <ItemContent className="min-w-0 gap-1">
        <ItemTitle className="flex w-full min-w-0 flex-wrap gap-2 overflow-visible leading-[19px]">
          <span className="min-w-0 truncate" title={email}>
            {email}
          </span>
          {badge && (
            <Badge
              size="sm"
              variant={
                badge === "Primary"
                  ? "info-light"
                  : badge === "Shared"
                    ? "warning-light"
                    : "success-light"
              }
            >
              {badge}
            </Badge>
          )}
        </ItemTitle>
        <ItemDescription className="block truncate text-sm leading-[20px]" title={description}>
          {description}
        </ItemDescription>
      </ItemContent>
      <ItemActions className="self-start">
        <DropdownMenu
          onOpenChange={(open) => {
            if (open && trigger.current) onOpen(trigger.current);
          }}
        >
          <DropdownMenuTrigger asChild>
            <Button
              ref={trigger}
              type="button"
              size="icon-xs"
              variant="outline"
              aria-label={`Open actions for ${email}`}
            >
              <MoreVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">{children}</DropdownMenuContent>
        </DropdownMenu>
      </ItemActions>
    </Item>
  );
}

type Editor = { type: "connection"; email: string } | { type: "routing"; id: string };

export default function MailboxAccounts({ onBackToProfile }: { onBackToProfile: () => void }) {
  const [mailboxes, setMailboxes] = useState(initialMailboxes);
  const [routes, setRoutes] = useState(routing);
  const [signature, setSignature] = useState(signatureOptions);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [routingError, setRoutingError] = useState("");
  const opener = useRef<HTMLButtonElement | null>(null);
  const connectButton = useRef<HTMLButtonElement>(null);
  const routingList = useRef<HTMLDivElement>(null);
  const account =
    editor?.type === "connection" ? mailboxes.find((box) => box.email === editor.email) : undefined;
  const route = editor?.type === "routing" ? routes.find((row) => row.id === editor.id) : undefined;

  function connect(provider: Mailbox["provider"]) {
    setMailboxes((current) => {
      let number = current.length + 1;
      while (current.some((box) => box.email === `new-account-${number}@acme.com`)) number++;
      return [...current, { email: `new-account-${number}@acme.com`, provider, sync: true }];
    });
    toast.success("Demo mailbox connected");
  }

  function updateMailbox(email: string, change: Partial<Pick<Mailbox, "sync" | "synced">>) {
    setMailboxes((current) =>
      current.map((box) => (box.email === email ? { ...box, ...change } : box)),
    );
  }

  async function copyAddress(email: string) {
    try {
      await navigator.clipboard.writeText(email);
      toast.success("Address copied");
    } catch {
      toast.error("Could not copy the address");
    }
  }

  function rememberMenu(button: HTMLButtonElement) {
    opener.current = button;
  }

  return (
    <div className="reui-reference w-full p-4 sm:py-12">
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <header className="mb-1 flex flex-col items-start justify-between gap-3 sm:flex-row">
          <div>
            <h1 className="text-xl leading-7 font-semibold">Outreach Inboxes</h1>
            <p className="mt-0.5 text-sm leading-5 text-muted-foreground">
              Manage sending accounts, reply routing, and booking calendars.
            </p>
          </div>
          <Button type="button" variant="outline" onClick={onBackToProfile}>
            <ArrowLeft />
            Back to profile
          </Button>
        </header>

        <InboxSection
          title="Connected Accounts"
          description="Choose a primary mailbox for sending email and booking meetings."
        >
          {mailboxes.map(({ provider, email, synced }, index) => {
            const { icon: Icon, detail, color } = providers[provider];
            return (
              <MailboxRow
                key={email}
                email={email}
                description={synced ? "Sync complete" : detail}
                badge={index === 0 ? "Primary" : "Synced"}
                media={<Icon aria-hidden="true" className={`size-5 ${color}`} />}
                onOpen={rememberMenu}
              >
                <DropdownMenuItem onSelect={() => setEditor({ type: "connection", email })}>
                  Review connection
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    updateMailbox(email, { synced: true });
                    toast.success("Demo mailbox synced");
                  }}
                >
                  Run sync now
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => {
                    setMailboxes((current) => current.filter((box) => box.email !== email));
                    requestAnimationFrame(() => connectButton.current?.focus());
                    toast("Mailbox disconnected");
                  }}
                >
                  Disconnect account
                </DropdownMenuItem>
              </MailboxRow>
            );
          })}
          {!mailboxes.length && <p className="p-4 text-muted-foreground">No connected accounts.</p>}
          <div className="grid grid-cols-2 gap-2 bg-muted/40 px-4 py-3.5">
            <Button
              ref={connectButton}
              type="button"
              className="min-w-0"
              variant="outline"
              onClick={() => connect("loom")}
            >
              <Aperture className={providers.loom.color} />
              <span className="truncate">Connect Loom workspace</span>
            </Button>
            <Button
              type="button"
              className="min-w-0"
              variant="outline"
              onClick={() => connect("slack")}
            >
              <MessagesSquare className={providers.slack.color} />
              <span className="truncate">Connect Slack handoff</span>
            </Button>
          </div>
        </InboxSection>

        <InboxSection
          title="Reply Routing"
          description="Choose where replies and bounce notices go."
        >
          <div ref={routingList} className="divide-y">
            {routes.map((row) => (
              <MailboxRow
                key={row.id}
                email={row.email}
                badge={row.badge}
                description={row.description}
                onOpen={rememberMenu}
                media={
                  <Avatar className="size-10">
                    <AvatarFallback className={`text-xs ${row.color}`}>
                      {row.initials}
                    </AvatarFallback>
                  </Avatar>
                }
              >
                <DropdownMenuItem onSelect={() => copyAddress(row.email)}>
                  Copy address
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    setRoutingError("");
                    setEditor({ type: "routing", id: row.id });
                  }}
                >
                  Manage routing
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => {
                    setRoutes((current) => current.filter((entry) => entry.id !== row.id));
                    requestAnimationFrame(() =>
                      routingList.current?.querySelector("button")?.focus(),
                    );
                    toast("Reply mailbox removed", {
                      action: {
                        label: "Undo",
                        onClick: () =>
                          setRoutes((current) =>
                            current.some(
                              (entry) => entry.id === row.id || entry.email === row.email,
                            )
                              ? current
                              : [...current, row],
                          ),
                      },
                    });
                  }}
                >
                  Remove mailbox
                </DropdownMenuItem>
              </MailboxRow>
            ))}
            {!routes.length && (
              <Button
                type="button"
                variant="outline"
                className="m-4"
                onClick={() => setRoutes(routing)}
              >
                Restore reply routing
              </Button>
            )}
          </div>
        </InboxSection>

        <InboxSection
          title="Sender Signature"
          description="Shared footer content for outbound mail."
        >
          {signature.map((option, index) => (
            <Item
              key={option.title}
              className="flex-col items-start gap-4 rounded-none border-0 border-border px-4 py-[13px] sm:flex-row sm:justify-between"
            >
              <ItemContent className="max-w-xs min-w-0 gap-0 sm:max-w-sm">
                <ItemTitle className="flex w-full flex-wrap gap-2 leading-5">
                  {option.title}
                  {index === 0 && (
                    <Badge size="sm" variant="info-light">
                      Recommended
                    </Badge>
                  )}
                </ItemTitle>
                <ItemDescription className="line-clamp-none leading-[21px]">
                  {option.description}
                </ItemDescription>
              </ItemContent>
              <Switch
                aria-label={option.title}
                checked={option.enabled}
                onCheckedChange={(enabled) =>
                  setSignature((options) =>
                    options.map((current, i) => (i === index ? { ...current, enabled } : current)),
                  )
                }
              />
            </Item>
          ))}
        </InboxSection>
      </div>

      <Dialog
        open={!!editor}
        onOpenChange={(open) => {
          if (!open) setEditor(null);
        }}
      >
        <DialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            requestAnimationFrame(() => opener.current?.focus());
          }}
        >
          {account && (
            <>
              <DialogHeader>
                <DialogTitle>Review connection</DialogTitle>
                <DialogDescription className="wrap-anywhere">
                  {account.email} · {providers[account.provider].name}
                </DialogDescription>
              </DialogHeader>
              <label className="flex items-center justify-between gap-4 text-sm">
                Sync incoming emails
                <Switch
                  aria-label="Sync incoming emails"
                  checked={account.sync}
                  onCheckedChange={(sync) => updateMailbox(account.email, { sync })}
                />
              </label>
              <DialogFooter>
                <Button type="button" onClick={() => setEditor(null)}>
                  Done
                </Button>
              </DialogFooter>
            </>
          )}
          {route && (
            <form
              className="grid min-w-0 gap-5"
              onSubmit={(event) => {
                event.preventDefault();
                const email = String(new FormData(event.currentTarget).get("address"))
                  .trim()
                  .toLowerCase();
                if (routes.some((other) => other.id !== route.id && other.email === email)) {
                  setRoutingError("This address is already receiving replies.");
                  return;
                }
                setRoutes((current) =>
                  current.map((entry) => (entry.id === route.id ? { ...entry, email } : entry)),
                );
                setEditor(null);
              }}
            >
              <DialogHeader>
                <DialogTitle>Manage routing</DialogTitle>
                <DialogDescription>{route.description}</DialogDescription>
              </DialogHeader>
              <label className="grid gap-1.5 text-sm font-medium">
                Reply address
                <Input
                  name="address"
                  type="email"
                  required
                  defaultValue={route.email}
                  aria-invalid={!!routingError}
                  onChange={() => setRoutingError("")}
                />
              </label>
              {routingError && (
                <p className="text-sm text-destructive" role="alert">
                  {routingError}
                </p>
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditor(null)}>
                  Cancel
                </Button>
                <Button type="submit">Save routing</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
