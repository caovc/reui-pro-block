import { useState } from "react";
import { CirclePause, CornerDownLeft, Play, Plus, Search, ShieldCheck, Signal } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";
import { Frame, FramePanel } from "@/components/reui/frame";
import { ChartContainer } from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { type DomainField } from "@/blocks/data/grid-advanced-model-grid";
import { type FleetRobot, type RobotFleetBook, type RobotMission } from "./robot-fleet-model";
import { type FleetData, type RunFleetCommand } from "./robot-fleet-state";
import {
  RobotFleetChoices,
  RobotFleetDateLabel,
  RobotFleetDetail,
  RobotFleetEmpty,
  RobotFleetLink,
  RobotFleetPage,
  RobotFleetPanel,
  RobotFleetPortrait,
  RobotFleetRecordGrid,
  RobotFleetRobotFacts,
  RobotFleetSelect,
  RobotFleetStatus,
  type RobotHref,
} from "./robot-fleet-ui";
import "./robot-fleet-robots.css";

export function RobotFleetRobotActions({
  robot,
  run,
}: {
  robot: FleetRobot;
  run: RunFleetCommand;
}) {
  return (
    <div className="robot-fleet-actions">
      <Button
        variant="outline"
        disabled={!["on-run", "paused"].includes(robot.status)}
        onClick={() =>
          run({
            type: "robot",
            id: robot.id,
            action: robot.status === "paused" ? "resume" : "pause",
          })
        }
      >
        {robot.status === "paused" ? <Play /> : <CirclePause />}
        {robot.status === "paused" ? "Resume" : "Pause"}
      </Button>
      <Button
        variant="outline"
        disabled={!["on-run", "paused", "idle"].includes(robot.status)}
        onClick={() => run({ type: "robot", id: robot.id, action: "return" })}
      >
        <CornerDownLeft />
        Return
      </Button>
    </div>
  );
}

function AddRobot({
  book,
  run,
  onClose,
  returnFocus,
}: {
  book: RobotFleetBook;
  run: RunFleetCommand;
  onClose: () => void;
  returnFocus: HTMLElement;
}) {
  const [name, setName] = useState("");
  const [model, setModel] = useState("Courier Mini");
  const [hubId, setHubId] = useState(book.hubs[0]?.id ?? "");
  const duplicate = book.robots.some((row) => row.name.toLowerCase() === name.trim().toLowerCase());
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="reui-reference robot-fleet-form-dialog"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (returnFocus.isConnected) returnFocus.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Add robot</DialogTitle>
          <DialogDescription>Name a courier and choose its home site.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (run({ type: "robot-add", name, model, hubId })) onClose();
          }}
        >
          <label className="robot-fleet-field">
            Name
            <Input
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={40}
              placeholder="e.g. Willow 19"
              aria-invalid={duplicate}
            />
          </label>
          {duplicate && (
            <p role="alert" className="robot-fleet-form-error">
              A robot with this name already exists.
            </p>
          )}
          <RobotFleetSelect
            label="Model"
            value={model}
            onChange={setModel}
            options={["Courier Mini", "Courier Plus"].map((value) => ({ value, label: value }))}
          />
          <RobotFleetSelect
            label="Home hub"
            value={hubId}
            onChange={setHubId}
            options={book.hubs.map((row) => ({ value: row.id, label: row.name }))}
          />
          <footer>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!name.trim() || duplicate || !hubId}>
              Add robot
            </Button>
          </footer>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RobotFleetRobots({
  book,
  href,
  run,
}: {
  book: RobotFleetBook;
  href: RobotHref;
  run: RunFleetCommand;
}) {
  const [tab, setTab] = useState("Fleet");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [formTrigger, setFormTrigger] = useState<HTMLElement | null>(null);
  const shown = book.robots.filter(
    (row) =>
      `${row.name} ${row.model} ${book.hubs.find((hub) => hub.id === row.hubId)?.name}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (filter === "All" ||
        (filter === "Active" && ["on-run", "returning"].includes(row.status)) ||
        (filter === "Idle" && row.status === "idle") ||
        (filter === "Charging" && row.status === "charging") ||
        (filter === "Needs attention" &&
          ["paused", "fault", "maintenance", "offline"].includes(row.status))),
  );
  const active = book.robots.filter((row) => ["on-run", "returning"].includes(row.status)).length;
  const idle = book.robots.filter((row) => row.status === "idle").length;
  const charging = book.robots.filter((row) => row.status === "charging").length;
  const attention = book.robots.length - active - idle - charging;
  const healthFields: DomainField<FleetRobot>[] = [
    {
      id: "name",
      title: "Robot",
      value: (row) => row.name,
      render: (row) => <RobotFleetLink href={href(`/robots/${row.id}`)}>{row.name}</RobotFleetLink>,
      size: 150,
    },
    {
      id: "status",
      title: "Status",
      value: (row) => row.status,
      render: (row) => <RobotFleetStatus status={row.status} />,
      size: 110,
    },
    {
      id: "battery",
      title: "Battery",
      value: (row) => row.batteryBps,
      render: (row) => <span>{Math.round(row.batteryBps / 100)}%</span>,
      size: 90,
    },
    {
      id: "batteryHealth",
      title: "Pack health",
      value: (row) => row.batteryHealthBps,
      render: (row) => <span>{Math.round(row.batteryHealthBps / 100)}%</span>,
      size: 100,
    },
    {
      id: "motor",
      title: "Motor",
      value: (row) => row.motorF,
      render: (row) => (
        <span className={row.motorF > 160 ? "robot-fleet-warning" : ""}>{row.motorF}°F</span>
      ),
      size: 80,
    },
    {
      id: "signal",
      title: "Signal",
      value: (row) => row.signalBps,
      render: (row) => `${Math.round(row.signalBps / 100)}%`,
      size: 80,
    },
  ];
  const firmwareFields: DomainField<FleetRobot>[] = [
    healthFields[0],
    healthFields[1],
    { id: "model", title: "Model", value: (row) => row.model, size: 140 },
    { id: "firmware", title: "Firmware", value: (row) => row.firmware, size: 100 },
    {
      id: "update",
      title: "Release 3.9.2",
      value: (row) => (row.firmware === "3.9.2" ? "Up to date" : "Update available"),
      render: (row) =>
        row.firmware === "3.9.2" ? (
          <span className="robot-fleet-firmware-current">
            <ShieldCheck />
            Up to date
          </span>
        ) : (
          <Button
            size="sm"
            variant="outline"
            disabled={!["idle", "charging", "maintenance"].includes(row.status)}
            onClick={() => run({ type: "firmware", ids: [row.id] })}
          >
            Update firmware
          </Button>
        ),
      size: 160,
    },
  ];
  return (
    <RobotFleetPage
      title="Robots"
      tab={tab}
      tabs={["Fleet", "Health", "Firmware"]}
      onTabChange={setTab}
    >
      <RobotFleetPanel
        title="Fleet status"
        action={<span>{book.robots.length} robots</span>}
        footer={
          <>
            <span>
              {book.robots.length ? Math.round((active / book.robots.length) * 100) : 0}% active ·{" "}
              {attention} need attention
            </span>
            <a href={href("/alerts")}>Open alerts</a>
          </>
        }
      >
        <div className="robot-fleet-status-summary">
          {[
            ["Active", active],
            ["Idle", idle],
            ["Charging", charging],
            ["Needs attention", attention],
          ].map(([label, count]) => (
            <div key={label}>
              <span>{label}</span>
              <strong>
                {count}
                <small>
                  {book.robots.length ? Math.round((Number(count) / book.robots.length) * 100) : 0}%
                </small>
              </strong>
            </div>
          ))}
        </div>
        <div
          className="robot-fleet-distribution"
          role="img"
          aria-label={`${active} active (on a run or returning), ${idle} idle, ${charging} charging, ${attention} need attention`}
        >
          {[
            [active, "#00cbb5"],
            [idle, "#a69baa"],
            [charging, "#d2cad6"],
            [attention, "#ff9db1"],
          ].map(([count, color], index) => (
            <span key={index} style={{ flexGrow: Number(count), background: String(color) }} />
          ))}
        </div>
        <div className="robot-fleet-status-legend">
          {[
            ["Active", active],
            ["Idle", idle],
            ["Charging", charging],
            ["Needs attention", attention],
          ].map(([label, count]) => (
            <span key={label}>
              {label} <b>{count}</b>
            </span>
          ))}
        </div>
      </RobotFleetPanel>
      <div className="robot-fleet-section-heading robot-fleet-robots-heading">
        <p>
          <strong>Robots</strong> {shown.length} of {book.robots.length} listed
        </p>
        <Button onClick={(event) => setFormTrigger(event.currentTarget)}>
          <Plus />
          Add robot
        </Button>
      </div>
      <div className="robot-fleet-list-controls">
        <RobotFleetChoices
          label="Robot status filter"
          value={filter}
          options={["All", "Active", "Idle", "Charging", "Needs attention"]}
          onChange={setFilter}
        />
        <div className="robot-fleet-search">
          <Search />
          <Input
            aria-label="Search robots"
            placeholder="Search robots or hubs…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>
      {tab === "Fleet" ? (
        <div className="robot-fleet-robot-cards">
          {shown.map((robot) => (
            <Frame key={robot.id} dense className="robot-fleet-robot-card">
              <FramePanel fit>
                <a
                  href={href(`/robots/${robot.id}`)}
                  className="robot-fleet-portrait-link"
                  aria-label={`View ${robot.name}`}
                >
                  <RobotFleetPortrait robot={robot} />
                </a>
                <div className="robot-fleet-robot-card-info">
                  <div>
                    <RobotFleetLink href={href(`/robots/${robot.id}`)}>{robot.name}</RobotFleetLink>
                    <RobotFleetStatus status={robot.status} />
                  </div>
                  <p className="robot-fleet-robot-model">
                    {robot.model} · {book.hubs.find((hub) => hub.id === robot.hubId)?.name}
                  </p>
                  <a className="robot-fleet-track-link" href={href(`/map?robot=${robot.id}`)}>
                    Track robot
                  </a>
                  <RobotFleetRobotFacts robot={robot} />
                </div>
                <div
                  className="robot-fleet-card-battery"
                  role="img"
                  aria-label={`${robot.name} battery ${Math.round(robot.batteryBps / 100)} percent`}
                >
                  <span>
                    Battery{" "}
                    <b>
                      {Math.round(robot.batteryBps / 100)}
                      <small>%</small>
                    </b>
                  </span>
                  <div>
                    {Array.from({ length: 40 }, (_, i) => (
                      <i key={i} data-filled={i < Math.round(robot.batteryBps / 250)} />
                    ))}
                  </div>
                  <small>Current charge</small>
                </div>
              </FramePanel>
            </Frame>
          ))}
        </div>
      ) : (
        <RobotFleetPanel title={`${tab} · ${shown.length}`}>
          <RobotFleetRecordGrid
            key={tab}
            title={`${tab} robots`}
            rows={shown}
            fields={tab === "Health" ? healthFields : firmwareFields}
          />
        </RobotFleetPanel>
      )}
      {!shown.length && <RobotFleetEmpty title="No robots match these filters" />}
      {tab === "Firmware" && (
        <p className="robot-fleet-muted">
          Updates are available while a robot is idle, charging or in maintenance.
        </p>
      )}
      {formTrigger && (
        <AddRobot
          book={book}
          run={run}
          returnFocus={formTrigger}
          onClose={() => setFormTrigger(null)}
        />
      )}
    </RobotFleetPage>
  );
}

function RobotTelemetry({ robot }: { robot: FleetRobot }) {
  const data = Array.from({ length: 18 }, (_, index) => ({
    minute: index - 17,
    motor:
      index === 17
        ? robot.motorF
        : Math.max(65, robot.motorF - 12 + Math.round(Math.sin(index / 2) * 8) + index / 2),
    signal:
      index === 17
        ? robot.signalBps / 100
        : Math.max(0, Math.min(100, robot.signalBps / 100 - 8 + Math.sin(index * 1.2) * 7)),
  }));
  const speed = robot.speedTenthsMph / 10;
  const angle = Math.PI + (speed / 6) * Math.PI;
  return (
    <div className="robot-fleet-telemetry-grid">
      <RobotFleetPanel title="Battery">
        <div
          className="robot-fleet-battery-cells"
          role="img"
          aria-label={`${Math.round(robot.batteryBps / 100)} percent charge, ${Math.round(robot.batteryHealthBps / 100)} percent battery health`}
        >
          {Array.from({ length: 40 }, (_, index) => (
            <i key={index} data-filled={index < Math.round(robot.batteryBps / 250)} />
          ))}
        </div>
        <div className="robot-fleet-telemetry-readout">
          <b>
            {Math.round(robot.batteryBps / 100)}
            <small>%</small>
          </b>
          <span>{Math.round(robot.batteryHealthBps / 100)}% pack health</span>
        </div>
      </RobotFleetPanel>
      <RobotFleetPanel title="Motor temperature">
        <ChartContainer
          config={{ motor: { label: "Motor temperature", color: "#ff8a5b" } }}
          className="robot-fleet-motor-chart"
          aria-label={`Motor ${robot.motorF} degrees Fahrenheit, high temperature limit 160 degrees`}
        >
          <AreaChart data={data} margin={{ top: 12, right: 8, bottom: 0, left: -25 }}>
            <CartesianGrid vertical={false} stroke="var(--fleet-line)" />
            <XAxis dataKey="minute" hide />
            <YAxis
              fontSize={9}
              domain={[60, 180]}
              ticks={[80, 120, 160]}
              tickLine={false}
              axisLine={false}
            />
            <ReferenceLine y={160} stroke="#ff5d84" strokeDasharray="3 3" />
            <Area
              dataKey="motor"
              type="monotone"
              stroke="#ff8a5b"
              fill="#ff8a5b33"
              isAnimationActive={false}
            />
          </AreaChart>
        </ChartContainer>
        <div className="robot-fleet-telemetry-readout">
          <b>
            {robot.motorF}
            <small>°F</small>
          </b>
          <span>160°F limit</span>
        </div>
      </RobotFleetPanel>
      <RobotFleetPanel title="Speed">
        <svg
          className="robot-fleet-speed-chart"
          viewBox="0 0 260 140"
          role="img"
          aria-label={`Speed ${speed} miles per hour on a zero to six scale`}
        >
          <path
            d="M25 120A105 105 0 0 1 235 120"
            fill="none"
            stroke="var(--fleet-wash)"
            strokeWidth="17"
          />
          {[0, 1, 2, 3, 4, 5, 6].map((value) => {
            const a = Math.PI + (value / 6) * Math.PI;
            return (
              <g key={value}>
                <line
                  x1={130 + Math.cos(a) * 96}
                  y1={120 + Math.sin(a) * 96}
                  x2={130 + Math.cos(a) * 108}
                  y2={120 + Math.sin(a) * 108}
                  stroke="var(--fleet-muted)"
                />
                <text
                  x={130 + Math.cos(a) * 78}
                  y={124 + Math.sin(a) * 78}
                  textAnchor="middle"
                  fontSize="10"
                  fill="var(--fleet-muted)"
                >
                  {value}
                </text>
              </g>
            );
          })}
          <line
            x1="130"
            y1="120"
            x2={130 + Math.cos(angle) * 73}
            y2={120 + Math.sin(angle) * 73}
            stroke="#00bca8"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="130" cy="120" r="7" fill="#00bca8" />
        </svg>
        <div className="robot-fleet-telemetry-readout">
          <b>
            {speed.toFixed(1)}
            <small>mph</small>
          </b>
          <span>6 mph limit</span>
        </div>
      </RobotFleetPanel>
      <RobotFleetPanel title="Signal">
        <div
          className="robot-fleet-signal-chart"
          role="img"
          aria-label={`Signal strength ${Math.round(robot.signalBps / 100)} percent`}
        >
          {data.map((row) => (
            <i key={row.minute} style={{ height: `${row.signal}%` }} />
          ))}
        </div>
        <div className="robot-fleet-telemetry-readout">
          <b>
            {Math.round(robot.signalBps / 100)}
            <small>%</small>
          </b>
          <span>
            <Signal />
            Fleet link
          </span>
        </div>
      </RobotFleetPanel>
    </div>
  );
}

export function RobotFleetRobotDetail({
  data,
  robot,
  href,
  run,
}: {
  data: FleetData;
  robot: FleetRobot;
  href: RobotHref;
  run: RunFleetCommand;
}) {
  const [section, setSection] = useState("Overview");
  const { book } = data;
  const missions = book.missions
    .filter((row) => row.robotId === robot.id)
    .sort((left, right) => right.departureAt.localeCompare(left.departureAt));
  const current = missions.find((row) => ["active", "paused"].includes(row.status));
  const fields: DomainField<RobotMission>[] = [
    {
      id: "id",
      title: "Run",
      value: (row) => row.id,
      render: (row) => <RobotFleetLink href={href(`/missions/${row.id}`)}>{row.id}</RobotFleetLink>,
      size: 180,
    },
    { id: "destination", title: "Destination", value: (row) => row.destination, size: 180 },
    {
      id: "date",
      title: "Departs",
      value: (row) => row.departureAt,
      render: (row) => <RobotFleetDateLabel value={row.departureAt} />,
      size: 110,
    },
    {
      id: "status",
      title: "Status",
      value: (row) => row.status,
      render: (row) => <RobotFleetStatus status={row.status} />,
      size: 110,
    },
  ];
  return (
    <RobotFleetDetail
      title="Robot"
      record={robot.id}
      section={section}
      sections={["Overview", "Telemetry", "Runs", "Maintenance"]}
      onSectionChange={setSection}
      closeHref={href("/robots")}
    >
      <div className="robot-fleet-section-heading">
        <div>
          <h2>{robot.name}</h2>
          <p>
            {robot.model} · {book.hubs.find((hub) => hub.id === robot.hubId)?.name}
          </p>
        </div>
        <RobotFleetStatus status={robot.status} />
      </div>
      {section === "Overview" && (
        <>
          <div className="robot-fleet-two-cols">
            <RobotFleetPanel title={robot.name}>
              <RobotFleetPortrait robot={robot} />
              <RobotFleetRobotActions robot={robot} run={run} />
            </RobotFleetPanel>
            <RobotFleetPanel title="Robot status">
              <RobotFleetRobotFacts robot={robot} />
              <dl className="robot-fleet-definition">
                <div>
                  <dt>Uptime</dt>
                  <dd>
                    {Math.floor(robot.uptimeMinutes / 60)}h {robot.uptimeMinutes % 60}m
                  </dd>
                </div>
                <div>
                  <dt>Battery health</dt>
                  <dd>{Math.round(robot.batteryHealthBps / 100)}%</dd>
                </div>
                <div>
                  <dt>Firmware</dt>
                  <dd>{robot.firmware}</dd>
                </div>
                <div>
                  <dt>Zone</dt>
                  <dd>{book.zones.find((zone) => zone.id === robot.zoneId)?.name}</dd>
                </div>
              </dl>
              <RobotFleetLink href={href(`/map?robot=${robot.id}`)}>Locate on map</RobotFleetLink>
            </RobotFleetPanel>
          </div>
          <RobotFleetPanel title="Current run">
            {current ? (
              <div className="robot-fleet-current-run">
                <div>
                  <RobotFleetLink href={href(`/missions/${current.id}`)}>
                    {current.id}
                  </RobotFleetLink>
                  <p>{current.destination}</p>
                </div>
                <RobotFleetStatus status={current.status} />
                <span>
                  {current.completedStops} / {current.stops} stops
                </span>
              </div>
            ) : (
              <RobotFleetEmpty
                title={robot.status === "returning" ? "Returning to home hub" : "No active run"}
              />
            )}
          </RobotFleetPanel>
        </>
      )}
      {section === "Telemetry" && <RobotTelemetry robot={robot} />}
      {section === "Runs" && (
        <RobotFleetPanel title={`Runs · ${missions.length}`}>
          <RobotFleetRecordGrid title={`Runs for ${robot.name}`} rows={missions} fields={fields} />
        </RobotFleetPanel>
      )}
      {section === "Maintenance" && (
        <RobotFleetPanel title="Work orders">
          {data.workOrders.some((row) => row.robotId === robot.id) ? (
            <div className="robot-fleet-issue-list">
              {data.workOrders
                .filter((row) => row.robotId === robot.id)
                .map((order) => (
                  <div key={order.id}>
                    <div>
                      <strong>{order.title}</strong>
                      <small>
                        {order.status} · {order.priority} priority · {order.hours}h
                      </small>
                    </div>
                    <RobotFleetLink href={href(`/maintenance?work=${order.id}`)}>
                      Review
                    </RobotFleetLink>
                  </div>
                ))}
            </div>
          ) : (
            <RobotFleetEmpty title="No work orders for this robot" />
          )}
        </RobotFleetPanel>
      )}
    </RobotFleetDetail>
  );
}
