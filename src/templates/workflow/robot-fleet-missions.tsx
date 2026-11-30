import { useRef, useState } from "react";
import {
  ArrowUpRight,
  CirclePause,
  ChevronDown,
  Coins,
  MoreHorizontal,
  Package,
  Plus,
  Route,
  Search,
  Timer,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Stepper,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperTitle,
} from "@/components/reui/stepper";
import {
  Timeline,
  TimelineItem,
  TimelineIndicator,
  TimelineTitle,
  TimelineContent,
  TimelineSeparator,
} from "@/components/reui/timeline";
import { type DomainField } from "@/blocks/data/grid-advanced-model-grid";
import {
  robotFleetDate,
  robotFleetMoney,
  robotFleetTime,
  type RobotCargo,
  type RobotFleetBook,
  type RobotMission,
} from "./robot-fleet-model";
import {
  validateFleetMission,
  type FleetMissionDraft,
  type RunFleetCommand,
} from "./robot-fleet-state";
import {
  RobotFleetDateLabel,
  RobotFleetDetail,
  RobotFleetEmpty,
  RobotFleetLink,
  RobotFleetPage,
  RobotFleetMetric,
  RobotFleetPanel,
  RobotFleetPortrait,
  RobotFleetRecordGrid,
  RobotFleetRobotFacts,
  RobotFleetSelect,
  RobotFleetStatus,
  type RobotHref,
} from "./robot-fleet-ui";
import "./robot-fleet-missions.css";

const cargoOptions: RobotCargo[] = ["Groceries", "Pharmacy", "Parcels", "Retail", "Meals"];
function defaultDraft(book: RobotFleetBook): FleetMissionDraft {
  const robot = book.robots.find((row) => row.status === "idle") ?? book.robots[0];
  return {
    hubId: robot.hubId,
    destination: "",
    robotId: robot.id,
    loaderId:
      book.staff.find(
        (person) => person.role === "Loader" && person.onShift && person.hubId === robot.hubId,
      )?.id ?? "",
    departureAt: new Date(Date.parse(book.asOf) + 6 * 3600000).toISOString(),
    units: 1,
    cargo: "Groceries",
  };
}

function MissionForm({
  book,
  mission,
  onClose,
  run,
  returnFocus,
}: {
  book: RobotFleetBook;
  mission: RobotMission | null;
  onClose: () => void;
  run: RunFleetCommand;
  returnFocus: HTMLElement | null;
}) {
  const [draft, setDraft] = useState<FleetMissionDraft>(() =>
    mission ? { ...mission } : defaultDraft(book),
  );
  const [submitted, setSubmitted] = useState(false);
  const error = validateFleetMission(book, draft, mission?.id);
  function change<K extends keyof FleetMissionDraft>(key: K, value: FleetMissionDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }
  function changeHub(hubId: string) {
    const robot = book.robots.find(
      (row) => row.hubId === hubId && ["idle", "on-run"].includes(row.status),
    );
    const loader = book.staff.find(
      (row) => row.hubId === hubId && row.role === "Loader" && row.onShift,
    );
    setDraft((current) => ({
      ...current,
      hubId,
      robotId: robot?.id ?? "",
      loaderId: loader?.id ?? "",
    }));
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="reui-reference robot-fleet-form-dialog"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (returnFocus?.isConnected) returnFocus.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{mission ? "Edit run" : "New run"}</DialogTitle>
          <DialogDescription>
            Assign a delivery to an available robot. All times are UTC.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
            if (!error && run({ type: "mission-save", id: mission?.id, draft })) onClose();
          }}
        >
          <RobotFleetSelect
            label="Origin"
            value={draft.hubId}
            onChange={changeHub}
            options={book.hubs.map((row) => ({ value: row.id, label: row.name }))}
          />
          <label className="robot-fleet-field">
            Destination
            <Input
              value={draft.destination}
              placeholder="Street address or delivery point"
              required
              onChange={(event) => change("destination", event.target.value)}
            />
          </label>
          <div className="robot-fleet-form-grid">
            <RobotFleetSelect
              label="Robot"
              value={draft.robotId}
              onChange={(value) => change("robotId", value)}
              options={book.robots
                .filter(
                  (row) => row.hubId === draft.hubId && ["idle", "on-run"].includes(row.status),
                )
                .map((row) => ({ value: row.id, label: row.name }))}
            />
            <RobotFleetSelect
              label="Loader"
              value={draft.loaderId}
              onChange={(value) => change("loaderId", value)}
              options={book.staff
                .filter((row) => row.hubId === draft.hubId && row.role === "Loader" && row.onShift)
                .map((row) => ({ value: row.id, label: row.name }))}
            />
          </div>
          <div className="robot-fleet-form-grid">
            <label className="robot-fleet-field">
              Departs
              <Input
                type="datetime-local"
                required
                min={book.asOf.slice(0, 16)}
                value={draft.departureAt.slice(0, 16)}
                onChange={(event) =>
                  change("departureAt", event.target.value ? `${event.target.value}:00.000Z` : "")
                }
              />
            </label>
            <label className="robot-fleet-field">
              Units
              <Input
                type="number"
                required
                min={1}
                max={500}
                value={draft.units}
                onChange={(event) => change("units", Number(event.target.value))}
              />
            </label>
          </div>
          <RobotFleetSelect
            label="Cargo"
            value={draft.cargo}
            onChange={(value) => change("cargo", value as RobotCargo)}
            options={cargoOptions.map((value) => ({ value, label: value }))}
          />
          {submitted && error && (
            <p role="alert" className="robot-fleet-form-error">
              {error}
            </p>
          )}
          <footer>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!!error}>
              {mission ? "Save run" : "Queue run"}
            </Button>
          </footer>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function MissionActions({
  mission,
  book,
  run,
  onEdit,
}: {
  mission: RobotMission;
  book: RobotFleetBook;
  run: RunFleetCommand;
  onEdit: (mission: RobotMission, origin: HTMLElement) => void;
}) {
  const robot = book.robots.find((row) => row.id === mission.robotId);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${mission.id}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="reui-reference robot-fleet-menu" align="end">
        {mission.status === "scheduled" && (
          <>
            <DropdownMenuItem
              onSelect={(event) => {
                const origin = (event.target as HTMLElement).closest(
                  "[data-slot=dropdown-menu-content]",
                )?.ownerDocument.activeElement;
                onEdit(mission, origin instanceof HTMLElement ? origin : document.body);
              }}
            >
              Edit run
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => run({ type: "mission-cancel", id: mission.id })}>
              Cancel run
            </DropdownMenuItem>
          </>
        )}
        {["active", "paused"].includes(mission.status) && robot && (
          <DropdownMenuItem
            disabled={!["on-run", "paused"].includes(robot.status)}
            onSelect={() =>
              run({
                type: "robot",
                id: robot.id,
                action: robot.status === "paused" ? "resume" : "pause",
              })
            }
          >
            {robot.status === "paused" ? "Resume robot" : "Pause robot"}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          disabled={!robot || !["on-run", "idle", "paused"].includes(robot.status)}
          onSelect={() => robot && run({ type: "robot", id: robot.id, action: "return" })}
        >
          Return robot to hub
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MissionList({
  rows,
  book,
  href,
  run,
  onEdit,
}: {
  rows: RobotMission[];
  book: RobotFleetBook;
  href: RobotHref;
  run: RunFleetCommand;
  onEdit: (mission: RobotMission) => void;
}) {
  const [expanded, setExpanded] = useState<string[]>([]);
  return (
    <div className="robot-fleet-mission-list">
      {rows.map((mission) => (
        <article key={mission.id} aria-label={mission.id}>
          <div className="robot-fleet-mission-main">
            <Timeline className="robot-fleet-mission-route" value={2}>
              <TimelineItem step={1}>
                <TimelineIndicator />
                <TimelineTitle>
                  {book.hubs.find((hub) => hub.id === mission.hubId)?.name}
                </TimelineTitle>
                <TimelineSeparator />
              </TimelineItem>
              <TimelineItem step={2}>
                <TimelineIndicator />
                <TimelineContent>
                  <span>{mission.destination}</span>
                  <RobotFleetStatus status={mission.status} />
                </TimelineContent>
              </TimelineItem>
            </Timeline>
            <div className="robot-fleet-mission-metadata">
              <RobotFleetDateLabel value={mission.departureAt} />
              <span>
                {mission.units} units · {mission.cargo}
              </span>
            </div>
            <div className="robot-fleet-mission-buttons">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`${expanded.includes(mission.id) ? "Hide" : "Show"} details of ${mission.id}`}
                aria-expanded={expanded.includes(mission.id)}
                onClick={() =>
                  setExpanded((current) =>
                    current.includes(mission.id)
                      ? current.filter((id) => id !== mission.id)
                      : [...current, mission.id],
                  )
                }
              >
                <ChevronDown />
              </Button>
              <a href={href(`/missions/${mission.id}`)} aria-label={`Open ${mission.id}`}>
                <ArrowUpRight />
              </a>
              <MissionActions
                mission={mission}
                book={book}
                run={run}
                onEdit={(row) => onEdit(row)}
              />
            </div>
          </div>
          {expanded.includes(mission.id) && (
            <div className="robot-fleet-mission-expanded">
              <p>
                {mission.id} · {book.robots.find((robot) => robot.id === mission.robotId)?.name} ·{" "}
                {book.staff.find((person) => person.id === mission.loaderId)?.name}
              </p>
              <MissionStages mission={mission} />
              <RobotFleetLink href={href(`/missions/${mission.id}`)}>
                Full run details
              </RobotFleetLink>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}

export function RobotFleetMissions({
  book,
  href,
  run,
  query,
}: {
  book: RobotFleetBook;
  href: RobotHref;
  run: RunFleetCommand;
  query: URLSearchParams;
}) {
  const [tab, setTab] = useState(
    () =>
      ({ queue: "Queue", running: "Running", history: "History" })[query.get("tab") ?? ""] ??
      "Queue",
  );
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<{ mission: RobotMission | null; origin: HTMLElement } | null>(
    null,
  );
  const newTrigger = useRef<HTMLButtonElement>(null);
  const rows = book.missions.filter((row) =>
    tab === "Queue"
      ? row.status === "scheduled"
      : tab === "Running"
        ? ["active", "paused"].includes(row.status)
        : ["completed", "failed", "cancelled"].includes(row.status),
  );
  const fields: DomainField<RobotMission>[] = [
    {
      id: "id",
      title: "Run",
      value: (row) => row.id,
      render: (row) => <RobotFleetLink href={href(`/missions/${row.id}`)}>{row.id}</RobotFleetLink>,
      size: 180,
    },
    {
      id: "robot",
      title: "Robot",
      value: (row) => book.robots.find((robot) => robot.id === row.robotId)?.name ?? row.robotId,
      render: (row) => (
        <a href={href(`/robots/${row.robotId}`)}>
          {book.robots.find((robot) => robot.id === row.robotId)?.name}
        </a>
      ),
      size: 140,
    },
    { id: "destination", title: "Destination", value: (row) => row.destination, size: 200 },
    {
      id: "departs",
      title: "Departs",
      value: (row) => row.departureAt,
      render: (row) => <RobotFleetDateLabel value={row.departureAt} />,
      size: 120,
    },
    { id: "units", title: "Units", value: (row) => row.units, size: 70 },
    { id: "cargo", title: "Cargo", value: (row) => row.cargo, size: 100 },
    {
      id: "status",
      title: "Status",
      value: (row) => row.status,
      render: (row) => <RobotFleetStatus status={row.status} />,
      size: 110,
    },
    {
      id: "actions",
      title: "Actions",
      value: () => "",
      render: (row) => (
        <MissionActions
          mission={row}
          book={book}
          run={run}
          onEdit={(mission) =>
            setForm({
              mission,
              origin:
                document.querySelector<HTMLElement>(
                  `button[aria-label="Actions for ${mission.id}"]`,
                ) ?? newTrigger.current!,
            })
          }
        />
      ),
      size: 60,
    },
  ];
  return (
    <RobotFleetPage
      title="Missions"
      tab={tab}
      tabs={["Queue", "Running", "History"]}
      onTabChange={setTab}
    >
      <div className="robot-fleet-metrics">
        <RobotFleetMetric
          label={tab === "History" ? "Last out" : "Next out"}
          value={
            rows.length
              ? robotFleetTime(
                  [...rows].sort((a, b) =>
                    tab === "History"
                      ? b.departureAt.localeCompare(a.departureAt)
                      : a.departureAt.localeCompare(b.departureAt),
                  )[0].departureAt,
                )
              : "—"
          }
          icon={<Route />}
          href={href("/missions?tab=queue")}
          tone="yellow"
          trend={rows.slice(0, 8).map((row) => row.units)}
        />
        <RobotFleetMetric
          label={tab === "Queue" ? "Queued" : tab === "Running" ? "Running" : "Past runs"}
          value={rows.length.toLocaleString()}
          icon={<Route />}
          href={href("/missions")}
          trend={rows.slice(0, 8).map((row) => row.stops)}
        />
        <RobotFleetMetric
          label={tab === "Queue" ? "Units to load" : "Cargo units"}
          value={rows.reduce((sum, row) => sum + row.units, 0).toLocaleString()}
          icon={<Package />}
          href={href("/missions")}
          trend={rows.slice(0, 8).map((row) => row.units)}
        />
        <RobotFleetMetric
          label="Order value"
          value={robotFleetMoney(rows.reduce((sum, row) => sum + row.valueCents, 0))}
          icon={<Coins />}
          href={href("/missions")}
          trend={rows.slice(0, 8).map((row) => row.valueCents)}
        />
      </div>
      <div className="robot-fleet-search">
        <Search />
        <Input
          aria-label="Search missions"
          placeholder="Search runs, destinations, robots…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <RobotFleetPanel
        title={`${tab === "Queue" ? "Queued runs" : tab === "Running" ? "Running now" : "Run history"} · ${rows.length}`}
        action={
          <Button
            ref={newTrigger}
            size="sm"
            onClick={(event) => setForm({ mission: null, origin: event.currentTarget })}
          >
            <Plus />
            New run
          </Button>
        }
      >
        {tab === "History" ? (
          <RobotFleetRecordGrid
            key={tab}
            title={`${tab} missions`}
            rows={rows}
            fields={fields}
            search={search}
          />
        ) : (
          <MissionList
            rows={rows.filter((row) =>
              `${row.id} ${row.destination} ${book.robots.find((robot) => robot.id === row.robotId)?.name}`
                .toLowerCase()
                .includes(search.toLowerCase()),
            )}
            book={book}
            href={href}
            run={run}
            onEdit={(mission) =>
              setForm({
                mission,
                origin:
                  document.querySelector<HTMLElement>(
                    `button[aria-label="Actions for ${mission.id}"]`,
                  ) ?? newTrigger.current!,
              })
            }
          />
        )}
      </RobotFleetPanel>
      {form && (
        <MissionForm
          book={book}
          mission={form.mission}
          returnFocus={form.origin}
          onClose={() => setForm(null)}
          run={run}
        />
      )}
    </RobotFleetPage>
  );
}

function MissionStages({ mission }: { mission: RobotMission }) {
  const total = Math.max(
    1,
    Math.round(
      (Date.parse(mission.actualArrivalAt ?? mission.plannedArrivalAt) -
        Date.parse(mission.departureAt)) /
        60000,
    ),
  );
  const stopped = Math.min(total, mission.delayMinutes);
  const over = Math.min(Math.max(0, total - stopped), Math.round(stopped / 2));
  const planned = Math.max(0, total - stopped - over);
  return (
    <div
      className="robot-fleet-run-stages"
      role="img"
      aria-label={`${total} minutes total: ${planned} on plan, ${over} over, ${stopped} stopped`}
    >
      <div>
        {[
          [planned, "On plan"],
          [over, "Over"],
          [stopped, "Stopped"],
        ].map(([minutes, label]) => (
          <span key={String(label)} style={{ flexGrow: Number(minutes) || 0.2 }} data-stage={label}>
            <b>{minutes}m</b>
            <small>{label}</small>
          </span>
        ))}
      </div>
      <p>
        {robotFleetTime(mission.departureAt)}
        <span>{total} minutes total</span>
        {robotFleetTime(mission.actualArrivalAt ?? mission.plannedArrivalAt)}
      </p>
    </div>
  );
}

export function RobotFleetMissionDetail({
  book,
  mission,
  href,
  run,
}: {
  book: RobotFleetBook;
  mission: RobotMission;
  href: RobotHref;
  run: RunFleetCommand;
}) {
  const [section, setSection] = useState("Overview");
  const [form, setForm] = useState<{ mission: RobotMission; origin: HTMLElement } | null>(null);
  const robot = book.robots.find((row) => row.id === mission.robotId)!;
  const hub = book.hubs.find((row) => row.id === mission.hubId);
  const loader = book.staff.find((row) => row.id === mission.loaderId);
  const issues = book.issues.filter((row) => row.missionId === mission.id);
  const step =
    mission.status === "completed"
      ? 5
      : mission.status === "scheduled"
        ? 1
        : Math.max(
            2,
            Math.min(4, 2 + Math.floor((mission.completedStops / Math.max(1, mission.stops)) * 3)),
          );
  return (
    <RobotFleetDetail
      title="Run"
      record={mission.id}
      section={section}
      sections={["Overview", "Route", "Robot", "Issues"]}
      onSectionChange={setSection}
      closeHref={href("/missions")}
    >
      <div className="robot-fleet-section-heading">
        <div>
          <h2>{mission.destination}</h2>
          <p>
            {hub?.name} <ArrowUpRight /> {mission.destination}
          </p>
        </div>
        <div className="robot-fleet-actions">
          <RobotFleetStatus status={mission.status} />
          <MissionActions
            mission={mission}
            book={book}
            run={run}
            onEdit={(row) =>
              setForm({
                mission: row,
                origin:
                  document.querySelector<HTMLElement>(
                    `button[aria-label="Actions for ${row.id}"]`,
                  ) ?? document.body,
              })
            }
          />
        </div>
      </div>
      {section === "Overview" && (
        <>
          <RobotFleetPanel title="Delivery progress">
            <Stepper
              value={step}
              className="robot-fleet-mission-steps"
              aria-label={`Delivery progress of ${mission.id}`}
            >
              {["Loaded", "Out", "Transit", "Delivery", "Return"].map((title, index) => (
                <StepperItem key={title} step={index + 1}>
                  <StepperIndicator>{index + 1}</StepperIndicator>
                  <StepperTitle>{title}</StepperTitle>
                  <StepperDescription>
                    {index + 1 < step
                      ? "Complete"
                      : index + 1 === step
                        ? mission.status === "cancelled"
                          ? "Cancelled"
                          : "Current"
                        : "Pending"}
                  </StepperDescription>
                </StepperItem>
              ))}
            </Stepper>
          </RobotFleetPanel>
          <RobotFleetPanel title="Run duration">
            <MissionStages mission={mission} />
          </RobotFleetPanel>
          <div className="robot-fleet-two-cols">
            <RobotFleetPanel title="Cargo and dispatch">
              <dl className="robot-fleet-definition">
                <div>
                  <dt>
                    <Package />
                    Cargo
                  </dt>
                  <dd>
                    {mission.cargo} · {mission.units} units
                  </dd>
                </div>
                <div>
                  <dt>
                    <Timer />
                    Departs
                  </dt>
                  <dd>
                    {robotFleetDate(mission.departureAt)}, {robotFleetTime(mission.departureAt)} UTC
                  </dd>
                </div>
                <div>
                  <dt>
                    <Truck />
                    Loader
                  </dt>
                  <dd>{loader?.name}</dd>
                </div>
                <div>
                  <dt>
                    <Route />
                    Stops
                  </dt>
                  <dd>
                    {mission.completedStops} of {mission.stops}
                  </dd>
                </div>
              </dl>
            </RobotFleetPanel>
            <RobotFleetPanel title="Assigned robot">
              <div className="robot-fleet-assigned-robot">
                <RobotFleetPortrait robot={robot} />
                <div>
                  <RobotFleetLink href={href(`/robots/${robot.id}`)}>{robot.name}</RobotFleetLink>
                  <RobotFleetStatus status={robot.status} />
                </div>
              </div>
            </RobotFleetPanel>
          </div>
        </>
      )}
      {section === "Route" && (
        <RobotFleetPanel title="Route overview">
          <div
            className="robot-fleet-route-schematic"
            role="img"
            aria-label={`${hub?.name} to ${mission.destination}, ${mission.stops} stops, ${mission.distanceTenthsMiles / 10} miles`}
          >
            <svg viewBox="0 0 600 230">
              <path
                d="M50 170H210V60H390V170H550"
                fill="none"
                stroke="var(--fleet-line)"
                strokeWidth="32"
              />
              <path
                d="M50 170H210V60H390V170H550"
                fill="none"
                stroke="#00bca8"
                strokeWidth="3"
                strokeDasharray="5 5"
              />
              {Array.from({ length: mission.stops }, (_, index) => (
                <g
                  key={index}
                  transform={`translate(${50 + (index / Math.max(1, mission.stops - 1)) * 500} ${170 - Math.sin((index / Math.max(1, mission.stops - 1)) * Math.PI) * 110})`}
                >
                  <circle
                    r="13"
                    fill={index < mission.completedStops ? "#00bca8" : "var(--fleet-card)"}
                    stroke="#00bca8"
                    strokeWidth="2"
                  />
                  <text y="4" textAnchor="middle" fontSize="10" fill="var(--fleet-ink)">
                    {index + 1}
                  </text>
                </g>
              ))}
            </svg>
            <span>{hub?.name}</span>
            <span>{mission.destination}</span>
          </div>
          <p className="robot-fleet-muted">
            Schematic route · {mission.distanceTenthsMiles / 10} planned miles · {mission.stops}{" "}
            stops · <a href={href(`/map?robot=${robot.id}`)}>Open live fleet map</a>
          </p>
        </RobotFleetPanel>
      )}
      {section === "Robot" && (
        <RobotFleetPanel title={robot.name}>
          <div className="robot-fleet-assigned-robot">
            <RobotFleetPortrait robot={robot} />
            <div>
              <h2>{robot.name}</h2>
              <RobotFleetStatus status={robot.status} />
              <RobotFleetRobotFacts robot={robot} />
              <RobotFleetLink href={href(`/robots/${robot.id}`)}>View robot</RobotFleetLink>
            </div>
          </div>
        </RobotFleetPanel>
      )}
      {section === "Issues" && (
        <RobotFleetPanel title={`Issues · ${issues.length}`}>
          {issues.length ? (
            <div className="robot-fleet-issue-list">
              {issues.map((issue) => (
                <div key={issue.id}>
                  <CirclePause />
                  <div>
                    <strong>{issue.source}</strong>
                    <small>
                      {issue.role} · {issue.minutes} minutes · {issue.status}
                    </small>
                  </div>
                  <RobotFleetLink href={href(`/alerts?issue=${issue.id}`)}>Review</RobotFleetLink>
                </div>
              ))}
            </div>
          ) : (
            <RobotFleetEmpty title="No issues recorded for this run" />
          )}
        </RobotFleetPanel>
      )}
      {form && (
        <MissionForm
          book={book}
          mission={form.mission}
          returnFocus={form.origin}
          onClose={() => setForm(null)}
          run={run}
        />
      )}
    </RobotFleetDetail>
  );
}
