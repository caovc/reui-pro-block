import { useId, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowUpRight,
  Battery,
  Bot,
  Check,
  ChevronDown,
  Clock3,
  Expand,
  Gauge,
  Grid2X2,
  List,
  MapPin,
  Navigation,
  Package,
  Route,
  Sparkles,
  Timer,
  UserRound,
} from "lucide-react";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Badge } from "@/components/reui/badge";
import {
  Stepper,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperTitle,
} from "@/components/reui/stepper";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { MiniTrend } from "@/blocks/data/sparkline-primitives";
import { ReuiStripePattern } from "@/blocks/data/reui-free-chart-primitives";
import {
  readRobotDashboard,
  robotFleetCompact,
  robotFleetDate,
  robotFleetMoney,
  robotFleetTime,
  robotHourly,
  robotInsightMetrics,
  robotMissionLabels,
  robotMissionsToday,
  robotPerformance,
  robotZoneMetrics,
  type RobotFleetBook,
  type RobotIssueSource,
  type RobotMission,
  type RobotMissionStatus,
  type RobotSupportRole,
} from "./robot-fleet-model";
import "./robot-fleet-dashboard.css";

type Href = (path: string) => string;
const ink = "#5b4e60",
  teal = "#00cbb5",
  yellow = "#ffbd00",
  pink = "#ff5d84";
const pct = (value: number) => `${Math.round(value)}%`;
const decimal = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(1));

function Choice({
  label,
  value,
  values,
  onChange,
}: {
  label: string;
  value: string;
  values: string[];
  onChange: (value: string) => void;
}) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(next) => next && onChange(next)}
      aria-label={label}
      className="robot-dash-choice"
    >
      {values.map((option) => (
        <ToggleGroupItem key={option} value={option}>
          {option}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

function Panel({
  title,
  action,
  footer,
  children,
  className = "",
}: {
  title: string;
  action?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Frame dense className={`robot-dash-panel ${className}`} role="region" aria-label={title}>
      <FramePanel fit className="robot-dash-panel-body">
        <div className="robot-dash-panel-heading">
          <h2>{title}</h2>
          {action}
        </div>
        <div className="robot-dash-panel-content">{children}</div>
        {footer && <div className="robot-dash-panel-footer">{footer}</div>}
      </FramePanel>
    </Frame>
  );
}

function Metric({
  label,
  value,
  unit,
  icon,
  href,
  children,
  accent = false,
}: {
  label: string;
  value: string;
  unit: string;
  icon: ReactNode;
  href: string;
  children: ReactNode;
  accent?: boolean;
}) {
  return (
    <Frame
      dense
      className={`robot-dash-metric ${accent ? "robot-dash-metric-accent" : ""}`}
      role="group"
      aria-label={label}
    >
      <FramePanel fit>
        <div className="robot-dash-metric-head">
          <span>{icon}</span>
          <a href={href} aria-label={`Open ${label}`}>
            <ArrowUpRight />
          </a>
        </div>
        <h3>{label}</h3>
        <div className="robot-dash-metric-bottom">
          <div>
            <strong>{value}</strong>
            <span>{unit}</span>
          </div>
          <div className="robot-dash-mini">{children}</div>
        </div>
      </FramePanel>
    </Frame>
  );
}

interface DotColumn {
  label: string;
  shortLabel?: string;
  name: string;
  values: { value: number; color: string }[];
  forecast?: boolean;
}

/** ReUI's compact chart adapters provide native trend charts. This discrete,
 * keyboard-operable count matrix extends the kit's missing per-cell encoding. */
function DotColumns({
  columns,
  selected,
  onSelect,
  unitLabel,
  className = "",
}: {
  columns: DotColumn[];
  selected: number;
  onSelect: (index: number) => void;
  unitLabel: string;
  className?: string;
}) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const max = Math.max(
    1,
    ...columns.map((column) => column.values.reduce((sum, segment) => sum + segment.value, 0)),
  );
  const unit = Math.max(0.1, Math.ceil((max / 90) * 10) / 10);
  const rows = Math.max(
    24,
    ...columns.map((column) =>
      Math.ceil(
        column.values.reduce((sum, segment) => sum + Math.ceil(segment.value / unit), 0) / 5,
      ),
    ),
  );
  return (
    <div className={`robot-dash-dot-scroll ${className}`}>
      <div
        className="robot-dash-dot-columns"
        role="group"
        aria-label={`${unitLabel}; columns are scaled to their peak, with exact counts on every column`}
        style={{
          gridTemplateColumns: `repeat(${columns.length}, minmax(var(--dot-column-min, ${columns.length > 12 ? 24 : 38}px), 1fr))`,
        }}
      >
        {columns.map((column, index) => {
          const segments = column.values.flatMap((segment) =>
            Array.from({ length: Math.ceil(segment.value / unit) }, () => segment.color),
          );
          return (
            <button
              key={column.name}
              ref={(element) => {
                buttons.current[index] = element;
              }}
              type="button"
              className="robot-dash-dot-column"
              aria-label={column.name}
              aria-pressed={selected === index}
              onClick={() => onSelect(index)}
              onKeyDown={(event) => {
                const next =
                  event.key === "ArrowRight"
                    ? (index + 1) % columns.length
                    : event.key === "ArrowLeft"
                      ? (index + columns.length - 1) % columns.length
                      : event.key === "Home"
                        ? 0
                        : event.key === "End"
                          ? columns.length - 1
                          : null;
                if (next !== null) {
                  event.preventDefault();
                  onSelect(next);
                  buttons.current[next]?.focus();
                }
              }}
            >
              <span
                className="robot-dash-dot-grid"
                aria-hidden="true"
                style={{ gridTemplateRows: `repeat(${rows}, var(--dot-row-size, 4px))` }}
              >
                {Array.from({ length: rows * 5 }, (_, dot) => {
                  const fromBottom = (rows - 1 - Math.floor(dot / 5)) * 5 + (dot % 5);
                  const filled = segments[fromBottom];
                  return (
                    <i
                      key={dot}
                      data-filled={!!filled}
                      data-forecast={column.forecast || undefined}
                      style={
                        {
                          "--dot-color":
                            filled && (selected === index || column.forecast)
                              ? filled
                              : "var(--robot-dash-faint)",
                        } as React.CSSProperties
                      }
                    />
                  );
                })}
              </span>
              <span className="robot-dash-dot-label">{column.label}</span>
              <span className="robot-dash-dot-short-label">
                {column.shortLabel ?? column.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Performance({ book, href }: { book: RobotFleetBook; href: Href }) {
  const [range, setRange] = useState<"Week" | "Month">("Week");
  const [selectedDate, setSelectedDate] = useState(book.asOf.slice(0, 10));
  const data = robotPerformance(book, range);
  const index = Math.max(
    0,
    data.findIndex((day) => day.date.startsWith(selectedDate)),
  );
  const day = data[index];
  return (
    <Panel
      title="Fleet performance"
      action={
        <Choice
          label="Performance range"
          value={range}
          values={["Week", "Month"]}
          onChange={(value) => setRange(value as typeof range)}
        />
      }
      className="robot-dash-performance"
      footer={
        <>
          <span aria-live="polite">
            {robotFleetDate(day.date)} · <strong>{day.onTime}</strong> on time ·{" "}
            <strong>{day.late}</strong> late · <strong>{day.failed}</strong> failed
            {day.forecast ? ` · ${day.planned} planned` : ""}
          </span>
          <a className="robot-dash-pill" href={href("/map")}>
            Review zones
          </a>
        </>
      }
    >
      <DotColumns
        unitLabel="Daily fleet performance"
        selected={index}
        onSelect={(next) => setSelectedDate(data[next].date.slice(0, 10))}
        columns={data.map((row) => ({
          label: range === "Week" ? row.label : String(new Date(row.date).getUTCDate()),
          name: `${robotFleetDate(row.date)}${row.forecast ? ", forecast" : ""}: ${row.late} late, ${row.onTime} on time, ${row.failed} failed, ${row.planned} planned`,
          forecast: row.forecast,
          values: [
            { value: row.failed, color: pink },
            { value: row.onTime, color: teal },
            { value: row.late, color: yellow },
            { value: row.planned, color: ink },
          ],
        }))}
      />
    </Panel>
  );
}

function RunSteps({ mission }: { mission: RobotMission }) {
  const progress =
    mission.status === "completed"
      ? 5
      : mission.status === "scheduled"
        ? 0
        : mission.completedStops > 0
          ? 3
          : 2;
  const departure = Date.parse(mission.departureAt),
    arrival = Date.parse(mission.plannedArrivalAt);
  const times = [
    departure - 5 * 60000,
    departure,
    departure + (arrival - departure) * 0.35,
    arrival,
    arrival + 12 * 60000,
  ];
  return (
    <Stepper
      value={progress}
      role="list"
      aria-label={`${mission.id} run steps`}
      className="robot-dash-steps"
    >
      {["Loaded", "Out", "Transit", "Delivery", "Return"].map((name, index) => (
        <StepperItem role="listitem" step={index + 1} key={name}>
          <StepperIndicator>{index + 1 < progress ? <Check /> : index + 1}</StepperIndicator>
          <StepperTitle>{name}</StepperTitle>
          <StepperDescription>
            {robotFleetTime(new Date(times[index]).toISOString())}
          </StepperDescription>
        </StepperItem>
      ))}
    </Stepper>
  );
}

function RunList({
  book,
  missions,
  href,
}: {
  book: RobotFleetBook;
  missions: RobotMission[];
  href: Href;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  return (
    <ul className="robot-dash-runs">
      {missions.map((mission) => {
        const robot = book.robots.find((row) => row.id === mission.robotId);
        const hub = book.hubs.find((row) => row.id === mission.hubId);
        const loader = book.staff.find((row) => row.id === mission.loaderId);
        const zone = book.zones.find((row) => row.id === mission.zoneId);
        return (
          <li key={mission.id}>
            <div className="robot-dash-run-row">
              <div className="robot-dash-run-address">
                <span>
                  <i className="robot-dash-route-origin" />
                  <strong>{hub?.name ?? "Unassigned hub"}</strong>
                </span>
                <span>
                  <i className="robot-dash-route-destination" />
                  <span>{mission.destination}</span>
                  <Badge
                    variant={
                      mission.status === "failed"
                        ? "destructive-light"
                        : mission.delayMinutes
                          ? "warning-light"
                          : mission.status === "scheduled"
                            ? "secondary"
                            : "success-light"
                    }
                  >
                    {mission.status === "failed"
                      ? "Failed"
                      : mission.status === "scheduled"
                        ? "Scheduled"
                        : mission.delayMinutes
                          ? `+${mission.delayMinutes} min`
                          : "On time"}
                  </Badge>
                </span>
              </div>
              <div className="robot-dash-run-people">
                <a href={href(`/robots/${mission.robotId}`)}>
                  <Bot />
                  {robot?.name ?? mission.robotId}
                </a>
                <span>
                  <UserRound />
                  {loader?.name.split(" ")[0] ?? "Unassigned"}
                </span>
              </div>
              <div className="robot-dash-run-time">
                <span>
                  <Navigation />
                  {robotFleetTime(mission.departureAt)}
                  <small>{robotFleetDate(mission.departureAt)}</small>
                </span>
                <span>
                  <Package />
                  {robotFleetTime(mission.plannedArrivalAt)}
                  <small>{robotFleetDate(mission.plannedArrivalAt)}</small>
                </span>
              </div>
              <div className="robot-dash-run-facts">
                <span>
                  <Clock3 />
                  {Math.round(
                    (Date.parse(mission.plannedArrivalAt) - Date.parse(mission.departureAt)) /
                      60000,
                  )}{" "}
                  min
                </span>
                <span>
                  <Route />
                  {decimal(mission.distanceTenthsMiles / 10)} mi
                </span>
              </div>
              <div className="robot-dash-run-zone">
                <span>
                  <Grid2X2 />
                  {zone?.name}
                </span>
                <span>
                  <MapPin />
                  {mission.stops} stops
                </span>
              </div>
              <div className="robot-dash-run-actions">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`${expanded === mission.id ? "Hide" : "Show"} the steps of ${mission.id}`}
                  aria-expanded={expanded === mission.id}
                  onClick={() =>
                    setExpanded((current) => (current === mission.id ? null : mission.id))
                  }
                >
                  <ChevronDown />
                </Button>
                <a
                  className="robot-dash-round-link"
                  href={href(`/missions/${mission.id}`)}
                  aria-label={`Open ${mission.id}`}
                >
                  <ArrowUpRight />
                </a>
              </div>
            </div>
            {expanded === mission.id && (
              <div className="robot-dash-run-expanded">
                <RunSteps mission={mission} />
                <p>
                  {robotMissionLabels[mission.status]} · {mission.units}{" "}
                  {mission.cargo.toLowerCase()} units · {robotFleetMoney(mission.valueCents)} order
                  value · {mission.completedStops} of {mission.stops} stops complete
                </p>
              </div>
            )}
          </li>
        );
      })}
      {missions.length === 0 && <li className="robot-dash-empty">No runs match this view.</li>}
    </ul>
  );
}

/** Original schematic, driven by the same runs. The full live map route belongs
 * to the shell; this tracker overview makes no external tile requests. */
function RunMap({
  book,
  missions,
  href,
}: {
  book: RobotFleetBook;
  missions: RobotMission[];
  href: Href;
}) {
  const pattern = useId().replaceAll(":", "");
  const height = Math.max(350, Math.ceil(missions.length / 5) * 95 + 45);
  return (
    <div className="robot-dash-run-map">
      <div className="robot-dash-run-map-canvas">
        <svg
          viewBox={`0 0 800 ${height}`}
          role="img"
          aria-label={`${missions.length} delivery runs across ${book.zones.length} zones`}
        >
          <defs>
            <pattern
              id={`robot-dash-streets-${pattern}`}
              width="64"
              height="64"
              patternUnits="userSpaceOnUse"
            >
              <rect x="4" y="4" width="54" height="54" rx="8" fill="var(--robot-dash-wash)" />
            </pattern>
          </defs>
          <rect width="800" height={height} fill={`url(#robot-dash-streets-${pattern})`} />
          {book.zones.map((zone, index) => (
            <text
              key={zone.id}
              x={50 + index * 150}
              y="32"
              fill="var(--robot-dash-muted)"
              fontSize="12"
            >
              {zone.name}
            </text>
          ))}
          {missions.map((mission, index) => {
            const x = 58 + (index % 5) * 150,
              y = 95 + Math.floor(index / 5) * 95;
            const robot = book.robots.find((row) => row.id === mission.robotId);
            const color = mission.status === "failed" ? pink : mission.delayMinutes ? yellow : teal;
            return (
              <a
                key={mission.id}
                href={href(`/missions/${mission.id}`)}
                aria-label={`Open ${mission.id}, ${robot?.name ?? mission.robotId}`}
              >
                <path
                  d={`M${x} ${y} H${x + 45} V${y - 30} H${x + 87}`}
                  fill="none"
                  stroke={color}
                  strokeWidth="3"
                />
                <circle
                  cx={x}
                  cy={y}
                  r="13"
                  fill="var(--background)"
                  stroke={color}
                  strokeWidth="3"
                />
                <text
                  x={x}
                  y={y + 4}
                  textAnchor="middle"
                  fill="var(--robot-dash-ink)"
                  fontSize="10"
                >
                  {index + 1}
                </text>
                <text x={x - 20} y={y + 29} fill="var(--robot-dash-ink)" fontSize="11">
                  {robot?.name ?? mission.robotId}
                </text>
              </a>
            );
          })}
        </svg>
      </div>
      <a className="robot-dash-pill" href={href("/map")}>
        Open live map <ArrowUpRight />
      </a>
    </div>
  );
}

function DeliveryTracker({ book, href }: { book: RobotFleetBook; href: Href }) {
  const [filter, setFilter] = useState("View all");
  const [view, setView] = useState("List");
  const [full, setFull] = useState(false);
  const expandButton = useRef<HTMLButtonElement>(null);
  const tracked = robotMissionsToday(book).filter((mission) => mission.status !== "completed");
  const status = (
    { Scheduled: "scheduled", Active: "active", Paused: "paused", Failed: "failed" } as Record<
      string,
      RobotMissionStatus
    >
  )[filter];
  const priority: Record<RobotMissionStatus, number> = {
    active: 0,
    paused: 1,
    scheduled: 2,
    failed: 3,
    completed: 4,
    cancelled: 5,
  };
  const visible = tracked
    .filter((mission) => !status || mission.status === status)
    .sort(
      (left, right) =>
        priority[left.status] - priority[right.status] ||
        left.departureAt.localeCompare(right.departureAt),
    );
  const content = () =>
    view === "List" ? (
      <RunList book={book} missions={visible} href={href} />
    ) : (
      <RunMap book={book} missions={visible} href={href} />
    );
  return (
    <>
      <Panel
        title="Delivery tracker"
        className="robot-dash-tracker"
        action={
          <div className="robot-dash-tracker-controls">
            <Choice
              label="Filter runs"
              value={filter}
              values={["View all", "Scheduled", "Active", "Paused", "Failed"]}
              onChange={setFilter}
            />
            <ToggleGroup
              type="single"
              value={view}
              onValueChange={(value) => value && setView(value)}
              aria-label="Show runs as"
              className="robot-dash-choice"
            >
              <ToggleGroupItem value="List" aria-label="List">
                <List />
              </ToggleGroupItem>
              <ToggleGroupItem value="Map" aria-label="Map">
                <MapPin />
              </ToggleGroupItem>
            </ToggleGroup>
            <Button
              ref={expandButton}
              variant="ghost"
              size="icon-sm"
              aria-label="Expand the tracker"
              onClick={() => setFull(true)}
            >
              <Expand />
            </Button>
          </div>
        }
        footer={
          <span>
            {visible.length} of {tracked.length} current runs · {filter}
          </span>
        }
      >
        {content()}
      </Panel>
      <Dialog open={full} onOpenChange={setFull}>
        <DialogContent
          className="reui-reference robot-dash-tracker-dialog"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            expandButton.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>Delivery tracker</DialogTitle>
            <DialogDescription>
              {visible.length} {filter.toLowerCase()} runs from the shared fleet book.
            </DialogDescription>
          </DialogHeader>
          {content()}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Operations({ book, href }: { book: RobotFleetBook; href: Href }) {
  const summary = readRobotDashboard(book);
  const hourly = robotHourly(book);
  const trend = hourly.map((hour) => hour.done);
  const delayTrend = hourly.map((hour) => {
    const rows = summary.complete.filter(
      (mission) => new Date(mission.departureAt).getUTCHours() === hour.hour,
    );
    return rows.length
      ? rows.reduce((sum, mission) => sum + mission.delayMinutes, 0) / rows.length
      : 0;
  });
  return (
    <div className="robot-dash-operations">
      <div className="robot-dash-operation-top">
        <div className="robot-dash-metrics">
          <Metric
            label="Avg. uptime"
            value={decimal(summary.uptimeHours)}
            unit="h"
            icon={<Activity />}
            href={href("/robots")}
          >
            <MiniTrend
              values={
                book.robots.length
                  ? book.robots.slice(-5).map((robot) => robot.uptimeMinutes / 60)
                  : [0]
              }
              label="Uptime hours across five listed robots"
              height={35}
              color={ink}
              beads
            />
          </Metric>
          <Metric
            label="Avg. delivery delay"
            value={decimal(summary.averageDelay)}
            unit="m"
            icon={<Timer />}
            href={href("/missions")}
            accent
          >
            <MiniTrend
              values={delayTrend}
              label="Average delivery delay by departure hour"
              height={35}
              color={ink}
              bars
            />
          </Metric>
          <Metric
            label="Deliveries today"
            value={robotFleetCompact(summary.complete.length)}
            unit=""
            icon={<Package />}
            href={href("/missions")}
          >
            <MiniTrend values={trend} label="Runs dispatched by hour" height={35} color={ink} />
          </Metric>
          <Metric
            label="Avg. battery health"
            value={decimal(summary.averageBatteryHealth)}
            unit="%"
            icon={<Battery />}
            href={href("/maintenance")}
          >
            <div
              className="robot-dash-battery-ticks"
              role="img"
              aria-label={`${summary.packsDueForSwap} packs below 80 percent battery health`}
            >
              {book.robots.map((robot) => (
                <i
                  key={robot.id}
                  style={{
                    background: robot.batteryHealthBps < 8000 ? yellow : ink,
                    opacity: robot.batteryHealthBps / 10000,
                  }}
                />
              ))}
            </div>
          </Metric>
        </div>
        <Performance book={book} href={href} />
      </div>
      <DeliveryTracker book={book} href={href} />
    </div>
  );
}

function Throughput({ book, href }: { book: RobotFleetBook; href: Href }) {
  const hourly = robotHourly(book),
    summary = readRobotDashboard(book),
    zones = robotZoneMetrics(book);
  const [selected, setSelected] = useState(
    Math.max(
      0,
      hourly.findIndex((hour) => hour.current),
    ),
  );
  const peak = hourly.reduce(
    (best, hour) => (hour.done + hour.planned > best.done + best.planned ? hour : best),
    hourly[0],
  );
  const current = hourly[selected];
  const today = robotMissionsToday(book);
  return (
    <div className="robot-dash-throughput">
      <Panel
        title="Runs by hour"
        action={
          <span className="robot-dash-legend">
            <i />
            Done <i />
            This hour <i />
            Planned
          </span>
        }
        footer={
          <>
            <span aria-live="polite">
              {current.label} · <strong>{current.done}</strong> dispatched ·{" "}
              <strong>{current.planned}</strong> planned
            </span>
            <a className="robot-dash-pill" href={href("/missions")}>
              Plan the peak
            </a>
          </>
        }
      >
        <div className="robot-dash-inline-facts">
          <span>
            <Package />
            <strong>{summary.complete.length}</strong> completed so far
          </span>
          <span>
            <Gauge />
            <strong>{peak.done + peak.planned}</strong> busiest, {peak.label}
          </span>
          <span>
            <Clock3 />
            <strong>{summary.pending.length}</strong> still planned
          </span>
        </div>
        <DotColumns
          unitLabel="Runs by departure hour"
          selected={selected}
          onSelect={setSelected}
          columns={hourly.map((hour) => ({
            label: hour.label,
            shortLabel: `${hour.hour > 12 ? hour.hour - 12 : hour.hour}${hour.hour < 12 ? "a" : "p"}`,
            name: `${hour.label}: ${hour.done} dispatched, ${hour.planned} planned`,
            forecast: hour.hour > new Date(book.asOf).getUTCHours(),
            values: [
              { value: hour.done, color: teal },
              { value: hour.planned, color: yellow },
            ],
          }))}
        />
      </Panel>
      <div className="robot-dash-two-columns">
        <Panel
          title="Runs by zone"
          footer={
            <span>
              {zones.filter((zone) => zone.onTime !== null && zone.onTime < 90).length} zones under
              90% on time
            </span>
          }
        >
          <div className="robot-dash-zone-heading">
            <span>Zone</span>
            <span>Active runs</span>
            <span>On time</span>
          </div>
          {zones.map((zone) => (
            <a key={zone.id} className="robot-dash-zone-row" href={href(`/map?zone=${zone.id}`)}>
              <span>{zone.name}</span>
              <span>
                <i
                  style={{
                    width: `${Math.max(3, (zone.active / Math.max(1, ...zones.map((row) => row.active))) * 100)}%`,
                  }}
                />
                <strong>{zone.active}</strong>
              </span>
              <span>{zone.onTime === null ? "—" : pct(zone.onTime)}</span>
            </a>
          ))}
        </Panel>
        <Panel
          title="Hub utilisation"
          footer={
            <a href={href("/settings")}>
              Manage hubs and charging capacity <ArrowUpRight />
            </a>
          }
        >
          {book.hubs.map((hub) => {
            const robots = book.robots.filter((robot) => robot.hubId === hub.id),
              charging = robots.filter((robot) => robot.status === "charging").length,
              free = Math.max(0, hub.chargers - charging);
            return (
              <div className="robot-dash-hub-row" key={hub.id}>
                <div>
                  <strong>{hub.name}</strong>
                  <span>
                    <Bot />
                    {robots.length} robots · {decimal(robots.length / hub.docks)} per dock
                  </span>
                </div>
                <div>
                  <span
                    className="robot-dash-hub-ticks"
                    aria-label={`${free} of ${hub.chargers} chargers free`}
                  >
                    {Array.from({ length: hub.chargers }, (_, index) => (
                      <i
                        key={index}
                        style={{ background: index < free ? teal : "var(--robot-dash-faint)" }}
                      />
                    ))}
                  </span>
                  <span>
                    <strong>{free} free</strong> of {hub.chargers} chargers
                  </span>
                </div>
              </div>
            );
          })}
        </Panel>
      </div>
      <Panel title="Cargo mix" action={<span>{today.length} runs today</span>}>
        <div className="robot-dash-cargo-bar" role="img" aria-label="Cargo mix by number of runs">
          {["Groceries", "Parcels", "Retail", "Pharmacy", "Meals"].map((cargo, index) => (
            <span
              key={cargo}
              style={{
                flex: today.filter((mission) => mission.cargo === cargo).length,
                opacity: 1 - index * 0.15,
              }}
            />
          ))}
        </div>
        <div className="robot-dash-cargo-labels">
          {["Groceries", "Parcels", "Retail", "Pharmacy", "Meals"].map((cargo) => (
            <div key={cargo}>
              <strong>{cargo}</strong>
              <span>
                {today.filter((mission) => mission.cargo === cargo).length} runs ·{" "}
                {today
                  .filter((mission) => mission.cargo === cargo)
                  .reduce((sum, mission) => sum + mission.units, 0)}{" "}
                units
              </span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function IssueFlow({ book }: { book: RobotFleetBook }) {
  const pattern = useId().replaceAll(":", "");
  const metrics = robotInsightMetrics(book);
  const [selected, setSelected] = useState<RobotIssueSource | null>(null);
  const [role, setRole] = useState<RobotSupportRole | null>(null);
  const active = metrics.issues.filter(
    (issue) => (!selected || issue.source === selected) && (!role || issue.role === role),
  );
  return (
    <div className="robot-dash-flow">
      <svg
        viewBox="0 0 800 340"
        preserveAspectRatio="none"
        role="img"
        aria-label={`Issue distribution: ${metrics.sources.map((source) => `${source.name} ${source.count}`).join(", ")}. ${metrics.roles.map((row) => `${row.name} ${row.count}`).join(", ")}.`}
      >
        <defs>
          <ReuiStripePattern
            id={pattern}
            color={ink}
            backgroundOpacity={0.02}
            strokeOpacity={0.4}
          />
        </defs>
        {metrics.links.map((link) => {
          const from = metrics.sources.findIndex((source) => source.name === link.source),
            to = metrics.roles.findIndex((row) => row.name === link.role);
          const sourceY = 45 + from * 60,
            targetY = 55 + to * 100;
          return link.count > 0 ? (
            <path
              key={`${link.source}-${link.role}`}
              d={`M290 ${sourceY} C395 ${sourceY},405 ${targetY},510 ${targetY}`}
              stroke={to === 2 ? pink : to === 1 ? yellow : "var(--robot-dash-faint)"}
              strokeWidth={link.count * 3}
              fill="none"
              opacity={
                (!selected || selected === link.source) && (!role || role === link.role) ? 0.6 : 0.1
              }
            />
          ) : null;
        })}
        {metrics.sources.map((source, index) => (
          <rect
            key={source.name}
            x="0"
            y={31 + index * 60}
            width={Math.max(
              2,
              (source.count / Math.max(1, ...metrics.sources.map((row) => row.count))) * 275,
            )}
            height="9"
            rx="2"
            fill={selected === source.name || (!selected && index === 0) ? ink : `url(#${pattern})`}
          />
        ))}
        {metrics.roles.map((row, index) => (
          <rect
            key={row.name}
            x="510"
            y={40 + index * 100}
            width={Math.max(
              2,
              (row.count / Math.max(1, ...metrics.roles.map((item) => item.count))) * 280,
            )}
            height="9"
            rx="2"
            fill={index === 0 ? ink : `url(#${pattern})`}
          />
        ))}
      </svg>
      <div className="robot-dash-flow-sources">
        {metrics.sources.map((source) => (
          <button
            key={source.name}
            aria-pressed={selected === source.name}
            onClick={() => setSelected((current) => (current === source.name ? null : source.name))}
          >
            <strong className="robot-dash-flow-name">{source.name}</strong>
            <span>
              {source.count} ·{" "}
              {metrics.issues.length ? pct((source.count / metrics.issues.length) * 100) : "0%"}
            </span>
          </button>
        ))}
      </div>
      <div className="robot-dash-flow-roles">
        {metrics.roles.map((row) => (
          <button
            key={row.name}
            aria-pressed={role === row.name}
            onClick={() => setRole((current) => (current === row.name ? null : row.name))}
          >
            <strong className="robot-dash-flow-name">{row.name}</strong>
            <span>{row.count} issues</span>
            <Badge variant={row.shortMinutes ? "warning-light" : "success-light"}>
              {decimal((row.shortMinutes || row.spareMinutes) / 60)} h{" "}
              {row.shortMinutes ? "short" : "spare"}
            </Badge>
          </button>
        ))}
      </div>
      <p className="robot-dash-flow-status" aria-live="polite">
        {selected ?? "All sources"} → {role ?? "all support roles"}: {active.length} issues ·{" "}
        {decimal(active.reduce((sum, issue) => sum + issue.minutes, 0) / 60)} robot-hours
      </p>
    </div>
  );
}

function Insights({ book, href }: { book: RobotFleetBook; href: Href }) {
  const metrics = robotInsightMetrics(book);
  const [deferred, setDeferred] = useState<string[]>([]);
  const totalNeeded = metrics.roles.reduce((sum, role) => sum + role.neededMinutes, 0),
    totalAvailable = metrics.roles.reduce((sum, role) => sum + role.availableMinutes, 0);
  const recommendations: {
    id: string;
    value: string;
    unit: string;
    title: string;
    body: string;
    url: string;
  }[] = metrics.roles
    .filter((role) => role.shortMinutes > 0)
    .sort((left, right) => right.shortMinutes - left.shortMinutes)
    .slice(0, 2)
    .map((role) => ({
      id: role.name,
      value: decimal(role.shortMinutes / 60),
      unit: "h",
      title: `${role.name} short today`,
      body: `${role.count} issues need ${decimal(role.neededMinutes / 60)} hours. Add ${Math.ceil(role.shortMinutes / 240)} four-hour support blocks.`,
      url: "/settings?tab=team",
    }));
  const leading = [...metrics.sources].sort((left, right) => right.count - left.count)[0];
  if (leading && leading.count > 0)
    recommendations.push({
      id: "leading-source",
      value: metrics.issues.length
        ? String(Math.round((leading.count / metrics.issues.length) * 100))
        : "0",
      unit: "%",
      title: `${leading.name} leads`,
      body: `${leading.count} of ${metrics.issues.length} issues started here. Review the routes and support notes.`,
      url: "/alerts",
    });
  return (
    <div className="robot-dash-insights">
      <Panel
        title="Issue distribution"
        action={<span>Today, {metrics.issues.length} issues</span>}
        footer={
          <>
            <span>
              {leading?.count ? leading.name : "No issues"} ·{" "}
              {decimal(Math.max(0, totalNeeded - totalAvailable) / 60)} h net support gap
            </span>
            <a className="robot-dash-pill" href={href("/alerts")}>
              Review issues
            </a>
          </>
        }
      >
        <div className="robot-dash-flow-heading">
          <span>Source · {metrics.sources.length} kinds</span>
          <span>Handled by · {metrics.roles.length} roles</span>
        </div>
        <IssueFlow book={book} />
      </Panel>
      <div className="robot-dash-recommendations">
        {recommendations
          .filter((item) => !deferred.includes(item.id))
          .map((item, index) => (
            <Frame
              dense
              key={item.id}
              className={`robot-dash-recommendation ${index === 0 ? "robot-dash-recommendation-accent" : ""}`}
            >
              <FramePanel fit>
                <span>
                  <Sparkles />
                  Fleet assistant
                </span>
                <strong>
                  {item.value}
                  <small>{item.unit}</small>
                </strong>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
                <div>
                  <Button
                    variant="ghost"
                    onClick={() => setDeferred((current) => [...current, item.id])}
                  >
                    Later
                  </Button>
                  <Button variant="secondary" asChild>
                    <a href={href(item.url)}>Review</a>
                  </Button>
                </div>
              </FramePanel>
            </Frame>
          ))}
      </div>
      {deferred.length > 0 && (
        <Button variant="ghost" className="robot-dash-restore" onClick={() => setDeferred([])}>
          Restore {deferred.length} deferred recommendation{deferred.length === 1 ? "" : "s"}
        </Button>
      )}
      <div className="robot-dash-two-columns">
        <Panel title="Staffing" action={<span>Today’s issue demand</span>}>
          <div className="robot-dash-inline-facts">
            <span>{decimal(totalNeeded / 60)} h needed</span>
            <span>{decimal(totalAvailable / 60)} h staffed</span>
          </div>
          {metrics.roles.map((role) => (
            <div key={role.name} className="robot-dash-staffing-row">
              <div>
                <strong>{role.name}</strong>
                <span>
                  {decimal(role.availableMinutes / 60)} of {decimal(role.neededMinutes / 60)} h
                </span>
              </div>
              <div className="robot-dash-staffing-bar">
                <i
                  style={{
                    width: `${Math.min(100, (role.availableMinutes / Math.max(1, role.neededMinutes)) * 100)}%`,
                    background: role.shortMinutes ? yellow : teal,
                  }}
                />
              </div>
              <span>
                {role.shortMinutes
                  ? `${decimal(role.shortMinutes / 60)} h short`
                  : `${decimal(role.spareMinutes / 60)} h spare`}
              </span>
            </div>
          ))}
        </Panel>
        <Panel title="Robot-hours lost" action={<span>Across today’s issues</span>}>
          <div className="robot-dash-lost-values">
            <strong>
              {decimal(metrics.lostMinutes / 60)}
              <small>h</small>
            </strong>
            <strong>
              {robotFleetMoney(Math.round((metrics.lostMinutes / 60) * book.costPerRobotHourCents))}
            </strong>
          </div>
          <p className="robot-dash-muted">
            {robotFleetMoney(book.costPerRobotHourCents)} per robot-hour · {metrics.issues.length}{" "}
            issues ·{" "}
            {metrics.issues.length ? Math.round(metrics.lostMinutes / metrics.issues.length) : 0}{" "}
            min per issue
          </p>
          {metrics.sources.map((source) => {
            const minutes = metrics.issues
              .filter((issue) => issue.source === source.name)
              .reduce((sum, issue) => sum + issue.minutes, 0);
            return (
              <div className="robot-dash-lost-row" key={source.name}>
                <span>{source.name}</span>
                <i
                  style={{
                    width: `${Math.max(2, (minutes / Math.max(1, metrics.lostMinutes)) * 100)}%`,
                  }}
                />
                <strong>{decimal(minutes / 60)} h</strong>
              </div>
            );
          })}
        </Panel>
      </div>
    </div>
  );
}

export function RobotFleetDashboard({ book, href }: { book: RobotFleetBook; href: Href }) {
  const [tab, setTab] = useState("Operations");
  return (
    <section className="robot-dashboard" aria-label="Robot fleet dashboard">
      <h1 className="sr-only">Fleet dashboard</h1>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="robot-dashboard-tabs" aria-label="Dashboard sections">
          {["Operations", "Throughput", "Insights"].map((name) => (
            <TabsTrigger key={name} value={name}>
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="robot-dashboard-surface">
          <TabsContent value="Operations">
            <Operations book={book} href={href} />
          </TabsContent>
          <TabsContent value="Throughput">
            <Throughput book={book} href={href} />
          </TabsContent>
          <TabsContent value="Insights">
            <Insights book={book} href={href} />
          </TabsContent>
        </div>
      </Tabs>
    </section>
  );
}
