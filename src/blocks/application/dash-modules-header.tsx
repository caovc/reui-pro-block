// ReUI c-chart-1/12/13/16/17 via the local sparkline adapters.
import { Download, Ellipsis, House, LayoutDashboard, Share2, UserPlus } from "lucide-react";
import { useRef, useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DialogFooter } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Participants } from "./history-shared";
import { Choice } from "../data/grid-advanced-shared";
import { MiniTrend } from "../data/sparkline-primitives";
import { inviteRoles, newBatch, reviewBatch, type Invitee } from "./wizard-invites-model";
import { DashboardDialog } from "./dash-shared";
import DashboardLink from "./dash-shared-link";
import { moduleMetrics, moduleTotal, team } from "./dash-modules-model";

function TeamInvites({
  anchor,
  close,
  pending,
  save,
}: {
  anchor: HTMLElement;
  close: () => void;
  pending: Invitee[];
  save: (members: Invitee[]) => void;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Editor");
  const draft = { id: pending.length + 1, email: email.trim().toLowerCase(), role };
  const result = reviewBatch({ ...newBatch(), members: [...pending, draft] });
  const warning = email ? result.members.at(-1)?.emailIssue : null;
  return (
    <DashboardDialog
      title="Invite team member"
      description="Save an invitation in this preview. No email will be sent."
      returnTo={anchor}
      onClose={close}
    >
      <form
        className="grid min-w-0 grid-cols-1 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!result.canQueue) return;
          save([...pending, draft]);
          close();
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="member-email">Email address</Label>
          <Input
            id="member-email"
            value={email}
            type="email"
            autoComplete="off"
            maxLength={254}
            placeholder="colleague@example.com"
            onChange={(event) => setEmail(event.target.value)}
            required
            aria-invalid={!!warning}
            aria-describedby={warning ? "member-email-warning" : undefined}
          />
          {warning && (
            <p id="member-email-warning" role="alert" className="text-xs text-destructive">
              {warning}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label>Access</Label>
          <Choice
            options={inviteRoles.map((item) => item.name)}
            label="Access"
            value={role}
            onChange={setRole}
            className="w-full"
          />
        </div>
        {pending.length > 0 && (
          <section aria-label="Saved invitations" className="grid gap-2 rounded-lg border p-3">
            <h3 className="font-medium">Saved invitations</h3>
            {pending.map((member) => (
              <p key={member.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="wrap-anywhere">{member.email}</span>
                <Badge variant="outline">{member.role}</Badge>
              </p>
            ))}
          </section>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" disabled={!result.canQueue}>
            Save invitation
          </Button>
        </DialogFooter>
      </form>
    </DashboardDialog>
  );
}

export function ModuleHeader({
  onExport,
  onHome,
  onList,
}: {
  onExport?: () => void;
  onHome: () => void;
  onList: () => void;
}) {
  const [invite, setInvite] = useState<HTMLElement | null>(null);
  const [pending, setPending] = useState<Invitee[]>([]);
  const [share, setShare] = useState<HTMLElement | null>(null);
  const options = useRef<HTMLButtonElement>(null);
  const moving = useRef(false);
  return (
    <header className="sticky top-0 z-20 flex h-12 min-w-0 items-center justify-between gap-2 border-b bg-background px-3 sm:px-4">
      <Breadcrumb>
        <BreadcrumbList className="gap-1.5 sm:gap-2">
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <button
                type="button"
                aria-label="Home"
                className="flex items-center gap-1.5"
                onClick={onHome}
              >
                <House className="size-3.5" />
                <span className="hidden sm:inline">Home</span>
              </button>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator>/</BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <button
                type="button"
                aria-label="Bricklane"
                className="flex items-center gap-1.5"
                onClick={onList}
              >
                <LayoutDashboard className="size-3.5" />
                <span className="hidden sm:inline">Bricklane</span>
              </button>
            </BreadcrumbLink>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <div className="flex items-center gap-2">
        <Participants names={team} visible={3} />
        <Separator orientation="vertical" className="max-h-5" />
        <Button
          variant="outline"
          size="sm"
          aria-label="Invite team member"
          onClick={(event) => setInvite(event.currentTarget)}
        >
          <UserPlus />
          <span className="hidden sm:inline">Invite</span>
          {pending.length > 0 && (
            <Badge variant="secondary" size="xs">
              {pending.length}
            </Badge>
          )}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="More options" ref={options}>
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            onCloseAutoFocus={(event) => {
              if (moving.current) event.preventDefault();
              moving.current = false;
            }}
          >
            <DropdownMenuItem
              onSelect={() => {
                moving.current = true;
                setShare(options.current);
              }}
            >
              <Share2 />
              Share
            </DropdownMenuItem>
            <DropdownMenuItem disabled={!onExport} onSelect={onExport}>
              <Download />
              Export CSV
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {invite && (
        <TeamInvites
          anchor={invite}
          pending={pending}
          save={setPending}
          close={() => setInvite(null)}
        />
      )}
      {share && <DashboardLink anchor={share} name="modules" onClose={() => setShare(null)} />}
    </header>
  );
}

export function ModuleMetrics() {
  return (
    <section aria-label="Workspace metrics" className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {moduleMetrics.map((metric) => {
        const value = moduleTotal(metric);
        const currency = metric.title === "Revenue";
        return (
          <Card key={metric.title} className="min-w-0 gap-7 rounded-2xl">
            <CardHeader>
              <CardTitle className="text-sm">{metric.title}</CardTitle>
            </CardHeader>
            <CardContent className="grid min-w-0 grid-cols-2 items-center gap-1">
              <div>
                <p className="text-xs text-muted-foreground">{metric.description}</p>
                <strong className="block text-xl font-semibold tabular-nums">
                  {currency ? "$" + (value / 1000).toFixed(1) + "K" : value.toLocaleString("en-US")}
                </strong>
              </div>
              <MiniTrend
                label={metric.title + " over 28 days"}
                values={metric.values}
                color={metric.color}
                height={52}
                area
                tooltips
                keyboard
                format={(n) => (currency ? "$" : "") + n.toLocaleString("en-US")}
              />
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}
