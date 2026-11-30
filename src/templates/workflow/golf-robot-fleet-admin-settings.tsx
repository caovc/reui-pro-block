import { useRef, useState, type ReactNode } from "react";
import {
  Building2,
  Clock,
  Ellipsis,
  Globe,
  Mail,
  MapPin,
  Pencil,
  type LucideIcon,
  Phone,
  Plus,
  Settings2,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { GolfBeaconButton } from "./golf-robot-fleet-context";
import { golfAsOf, golfNowMinute, golfTime } from "./golf-robot-fleet-model";
import {
  golfMoney,
  golfStaffRoles,
  saveGolfClubProfile,
  saveGolfCourseSetup,
  saveGolfHours,
  saveGolfIntegration,
  saveGolfNotification,
  saveGolfServicePoint,
  saveGolfStaff,
  toggleGolfServicePoint,
  type GolfAdminStaff,
  type GolfClubProfile,
} from "./golf-robot-fleet-admin-model";
import {
  GolfAdminButton,
  GolfAdminDialog,
  GolfAdminFrame,
  GolfAdminNumber,
  GolfAdminPanel,
  GolfAdminPerson,
  GolfAdminSelect,
  GolfAdminTime,
  type GolfAdminRuntime,
} from "./golf-robot-fleet-admin-ui";

type Edit =
  | { kind: "profile" | "course" }
  | { kind: "hours" | "point" | "integration"; id: string }
  | { kind: "staff"; id: string; fresh?: boolean };

function SettingsEditor({
  runtime,
  edit,
  onClose,
  opener,
}: {
  runtime: GolfAdminRuntime;
  edit: Edit;
  onClose: () => void;
  opener: React.RefObject<HTMLElement | null>;
}) {
  const { admin, book, run, error } = runtime;
  const [profile, setProfile] = useState(admin.profile);
  const [course, setCourse] = useState(admin.course);
  const [hours, setHours] = useState(
    admin.hours.find((row) => "id" in edit && row.id === edit.id) ?? admin.hours[0],
  );
  const [point, setPoint] = useState(
    admin.servicePoints.find((row) => "id" in edit && row.id === edit.id) ?? admin.servicePoints[0],
  );
  const [integration, setIntegration] = useState(
    admin.integrations.find((row) => "id" in edit && row.id === edit.id) ?? admin.integrations[0],
  );
  const [staff, setStaff] = useState<GolfAdminStaff>(
    edit.kind === "staff" && edit.fresh
      ? { id: edit.id, name: "", email: "", role: "Front desk", active: true }
      : (admin.staff.find((row) => "id" in edit && row.id === edit.id) ?? admin.staff[0]),
  );
  const title =
    edit.kind === "profile"
      ? "Edit club profile"
      : edit.kind === "course"
        ? "Edit course setup"
        : edit.kind === "hours"
          ? `${hours.name} hours`
          : edit.kind === "point"
            ? point.name
            : edit.kind === "integration"
              ? integration.name
              : edit.kind === "staff" && edit.fresh
                ? "Add staff"
                : staff.name;
  const description =
    edit.kind === "course"
      ? `The ${book.holes.length} holes and par ${book.holes.reduce((sum, hole) => sum + hole.par, 0)} come from the layout. Changes apply to future tee-sheet templates; existing bookings keep their times.`
      : edit.kind === "integration"
        ? "Save this club's local configuration. No external connection is made by this preview."
        : edit.kind === "staff"
          ? "Maintain the duty team used for alert assignments."
          : "These club details are kept in the same local workspace.";
  function submit() {
    return edit.kind === "profile"
      ? saveGolfClubProfile(book, profile)
      : edit.kind === "course"
        ? saveGolfCourseSetup(book, course)
        : edit.kind === "hours"
          ? saveGolfHours(book, hours)
          : edit.kind === "point"
            ? saveGolfServicePoint(book, point)
            : edit.kind === "integration"
              ? saveGolfIntegration(book, integration)
              : saveGolfStaff(book, staff);
  }
  return (
    <GolfAdminDialog
      title={title}
      description={description}
      open
      opener={opener}
      onClose={onClose}
      error={error}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (run(submit)) onClose();
        }}
      >
        {edit.kind === "profile" ? (
          <>
            {(
              [
                ["name", "Club name"],
                ["address", "Address"],
                ["phone", "Phone"],
                ["email", "Email"],
                ["website", "Website"],
              ] as const
            ).map(([key, label]) => (
              <label className="golf-admin-field" key={key}>
                {label}
                <Input
                  type={key === "email" ? "email" : key === "phone" ? "tel" : "text"}
                  value={profile[key]}
                  required
                  onChange={(e) => setProfile({ ...profile, [key]: e.target.value })}
                />
              </label>
            ))}
            <GolfAdminSelect
              label="Time zone"
              value={profile.timeZone}
              onChange={(value) =>
                setProfile({ ...profile, timeZone: value as GolfClubProfile["timeZone"] })
              }
              options={[
                { value: "America/New_York", label: "Eastern Time" },
                { value: "America/Chicago", label: "Central Time" },
                { value: "America/Denver", label: "Mountain Time" },
                { value: "America/Los_Angeles", label: "Pacific Time" },
              ]}
            />
          </>
        ) : edit.kind === "course" ? (
          <>
            <GolfAdminSelect
              label="Tee interval"
              value={String(course.teeInterval)}
              options={[7, 8, 9, 10].map((value) => ({
                value: String(value),
                label: `${value} min`,
              }))}
              onChange={(value) => setCourse({ ...course, teeInterval: Number(value) })}
            />
            <div className="golf-admin-form-grid">
              <GolfAdminTime
                label="First tee time"
                value={course.firstTee}
                onChange={(value) => setCourse({ ...course, firstTee: value })}
              />
              <GolfAdminTime
                label="Last tee time"
                value={course.lastTee}
                onChange={(value) => setCourse({ ...course, lastTee: value })}
              />
              <GolfAdminNumber
                label="Guest green fee, USD"
                min={0}
                max={10000}
                step={0.01}
                value={course.guestFeeCents / 100}
                onValueChange={(value) =>
                  setCourse({ ...course, guestFeeCents: Math.round(value * 100) })
                }
              />
              <GolfAdminNumber
                label="Cart fee per player, USD"
                min={0}
                max={10000}
                step={0.01}
                value={course.cartFeeCents / 100}
                onValueChange={(value) =>
                  setCourse({ ...course, cartFeeCents: Math.round(value * 100) })
                }
              />
              <GolfAdminTime
                label="Twilight from"
                value={course.twilightMinute}
                onChange={(value) => setCourse({ ...course, twilightMinute: value })}
              />
              <GolfAdminNumber
                label="Twilight green fee, USD"
                min={0}
                max={10000}
                step={0.01}
                value={course.twilightFeeCents / 100}
                onValueChange={(value) =>
                  setCourse({ ...course, twilightFeeCents: Math.round(value * 100) })
                }
              />
            </div>
            <p className="golf-admin-muted">
              {Math.max(0, Math.floor((course.lastTee - course.firstTee) / course.teeInterval) + 1)}{" "}
              tee times per future day
            </p>
          </>
        ) : edit.kind === "hours" ? (
          <>
            <div className="golf-admin-form-grid">
              {(
                [
                  ["weekdayOpen", "Weekdays, opens"],
                  ["weekdayClose", "Weekdays, closes"],
                  ["weekendOpen", "Weekends, opens"],
                  ["weekendClose", "Weekends, closes"],
                ] as const
              ).map(([key, label]) => (
                <GolfAdminTime
                  key={key}
                  label={label}
                  value={hours[key]}
                  onChange={(value) => setHours({ ...hours, [key]: value })}
                />
              ))}
            </div>
            <label className="golf-admin-field">
              Note for members
              <Input
                value={hours.note}
                maxLength={200}
                onChange={(e) => setHours({ ...hours, note: e.target.value })}
              />
            </label>
          </>
        ) : edit.kind === "point" ? (
          <>
            <div className="golf-admin-form-grid">
              <GolfAdminTime
                label="Opens"
                value={point.open}
                onChange={(value) => setPoint({ ...point, open: value })}
              />
              <GolfAdminTime
                label="Closes"
                value={point.close}
                onChange={(value) => setPoint({ ...point, close: value })}
              />
              <GolfAdminNumber
                label="Orders at once"
                min={1}
                max={30}
                value={point.capacity}
                onValueChange={(value) => setPoint({ ...point, capacity: value })}
              />
              <GolfAdminNumber
                label="Prep target, minutes"
                min={1}
                max={60}
                value={point.targetMinutes}
                onValueChange={(value) => setPoint({ ...point, targetMinutes: value })}
              />
            </div>
            <label className="golf-admin-switch">
              Taking orders
              <Switch
                checked={point.accepting}
                onCheckedChange={(value) => setPoint({ ...point, accepting: value })}
              />
            </label>
            <h3>Assigned service robots</h3>
            {book.robots
              .filter((robot) => robot.group === "Service")
              .map((robot) => (
                <label className="golf-admin-switch" key={robot.id}>
                  {robot.name} · {robot.kind}
                  <Switch
                    checked={point.robotIds.includes(robot.id)}
                    onCheckedChange={(value) =>
                      setPoint({
                        ...point,
                        robotIds: value
                          ? [...point.robotIds, robot.id]
                          : point.robotIds.filter((id) => id !== robot.id),
                      })
                    }
                  />
                </label>
              ))}
          </>
        ) : edit.kind === "integration" ? (
          <>
            <p>{integration.description}</p>
            <label className="golf-admin-field">
              HTTPS endpoint
              <Input
                value={integration.endpoint}
                type="url"
                required={integration.configured}
                placeholder="https://service.example.com/club"
                onChange={(e) => setIntegration({ ...integration, endpoint: e.target.value })}
              />
            </label>
            <label className="golf-admin-switch">
              Configured locally
              <Switch
                checked={integration.configured}
                onCheckedChange={(value) => setIntegration({ ...integration, configured: value })}
              />
            </label>
          </>
        ) : (
          <>
            <label className="golf-admin-field">
              Staff name
              <Input
                value={staff.name}
                required
                maxLength={80}
                onChange={(e) => setStaff({ ...staff, name: e.target.value })}
              />
            </label>
            <label className="golf-admin-field">
              Email
              <Input
                value={staff.email}
                type="email"
                required
                onChange={(e) => setStaff({ ...staff, email: e.target.value })}
              />
            </label>
            <GolfAdminSelect
              label="Club role"
              value={staff.role}
              options={golfStaffRoles.map((value) => ({ value, label: value }))}
              onChange={(value) => setStaff({ ...staff, role: value as GolfAdminStaff["role"] })}
            />
            <label className="golf-admin-switch">
              On duty
              <Switch
                checked={staff.active}
                onCheckedChange={(value) => setStaff({ ...staff, active: value })}
              />
            </label>
          </>
        )}
        <footer>
          <GolfAdminButton type="button" variant="outline" onClick={onClose}>
            Cancel
          </GolfAdminButton>
          <GolfAdminButton type="submit" className="golf-admin-accent">
            {edit.kind === "profile"
              ? "Save profile"
              : edit.kind === "course"
                ? "Save setup"
                : edit.kind === "hours"
                  ? "Save hours"
                  : edit.kind === "point"
                    ? "Save service point"
                    : edit.kind === "staff"
                      ? "Save staff"
                      : "Save configuration"}
          </GolfAdminButton>
        </footer>
      </form>
    </GolfAdminDialog>
  );
}

export function GolfAdminSettings(runtime: GolfAdminRuntime) {
  const { book, admin, run, clearError } = runtime;
  const [tab, setTab] = useState("Club");
  const [edit, setEdit] = useState<Edit | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  function open(value: Edit, element: HTMLElement) {
    clearError();
    opener.current = element;
    setEdit(value);
  }
  const onDuty = admin.staff.filter((staff) => staff.active);
  const enabled = admin.notifications.filter((rule) => rule.enabled);
  const par = book.holes.reduce((sum, hole) => sum + hole.par, 0);
  const teeCount =
    Math.floor((admin.course.lastTee - admin.course.firstTee) / admin.course.teeInterval) + 1;
  const todayWeekend = [0, 6].includes(new Date(golfAsOf.slice(0, 10) + "T12:00:00Z").getUTCDay());
  const profileRows: [LucideIcon, string, ReactNode][] = [
    [Building2, "Club", admin.profile.name],
    [MapPin, "Address", admin.profile.address],
    [Phone, "Phone", admin.profile.phone],
    [Mail, "Email", admin.profile.email],
    [Globe, "Website", admin.profile.website],
    [Clock, "Time zone", admin.profile.timeZone.replace("America/", "").replaceAll("_", " ")],
    [ShieldCheck, "Founded", admin.profile.founded],
  ];
  return (
    <GolfAdminFrame
      title="Settings"
      summary={`${admin.profile.name} · ${admin.staff.length} staff · ${admin.integrations.filter((row) => row.configured).length} of ${admin.integrations.length} services configured · ${enabled.length} of ${admin.notifications.length} notifications on`}
      tabs={["Club", "Team", "Integrations", "Notifications"]}
      tab={tab}
      onTabChange={setTab}
    >
      <div className="golf-admin-columns">
        <div className="golf-admin-primary-scroll golf-admin-settings-main">
          {tab === "Club" ? (
            <>
              <GolfAdminPanel
                title="Club profile"
                actions={
                  <GolfAdminButton
                    aria-label="Edit club profile"
                    onClick={(e) => open({ kind: "profile" }, e.currentTarget)}
                  >
                    <Pencil />
                    Edit
                  </GolfAdminButton>
                }
                footer="Shown in the member app and on statements"
              >
                <dl className="golf-admin-profile">
                  {profileRows.map(([Icon, label, value]) => (
                    <div key={String(label)}>
                      <dt>
                        <Icon />
                        {String(label)}
                      </dt>
                      <dd title={String(value)}>{String(value)}</dd>
                    </div>
                  ))}
                </dl>
              </GolfAdminPanel>
              <GolfAdminPanel
                title="Course setup"
                actions={
                  <GolfAdminButton
                    aria-label="Edit course setup"
                    onClick={(e) => open({ kind: "course" }, e.currentTarget)}
                  >
                    <Pencil />
                    Edit
                  </GolfAdminButton>
                }
                footer={
                  <>
                    Twilight from {golfTime(admin.course.twilightMinute)}, guests pay{" "}
                    {golfMoney(admin.course.twilightFeeCents)}
                  </>
                }
              >
                <div className="golf-admin-course-facts">
                  {[
                    ["Holes", book.holes.length],
                    ["Par", par],
                    ["Tee interval", `${admin.course.teeInterval} min`],
                    ["Tee times", `${teeCount} a day`],
                    ["First tee", golfTime(admin.course.firstTee)],
                    ["Last tee time", golfTime(admin.course.lastTee)],
                    ["Guest green fee", golfMoney(admin.course.guestFeeCents)],
                    ["Cart fee", golfMoney(admin.course.cartFeeCents) + " each"],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
              </GolfAdminPanel>
              <GolfAdminPanel
                title="Opening hours"
                actions={
                  <span className="golf-admin-muted">
                    {todayWeekend ? "Weekend" : "Weekday"} hours today
                  </span>
                }
                footer="Sunset planning · 5:31 PM"
              >
                <div className="golf-admin-hours">
                  {admin.hours.map((hours) => {
                    const from = todayWeekend ? hours.weekendOpen : hours.weekdayOpen,
                      to = todayWeekend ? hours.weekendClose : hours.weekdayClose;
                    return (
                      <article key={hours.id}>
                        <header>
                          <strong>{hours.name}</strong>
                          <GolfAdminButton
                            size="icon-xs"
                            aria-label={`Edit ${hours.name.toLowerCase()} hours`}
                            onClick={(e) => open({ kind: "hours", id: hours.id }, e.currentTarget)}
                          >
                            <Pencil />
                          </GolfAdminButton>
                        </header>
                        <Badge
                          variant={
                            golfNowMinute >= from && golfNowMinute < to
                              ? "success-light"
                              : "secondary"
                          }
                        >
                          {golfNowMinute >= from && golfNowMinute < to
                            ? `Open until ${golfTime(to)}`
                            : `Closed · Opens ${golfTime(from)}`}
                        </Badge>
                        <dl>
                          <div>
                            <dt>Weekdays</dt>
                            <dd>
                              {golfTime(hours.weekdayOpen)} to {golfTime(hours.weekdayClose)}
                            </dd>
                          </div>
                          <div>
                            <dt>Weekends</dt>
                            <dd>
                              {golfTime(hours.weekendOpen)} to {golfTime(hours.weekendClose)}
                            </dd>
                          </div>
                        </dl>
                        <p>{hours.note}</p>
                      </article>
                    );
                  })}
                </div>
              </GolfAdminPanel>
              <GolfAdminPanel
                title="Service points"
                footer={
                  <>
                    {admin.servicePoints.reduce((sum, point) => sum + point.robotIds.length, 0)}{" "}
                    robot assignments · {book.requests.length} requests recorded
                  </>
                }
              >
                <div className="golf-admin-service-points">
                  {admin.servicePoints.map((point) => (
                    <article key={point.id}>
                      <div>
                        <strong>{point.name}</strong>
                        <small>
                          {golfTime(point.open)} to {golfTime(point.close)}
                        </small>
                      </div>
                      <dl>
                        <div>
                          <dt>Robots assigned</dt>
                          <dd>{point.robotIds.length}</dd>
                        </div>
                        <div>
                          <dt>Orders at once</dt>
                          <dd>{point.capacity}</dd>
                        </div>
                        <div>
                          <dt>Prep, target {point.targetMinutes}</dt>
                          <dd
                            className={
                              point.prepMinutes > point.targetMinutes ? "golf-admin-warning" : ""
                            }
                          >
                            {point.prepMinutes} min
                          </dd>
                        </div>
                        <div>
                          <dt>Requests today</dt>
                          <dd>
                            {
                              book.requests.filter((request) => request.source === point.name)
                                .length
                            }
                          </dd>
                        </div>
                      </dl>
                      <Badge variant={point.accepting ? "success-light" : "secondary"}>
                        {point.accepting ? "Taking orders" : "Paused"}
                      </Badge>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <GolfAdminButton aria-label={`Actions for ${point.name}`} size="icon-xs">
                            <Ellipsis />
                          </GolfAdminButton>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="golf-popup">
                          <DropdownMenuItem
                            onSelect={() => {
                              const button = document.querySelector<HTMLButtonElement>(
                                `[data-golf-admin="settings"] button[aria-label="Actions for ${point.name}"]`,
                              );
                              if (button) open({ kind: "point", id: point.id }, button);
                            }}
                          >
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() => run(() => toggleGolfServicePoint(book, point.id))}
                          >
                            {point.accepting ? "Pause orders" : "Resume orders"}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </article>
                  ))}
                </div>
              </GolfAdminPanel>
            </>
          ) : tab === "Team" ? (
            <>
              {golfStaffRoles.map((role) => {
                const staff = admin.staff.filter((row) => row.role === role);
                return (
                  <GolfAdminPanel
                    key={role}
                    title={role}
                    actions={
                      <span className="golf-admin-muted">
                        {staff.filter((row) => row.active).length} of {staff.length} on duty
                      </span>
                    }
                  >
                    <div className="golf-admin-team">
                      {staff.map((person) => (
                        <GolfAdminButton
                          variant="ghost"
                          key={person.id}
                          onClick={(e) => open({ kind: "staff", id: person.id }, e.currentTarget)}
                        >
                          <GolfAdminPerson name={person.name} note={person.role} />
                          <span>{person.active ? "On duty" : "Off"}</span>
                          <Badge variant={person.active ? "success-light" : "secondary"}>
                            {person.active ? "On duty" : "Off"}
                          </Badge>
                          <Pencil />
                        </GolfAdminButton>
                      ))}
                    </div>
                  </GolfAdminPanel>
                );
              })}
              <GolfAdminButton
                onClick={(e) =>
                  open({ kind: "staff", id: crypto.randomUUID(), fresh: true }, e.currentTarget)
                }
              >
                <Plus />
                Add staff
              </GolfAdminButton>
            </>
          ) : tab === "Integrations" ? (
            <div className="golf-admin-integrations">
              {admin.integrations.map((integration) => (
                <GolfAdminPanel
                  key={integration.id}
                  title={integration.name}
                  actions={
                    <Badge variant={integration.configured ? "success-light" : "secondary"}>
                      {integration.configured ? "Configured" : "Not configured"}
                    </Badge>
                  }
                >
                  <p>{integration.description}</p>
                  <small className="golf-admin-muted">{integration.category}</small>
                  <footer>
                    <span>
                      {integration.configured
                        ? "Local connection profile saved"
                        : "Ready to configure"}
                    </span>
                    <GolfAdminButton
                      aria-label={`Settings for ${integration.name}`}
                      onClick={(e) =>
                        open({ kind: "integration", id: integration.id }, e.currentTarget)
                      }
                    >
                      <Settings2 />
                      {integration.configured ? "Settings" : "Connect"}
                    </GolfAdminButton>
                  </footer>
                </GolfAdminPanel>
              ))}
            </div>
          ) : (
            <GolfAdminPanel
              title="Who is told about what"
              footer={`${enabled.length} of ${admin.notifications.length} rules on · ${enabled.filter((rule) => rule.sms).length} also go by SMS`}
            >
              <div className="golf-admin-notifications">
                {admin.notifications.map((rule) => (
                  <article key={rule.id}>
                    <div>
                      <strong>{rule.name}</strong>
                      <p>{rule.description}</p>
                      <label className="golf-admin-switch">
                        <span>Rule enabled</span>
                        <Switch
                          aria-label={`Enable ${rule.name}`}
                          checked={rule.enabled}
                          onCheckedChange={(value) =>
                            run(() => saveGolfNotification(book, { ...rule, enabled: value }))
                          }
                        />
                      </label>
                    </div>
                    <div>
                      <p>{rule.roles.join(", ")}</p>
                      <small>
                        {
                          admin.staff.filter(
                            (person) => person.active && rule.roles.includes(person.role),
                          ).length
                        }{" "}
                        people on duty
                      </small>
                    </div>
                    <ToggleGroup
                      type="multiple"
                      aria-label={`${rule.name} channels`}
                      className="golf-admin-notification-channels"
                      value={(["app", "sms", "email"] as const).filter((channel) => rule[channel])}
                      onValueChange={(channels) =>
                        run(() =>
                          saveGolfNotification(book, {
                            ...rule,
                            app: channels.includes("app"),
                            sms: channels.includes("sms"),
                            email: channels.includes("email"),
                          }),
                        )
                      }
                    >
                      {(
                        [
                          ["app", "App"],
                          ["sms", "SMS"],
                          ["email", "Email"],
                        ] as const
                      ).map(([key, label]) => (
                        <ToggleGroupItem
                          key={key}
                          value={key}
                          aria-label={`${rule.name} by ${label}`}
                          disabled={
                            rule[key] &&
                            Number(rule.app) + Number(rule.sms) + Number(rule.email) === 1
                          }
                          className="h-auto px-2 py-1 text-[11px] font-normal tracking-normal normal-case"
                        >
                          {label}
                        </ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                  </article>
                ))}
              </div>
            </GolfAdminPanel>
          )}
        </div>
        <aside className="golf-admin-side">
          <GolfAdminPanel
            title={
              tab === "Club"
                ? "The club"
                : tab === "Team"
                  ? "Team today"
                  : tab === "Integrations"
                    ? "Integrations"
                    : "Notifications"
            }
            actions={<span className="golf-admin-muted">{golfTime(golfNowMinute)}</span>}
          >
            <div className="golf-admin-metrics">
              {(tab === "Club"
                ? [
                    ["Course", book.holes.length, `Par ${par}`],
                    ["Tee times a day", teeCount, `Every ${admin.course.teeInterval} min`],
                    [
                      "Service points",
                      admin.servicePoints.length,
                      `${admin.servicePoints.filter((point) => point.accepting).length} taking orders`,
                    ],
                    [
                      "Guest fee",
                      golfMoney(admin.course.guestFeeCents),
                      `Carts ${golfMoney(admin.course.cartFeeCents)} a player`,
                    ],
                  ]
                : tab === "Team"
                  ? [
                      ["On duty now", onDuty.length, `of ${admin.staff.length}`],
                      ["Roles", golfStaffRoles.length, "Club departments"],
                      ["Off duty", admin.staff.length - onDuty.length, "Recorded duty status"],
                    ]
                  : tab === "Integrations"
                    ? [
                        [
                          "Configured",
                          admin.integrations.filter((row) => row.configured).length,
                          `of ${admin.integrations.length}`,
                        ],
                        [
                          "Not configured",
                          admin.integrations.filter((row) => !row.configured).length,
                          "Ready to configure",
                        ],
                      ]
                    : [
                        ["Rules on", enabled.length, `of ${admin.notifications.length}`],
                        [
                          "Also by SMS",
                          enabled.filter((row) => row.sms).length,
                          "Urgent club messages",
                        ],
                        ["People on duty", onDuty.length, "Available for assignments"],
                      ]
              ).map(([label, value, note]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                  <small>{note}</small>
                </div>
              ))}
            </div>
          </GolfAdminPanel>
          {tab === "Club" && (
            <GolfAdminPanel
              title="Open now"
              actions={
                <span className="golf-admin-muted">
                  {todayWeekend ? "Weekend" : "Weekday"} hours
                </span>
              }
            >
              {admin.hours.map((hours) => (
                <div className="golf-admin-open-row" key={hours.id}>
                  <div>
                    <strong>{hours.name}</strong>
                    <small>
                      {golfTime(todayWeekend ? hours.weekendOpen : hours.weekdayOpen)} to{" "}
                      {golfTime(todayWeekend ? hours.weekendClose : hours.weekdayClose)}
                    </small>
                  </div>
                  <Badge variant="secondary">
                    {golfNowMinute >= (todayWeekend ? hours.weekendOpen : hours.weekdayOpen) &&
                    golfNowMinute < (todayWeekend ? hours.weekendClose : hours.weekdayClose)
                      ? "Open"
                      : "Closed"}
                  </Badge>
                </div>
              ))}
            </GolfAdminPanel>
          )}
          {tab === "Team" && (
            <GolfAdminPanel
              title="On duty now"
              actions={<span className="golf-admin-muted">{onDuty.length} on</span>}
            >
              <div className="golf-admin-duty-list">
                {onDuty.map((staff) => (
                  <GolfAdminPerson name={staff.name} note={staff.role} key={staff.id} />
                ))}
              </div>
            </GolfAdminPanel>
          )}
          <GolfBeaconButton />
        </aside>
      </div>
      {edit && (
        <SettingsEditor
          key={`${edit.kind}-${"id" in edit ? edit.id : "club"}`}
          runtime={runtime}
          edit={edit}
          opener={opener}
          onClose={() => setEdit(null)}
        />
      )}
    </GolfAdminFrame>
  );
}
