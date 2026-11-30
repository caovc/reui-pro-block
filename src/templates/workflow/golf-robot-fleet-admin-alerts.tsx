import { useRef, useState } from "react";
import {
  AlarmClock,
  ArrowUpRight,
  Bot,
  Check,
  ChevronDown,
  CloudSun,
  Ellipsis,
  Flag,
  ShieldAlert,
  Users,
  Utensils,
  Wrench,
  X,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "./free/flowly-toggle-group";
import { GolfBeaconButton } from "./golf-robot-fleet-context";
import { dispatchGolfRanger, golfNowMinute, golfTime } from "./golf-robot-fleet-model";
import {
  assignGolfAlert,
  changeGolfAlert,
  readGolfAlertSummary,
  type GolfAlert,
} from "./golf-robot-fleet-admin-model";
import {
  GolfAdminButton,
  GolfAdminDialog,
  GolfAdminFrame,
  GolfAdminPanel,
  GolfAdminPerson,
  type GolfAdminRuntime,
} from "./golf-robot-fleet-admin-ui";

const categories = ["All", "Course", "Weather", "Robots", "Service", "Members"] as const;
const icons = { Course: Flag, Weather: CloudSun, Robots: Bot, Service: Utensils, Members: Users };
function AssignButton({ runtime, alert }: { runtime: GolfAdminRuntime; alert: GolfAlert }) {
  const [open, setOpen] = useState(false);
  const staff = runtime.admin.staff.find((person) => person.id === alert.assigneeId);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <GolfAdminButton
          className="golf-admin-assign"
          aria-label={`${staff ? "Reassign" : "Assign"} ${alert.title}`}
        >
          <span className="golf-admin-staff-dot" data-assigned={!!staff} />
          {staff?.name ?? "Assign"}
          <ChevronDown />
        </GolfAdminButton>
      </PopoverTrigger>
      <PopoverContent className="golf-popup golf-admin-assignment" align="start">
        <Command>
          <CommandInput placeholder="Find staff on duty" />
          <CommandList>
            <CommandEmpty>No staff match</CommandEmpty>
            <CommandGroup heading="Assign to someone on duty">
              {runtime.admin.staff
                .filter((person) => person.active)
                .map((person) => (
                  <CommandItem
                    key={person.id}
                    value={`${person.name} ${person.role}`}
                    onSelect={() => {
                      if (runtime.run(() => assignGolfAlert(runtime.book, alert.id, person.id)))
                        setOpen(false);
                    }}
                  >
                    <GolfAdminPerson name={person.name} note={person.role} />
                    {person.id === alert.assigneeId && <Check />}
                  </CommandItem>
                ))}
              {staff && (
                <CommandItem
                  onSelect={() => {
                    if (runtime.run(() => assignGolfAlert(runtime.book, alert.id, null)))
                      setOpen(false);
                  }}
                >
                  <X />
                  Clear assignment
                </CommandItem>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export function GolfAdminAlerts(runtime: GolfAdminRuntime) {
  const { book, admin, run, clearError, href } = runtime;
  const [tab, setTab] = useState("Open");
  const [category, setCategory] = useState("All");
  const [resolving, setResolving] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const opener = useRef<HTMLElement | null>(null);
  const triggers = useRef(new Map<string, HTMLButtonElement>());
  const summary = readGolfAlertSummary(book);
  const queue = admin.alerts.filter(
    (alert) => alert.status === tab && (category === "All" || alert.category === category),
  );
  const awake = queue.filter(
    (alert) => alert.snoozedUntil === null || alert.snoozedUntil <= golfNowMinute,
  );
  const snoozed = queue.filter(
    (alert) => alert.snoozedUntil !== null && alert.snoozedUntil > golfNowMinute,
  );
  const unassigned = admin.alerts.filter(
    (alert) =>
      alert.status === "Open" &&
      alert.assigneeId === null &&
      (alert.snoozedUntil === null || alert.snoozedUntil <= golfNowMinute),
  );
  const resolvingAlert = admin.alerts.find((alert) => alert.id === resolving);
  const beginResolve = (alert: GolfAlert, element: HTMLElement | null) => {
    clearError();
    opener.current = element;
    setReason("");
    setResolving(alert.id);
  };
  function sendTechnician(alert: GolfAlert) {
    const technician = admin.staff.find(
      (person) => person.active && person.role === "Robot technicians",
    );
    if (!technician)
      throw new Error("No technician is on duty. Assign the alert to a duty manager.");
    const assigned = assignGolfAlert(
      { ...book, admin, technicianSent: true },
      alert.id,
      technician.id,
    );
    const acknowledged = changeGolfAlert(assigned.book, alert.id, "acknowledge");
    return { book: acknowledged.book, notice: `${technician.name} assigned to inspect the robot.` };
  }
  function row(alert: GolfAlert) {
    const Icon = icons[alert.category];
    const person = admin.staff.find((staff) => staff.id === alert.assigneeId);
    const isSnoozed = alert.snoozedUntil !== null && alert.snoozedUntil > golfNowMinute;
    return (
      <article
        className="golf-admin-alert-row"
        data-golf-alert={alert.id}
        key={alert.id}
        data-severity={alert.severity}
        data-snoozed={isSnoozed}
      >
        <span className="golf-admin-alert-icon">
          <Icon />
        </span>
        <div className="golf-admin-alert-copy">
          <h3>{alert.title}</h3>
          <p>{alert.description}</p>
          <small className="golf-admin-alert-mobile-location">
            {alert.location} · {Math.max(0, golfNowMinute - alert.minute)} min ago
            {alert.status === "Resolved" &&
              ` · Resolved ${golfTime(alert.resolvedMinute ?? alert.minute)}`}
          </small>
          {alert.status === "Resolved" && (
            <p className="golf-admin-resolution">
              <Check />
              {alert.resolution}
            </p>
          )}
        </div>
        <div className="golf-admin-alert-time">
          <Badge
            variant={
              alert.severity === "Critical"
                ? "destructive-light"
                : alert.severity === "Warning"
                  ? "warning-light"
                  : "secondary"
            }
          >
            {alert.severity === "Critical" && <ShieldAlert />}
            {alert.severity}
          </Badge>
          <small>
            <AlarmClock />
            {golfTime(alert.minute)}{" "}
            <span>{Math.max(0, golfNowMinute - alert.minute)} min ago</span>
          </small>
        </div>
        <div className="golf-admin-alert-assignee">
          <AssignButton runtime={runtime} alert={alert} />
          <small>
            {isSnoozed
              ? `Back at ${golfTime(alert.snoozedUntil!)}`
              : (person?.role ?? "No one yet")}
          </small>
        </div>
        <div className="golf-admin-alert-actions">
          {isSnoozed ? (
            <GolfAdminButton
              onClick={() => run(() => changeGolfAlert(book, alert.id, "bring-back"))}
            >
              <AlarmClock />
              Bring back
            </GolfAdminButton>
          ) : alert.status === "Open" ? (
            <GolfAdminButton
              onClick={() => run(() => changeGolfAlert(book, alert.id, "acknowledge"))}
            >
              <Check />
              Acknowledge
            </GolfAdminButton>
          ) : alert.status === "Acknowledged" ? (
            <GolfAdminButton onClick={(e) => beginResolve(alert, e.currentTarget)}>
              <Check />
              Resolve
            </GolfAdminButton>
          ) : (
            <span className="golf-admin-muted">
              Resolved {golfTime(alert.resolvedMinute ?? alert.minute)}
            </span>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <GolfAdminButton
                ref={(node) => {
                  if (node) triggers.current.set(alert.id, node);
                  else triggers.current.delete(alert.id);
                }}
                size="icon-xs"
                aria-label={`Actions for ${alert.title}`}
              >
                <Ellipsis />
              </GolfAdminButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="golf-popup golf-admin-menu" align="end">
              {alert.status === "Open" && (
                <DropdownMenuItem
                  onSelect={() => run(() => changeGolfAlert(book, alert.id, "acknowledge"))}
                >
                  Acknowledge
                </DropdownMenuItem>
              )}
              {alert.status !== "Resolved" && (
                <DropdownMenuItem
                  onSelect={() => beginResolve(alert, triggers.current.get(alert.id) ?? null)}
                >
                  Resolve
                </DropdownMenuItem>
              )}
              {alert.status === "Open" && (
                <DropdownMenuItem
                  onSelect={() =>
                    run(() => changeGolfAlert(book, alert.id, isSnoozed ? "bring-back" : "snooze"))
                  }
                >
                  {isSnoozed ? "Bring back" : "Snooze for 30 minutes"}
                </DropdownMenuItem>
              )}
              {alert.status === "Resolved" && (
                <DropdownMenuItem
                  onSelect={() => run(() => changeGolfAlert(book, alert.id, "reopen"))}
                >
                  Reopen
                </DropdownMenuItem>
              )}
              {alert.holeId && alert.category === "Course" && (
                <DropdownMenuItem
                  onSelect={() =>
                    run(() => {
                      const next = dispatchGolfRanger({ ...book, admin }, alert.holeId!);
                      return {
                        book: next,
                        notice: `Ranger dispatched to hole ${alert.holeId}.`,
                      };
                    })
                  }
                >
                  Send a ranger
                </DropdownMenuItem>
              )}
              {alert.robotId && alert.severity === "Critical" && (
                <DropdownMenuItem onSelect={() => run(() => sendTechnician(alert))}>
                  <Wrench />
                  Send a technician
                </DropdownMenuItem>
              )}
              {alert.robotId && (
                <DropdownMenuItem asChild>
                  <a href={href("/robots")}>
                    Review robot <ArrowUpRight />
                  </a>
                </DropdownMenuItem>
              )}
              {alert.requestId && (
                <DropdownMenuItem asChild>
                  <a href={href("/requests")}>
                    Review request <ArrowUpRight />
                  </a>
                </DropdownMenuItem>
              )}
              {alert.memberId && (
                <DropdownMenuItem asChild>
                  <a href={href(`/members/${alert.memberId}`)}>
                    Review member <ArrowUpRight />
                  </a>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </article>
    );
  }
  return (
    <GolfAdminFrame
      title="Alerts"
      summary={`${summary.open} open, ${summary.critical} critical · ${summary.acknowledged} acknowledged · ${summary.resolved} resolved today`}
      tabs={["Open", "Acknowledged", "Resolved"]}
      tab={tab}
      onTabChange={(value) => {
        setTab(value);
        setCategory("All");
      }}
    >
      <div className="golf-admin-columns">
        <div className="golf-admin-primary-scroll">
          <GolfAdminPanel
            title={tab === "Resolved" ? "Resolved today" : `${tab} alerts`}
            actions={
              <ToggleGroup
                value={[category]}
                onValueChange={(value) => value[0] && setCategory(value[0])}
                className="golf-admin-filter"
              >
                {categories.map((name) => (
                  <ToggleGroupItem key={name} value={name}>
                    {name}
                    {name !== "All" && (
                      <span>
                        {
                          admin.alerts.filter(
                            (alert) => alert.status === tab && alert.category === name,
                          ).length
                        }
                      </span>
                    )}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            }
            footer={
              <>
                {queue.length} in this view ·{" "}
                {queue.filter((alert) => alert.assigneeId === null).length} with no one on them
                {tab === "Open" && ` · ${snoozed.length} snoozed`}
              </>
            }
          >
            <div className="golf-admin-alerts">
              {awake.map(row)}
              {snoozed.length > 0 && (
                <>
                  <h3 className="golf-admin-snoozed-label">
                    <AlarmClock />
                    Snoozed
                  </h3>
                  {snoozed.map(row)}
                </>
              )}
              {!queue.length && (
                <div className="golf-admin-empty">
                  <Check />
                  <h3>No {tab.toLowerCase()} alerts</h3>
                  <p>
                    {category === "All"
                      ? "The queue is clear."
                      : `There are no ${category.toLowerCase()} alerts in this view.`}
                  </p>
                </div>
              )}
            </div>
          </GolfAdminPanel>
        </div>
        <aside className="golf-admin-side">
          <GolfAdminPanel
            title="Right now"
            actions={<span className="golf-admin-muted">{golfTime(golfNowMinute)}</span>}
          >
            <div className="golf-admin-metrics">
              <div>
                <span>Open</span>
                <strong data-golf-open-alerts>{summary.activeOpen}</strong>
                <small>
                  + {summary.snoozed} snoozed · {summary.critical} critical
                </small>
              </div>
              <div>
                <span>Oldest open</span>
                <strong>
                  {summary.oldest}
                  <small> min</small>
                </strong>
                <small>From the active queue</small>
              </div>
              <div>
                <span>Time to acknowledge</span>
                <strong>
                  {summary.meanAcknowledgement === null
                    ? "—"
                    : summary.meanAcknowledgement.toFixed(1)}
                  <small> min</small>
                </strong>
                <small>Mean from recorded acknowledgements</small>
              </div>
              <div>
                <span>Unassigned</span>
                <strong>{summary.unassigned}</strong>
                <small>Need a duty team member</small>
              </div>
            </div>
          </GolfAdminPanel>
          <GolfAdminPanel
            title="Nobody on it"
            actions={<span className="golf-admin-muted">{unassigned.length} to hand out</span>}
          >
            <div className="golf-admin-unassigned">
              {unassigned.map((alert) => (
                <div key={alert.id}>
                  <div>
                    <strong title={alert.title}>{alert.title}</strong>
                    <small>
                      {alert.severity} · {alert.location}
                    </small>
                  </div>
                  <AssignButton runtime={runtime} alert={alert} />
                </div>
              ))}
              {!unassigned.length && (
                <p className="golf-admin-muted">Every open alert has someone on it.</p>
              )}
            </div>
          </GolfAdminPanel>
          <GolfBeaconButton />
        </aside>
      </div>
      {resolvingAlert && (
        <GolfAdminDialog
          title="Resolve alert"
          description={resolvingAlert.title}
          open
          onClose={() => setResolving(null)}
          opener={opener}
          error={runtime.error}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (run(() => changeGolfAlert(book, resolvingAlert.id, "resolve", reason))) {
                // The source row is removed by the same commit. Choose its surviving tab before
                // the native Dialog closes; the old row can still be connected during cleanup.
                opener.current = document.querySelector<HTMLElement>(
                  '.golf-admin [role="tab"][aria-selected="true"]',
                );
                setResolving(null);
              }
            }}
          >
            <label className="golf-admin-field">
              How it was handled
              <Textarea
                value={reason}
                required
                maxLength={500}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <p className="golf-admin-muted">
              The resolution records the team's response. Review the linked robot or request for any
              further operational changes.
            </p>
            <footer>
              <GolfAdminButton type="button" variant="outline" onClick={() => setResolving(null)}>
                Cancel
              </GolfAdminButton>
              <GolfAdminButton
                className="golf-admin-accent"
                type="submit"
                disabled={!reason.trim()}
              >
                Resolve alert
              </GolfAdminButton>
            </footer>
          </form>
        </GolfAdminDialog>
      )}
    </GolfAdminFrame>
  );
}
