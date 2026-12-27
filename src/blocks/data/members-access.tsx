import { useState } from "react";
import {
  Bell,
  CalendarPlus,
  Download,
  KeyRound,
  Search,
  Send,
  Trash2,
  UserPlus,
  Users,
  UserX,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import type { BlockProps } from "@/data/types";
import { downloadFile } from "@/lib/download";
import { ConfirmPeople } from "./members-controls";
import { usePeoplePanel } from "./members-state";
import { AccessFrame, AccessRow, InviteForm, RoleSelect } from "./members-access-parts";
import { AccessAlerts } from "./members-access-alerts";
import { initialDelivery } from "./members-access-alerts-model";
import {
  type AccessChange,
  type AccessList,
  type SeatRole,
  type GuestRole,
  accessTeam,
  accessCsv,
  accessDate,
  accountLimit,
  changeAccess,
  filterAccess,
  daysLeft,
  requiresSeat,
  usage,
} from "./members-access-model";
import "../reference.css";

type AccessPanel =
  | { kind: "invite" }
  | { kind: "remove"; id: string; section: keyof AccessList; name: string };
const sectionActions = { members: "Remove member", guests: "End access", invites: "Revoke invite" };
export default function TeamAccess(_props: BlockProps) {
  const [list, setList] = useState(accessTeam);
  const [tab, setTab] = useState("people");
  const [query, search] = useState("");
  const [delivery, setDelivery] = useState(initialDelivery);
  const { panel, show, controls, fallback } = usePeoplePanel<AccessPanel>();
  const { total, used, remaining, reserved } = usage(list);
  const filtered = filterAccess(list, query);
  const lapsed = filtered.invites.filter((row) => daysLeft(row) <= 0);
  function change(op: AccessChange): string {
    const result = changeAccess(list, op);
    if (!result.ok) {
      if (op.kind !== "invite") toast.error(result.error);
      return result.error;
    }
    setList(result.list);
    if (op.kind === "invite") {
      search("");
      setTab("people");
      controls.close();
    }
    if (op.kind === "resend" || op.kind === "invite") {
      toast.success(
        result.count +
          " local " +
          (result.count === 1 ? "invite " : "invites ") +
          (op.kind === "resend" ? "renewed." : "added."),
        { description: "No messages were sent." },
      );
    } else if (op.kind === "extend") toast.success("Guest access extended by 90 days.");
    else if (op.kind === "remove")
      toast.success(
        {
          members: "Member removed.",
          guests: "Guest access ended.",
          invites: "Invitation revoked.",
        }[op.section],
      );
    else toast.success("Role updated.");
    return "";
  }
  function csv(section: "members" | "guests") {
    return (
      <Button
        variant="outline"
        disabled={!filtered[section].length}
        onClick={() =>
          downloadFile(
            "team-" + section + ".csv",
            accessCsv(filtered, section),
            "text/csv;charset=utf-8",
          )
        }
      >
        <Download />
        Export CSV
      </Button>
    );
  }

  return (
    <main
      aria-label="Team access settings"
      className="reui-reference mx-auto w-full min-w-0 max-w-[76rem] bg-background px-4 py-3 text-sm text-foreground sm:px-8 sm:py-9"
    >
      <h1 className="sr-only">Team access settings</h1>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl leading-6 font-semibold tracking-tight">Team Access</h2>
          <p className="flex items-center gap-1.5 text-muted-foreground">
            Birch Studio
            <span className="size-1 rounded-full bg-muted-foreground/40" />
            {accountLimit} seats on the plan
          </p>
        </div>
        <Button ref={fallback} onClick={(event) => show({ kind: "invite" }, event.currentTarget)}>
          <UserPlus />
          Invite People
        </Button>
      </header>
      <Tabs value={tab} onValueChange={setTab} className="mt-5 min-w-0 gap-5">
        <div className="border-b">
          <TabsList variant="line" className="h-10 gap-5 p-0 [&_button:after]:bottom-[-1px]">
            <TabsTrigger value="people">
              <Users />
              People <span className="text-xs text-muted-foreground">{total}</span>
            </TabsTrigger>
            <TabsTrigger value="alerts">
              <Bell />
              Alerts
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="people" className="grid min-w-0 gap-4">
          <InputGroup className="w-full sm:max-w-72">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              aria-label="Search people"
              placeholder="Search name, email or company"
              value={query}
              onChange={(event) => search(event.currentTarget.value)}
            />
          </InputGroup>

          <AccessFrame
            title="Members"
            description={
              list.members.length +
              " members and " +
              reserved +
              " pending " +
              (reserved === 1 ? "invite" : "invites") +
              " hold seats"
            }
            empty={!filtered.members.length}
            tools={
              <>
                <div className="flex items-center gap-2.5">
                  <span className="text-xs text-muted-foreground">
                    {used} of {accountLimit} seats
                  </span>
                  <Progress
                    value={(used / accountLimit) * 100}
                    aria-label={
                      used + " of " + accountLimit + " seats used, " + reserved + " held by invites"
                    }
                    className="h-1.5 w-20 bg-background [&_[data-slot=progress-indicator]]:bg-warning"
                  />
                </div>
                {csv("members")}
              </>
            }
          >
            {filtered.members.map((row) => (
              <AccessRow
                key={row.id}
                name={row.name}
                email={row.email}
                noFactor={row.auth === "No 2FA"}
                info={
                  row.auth === "No 2FA" ? (
                    <Badge variant="warning-light">{row.auth}</Badge>
                  ) : (
                    <>
                      {row.auth === "Okta SSO" && <KeyRound className="size-3.5" />}
                      {row.auth}
                    </>
                  )
                }
                status={"Active " + row.activity + " ago"}
                role={
                  row.role === "Owner" ? (
                    <Badge variant="outline" className="text-foreground">
                      Owner
                    </Badge>
                  ) : (
                    <RoleSelect
                      role={row.role}
                      label={"Role for " + row.name}
                      change={(role) =>
                        change({ kind: "member", id: row.id, role: role as SeatRole })
                      }
                    />
                  )
                }
              >
                {row.role !== "Owner" && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={"Remove " + row.name}
                    onClick={(event) =>
                      show(
                        { kind: "remove", section: "members", id: row.id, name: row.name },
                        event.currentTarget,
                      )
                    }
                  >
                    <Trash2 />
                  </Button>
                )}
              </AccessRow>
            ))}
          </AccessFrame>

          <AccessFrame
            title="Guests"
            description="Outside partners, no seat, 90 days of access"
            empty={!filtered.guests.length}
            tools={csv("guests")}
          >
            {filtered.guests.map((row) => (
              <AccessRow
                key={row.id}
                name={row.name}
                email={row.email}
                info={row.company}
                status={
                  row.ends <= 0 ? (
                    <Badge variant="destructive-light">Expired</Badge>
                  ) : row.ends <= 7 ? (
                    <Badge variant="warning-light">Ends in {row.ends}d</Badge>
                  ) : (
                    "Until " + accessDate(row.ends)
                  )
                }
                role={
                  <RoleSelect
                    guest
                    role={row.role}
                    label={"Guest role for " + row.name}
                    change={(role) =>
                      change({ kind: "guest", id: row.id, role: role as GuestRole })
                    }
                  />
                }
              >
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={"Extend " + row.name + " by 90 days"}
                  onClick={() => change({ kind: "extend", id: row.id, days: 90 })}
                >
                  <CalendarPlus />
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={"End access for " + row.name}
                  onClick={(event) =>
                    show(
                      { kind: "remove", section: "guests", id: row.id, name: row.name },
                      event.currentTarget,
                    )
                  }
                >
                  <UserX />
                </Button>
              </AccessRow>
            ))}
          </AccessFrame>

          <AccessFrame
            title="Invites"
            description="Each lapses 7 days after it is sent"
            empty={!filtered.invites.length}
            tools={
              <Button
                variant="outline"
                disabled={!lapsed.length}
                onClick={() => change({ kind: "resend", ids: lapsed.map((row) => row.id) })}
              >
                <Send />
                Resend Lapsed
              </Button>
            }
          >
            {filtered.invites.map((row) => {
              const days = daysLeft(row);
              return (
                <AccessRow
                  key={row.id}
                  name={row.email}
                  sent={"Sent " + accessDate(row.sent) + " by " + row.sender}
                  info={requiresSeat(row) ? "Takes a seat" : "Guest invite"}
                  status={
                    days <= 0 ? (
                      <Badge variant="destructive-light">Lapsed</Badge>
                    ) : (
                      <Badge
                        variant={days <= 1 ? "warning-light" : "outline"}
                        className={days > 1 ? "text-foreground" : undefined}
                      >
                        {days} {days === 1 ? "day" : "days"} left
                      </Badge>
                    )
                  }
                  role={row.role}
                >
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={"Resend invite to " + row.email}
                    onClick={() => change({ kind: "resend", ids: [row.id] })}
                  >
                    <Send />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={"Revoke invite to " + row.email}
                    onClick={(event) =>
                      show(
                        { kind: "remove", section: "invites", id: row.id, name: row.email },
                        event.currentTarget,
                      )
                    }
                  >
                    <X />
                  </Button>
                </AccessRow>
              );
            })}
          </AccessFrame>
        </TabsContent>
        <TabsContent value="alerts" className="min-w-0">
          <AccessAlerts value={delivery} onChange={setDelivery} />
        </TabsContent>
      </Tabs>
      {panel?.kind === "invite" && (
        <InviteForm
          controls={controls}
          remaining={remaining}
          submit={(emails, role) => change({ kind: "invite", emails, role })}
        />
      )}
      {panel?.kind === "remove" && (
        <ConfirmPeople
          controls={controls}
          title={sectionActions[panel.section]}
          accept={sectionActions[panel.section]}
          description={
            sectionActions[panel.section] + " for " + panel.name + " in this demo workspace?"
          }
          onAccept={() => change(panel)}
        />
      )}
    </main>
  );
}
