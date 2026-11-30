import { useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Bot,
  Check,
  ChevronRight,
  Copy,
  PlugZap,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/template-progress";
import { MiniTrend } from "@/blocks/data/sparkline-primitives";
import {
  golfDocks,
  golfRobotDepartment,
  golfRobotDock,
  golfRobotLocation,
  releaseGolfRobot,
  sendGolfRobotToBarn,
  type GolfRobot,
} from "./golf-robot-fleet-model";
import {
  golfJobRange,
  golfRobotHours,
  updateGolfRobotCare,
  changeGolfWorkOrder,
} from "./golf-robot-fleet-operations-model";
import {
  OpsFrame,
  OpsPanel,
  OpsBadge,
  OpsMetric,
  OpsChoices,
  OpsSearch,
  OpsDialog,
  OpsInput,
  type GolfOperationsRuntime,
} from "./golf-robot-fleet-operations-ui";
const groups = ["Service", "Caddies", "Grounds", "Facility"];
const robotStatusOptions = ["All", "Working", "Ready", "Charging", "Down"];
function RobotCard({ robot, href }: { robot: GolfRobot; href: (path: string) => string }) {
  const filledSegments = Math.min(6, Math.max(0, Math.floor((robot.battery / 100) * 6)));
  return (
    <a className="golf-ops-robot-card" href={href(`/robots/${robot.id}`)}>
      <header>
        <span className="golf-ops-robot-icon">
          <Bot />
        </span>
        <div>
          <span>
            <strong>{robot.name}</strong> <small>{robot.id.replace("golf-robot-", "JD-")}</small>
          </span>
          <p>
            {robot.kind}, {golfRobotLocation(robot)}
          </p>
        </div>
        <OpsBadge
          tone={robot.status === "Down" ? "bad" : robot.status === "Charging" ? "muted" : "good"}
        >
          {robot.status}
        </OpsBadge>
      </header>
      <div className="golf-ops-robot-bottom">
        <p className="golf-ops-robot-task">{robot.task}</p>
        <Progress
          value={robot.battery}
          aria-label={`${robot.name} battery`}
          className="golf-ops-battery"
        >
          <span className="golf-ops-battery-value">{robot.battery}%</span>
          {/* Keep the free Progress range semantics; its battery skin has six discrete cells. */}
          <span className="golf-ops-battery-shape" aria-hidden="true">
            <span className="golf-ops-battery-segments">
              {Array.from({ length: 6 }, (_, index) => (
                <i
                  key={index}
                  className="golf-ops-battery-segment"
                  data-filled={index < filledSegments ? "true" : "false"}
                />
              ))}
            </span>
            <i className="golf-ops-battery-cap" />
          </span>
        </Progress>
      </div>
    </a>
  );
}
export function GolfRobotsPage(props: GolfOperationsRuntime) {
  const { book, operations, path, href, run } = props;
  const [tab, setTab] = useState("Fleet");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [detailTab, setDetailTab] = useState("Overview");
  const [repair, setRepair] = useState(false);
  const [resolution, setResolution] = useState("");
  const id = decodeURIComponent(path.split("/")[2] ?? "");
  const robot = id ? book.robots.find((r) => r.id === id) : null;
  const charging = book.robots.filter((r) => r.status === "Charging");
  const down = book.robots.filter((r) => r.status === "Down");
  const attention = operations.care.filter((c) => c.issue);
  const care = operations.care.find((c) => c.robotId === robot?.id);
  const jobs = operations.jobs.filter((j) => j.robotId === robot?.id);
  const current = jobs.find((j) => ["Running", "Stopped", "Paused"].includes(j.status));
  const work = operations.workOrders.find((w) => w.robotId === robot?.id && w.status !== "Done");
  const searchMatches = book.robots.filter(
    (r) => !search || `${r.name} ${r.kind} ${r.id}`.toLowerCase().includes(search.toLowerCase()),
  );
  const shown = searchMatches.filter((r) => filter === "All" || r.status === filter);
  const filterCounts = Object.fromEntries(
    robotStatusOptions.map((option) => [
      option,
      option === "All"
        ? searchMatches.length
        : searchMatches.filter((r) => r.status === option).length,
    ]),
  );
  const statusCount = (status: string) => book.robots.filter((r) => r.status === status).length;
  const summary = (
    <OpsPanel
      title={tab === "Charging" ? "Charging now" : tab === "Health" ? "Fleet health" : "The fleet"}
    >
      <div className="golf-ops-metrics">
        <OpsMetric value={statusCount("Working")} label="working" />
        <OpsMetric value={statusCount("Ready")} label="ready" />
        <OpsMetric value={charging.length} label="charging" />
        <OpsMetric value={down.length} label="down" />
      </div>
      <p className="golf-ops-footnote">54 robots · 15 kinds · Four physical charging stations</p>
    </OpsPanel>
  );
  const careControls = (r: GolfRobot) => (
    <div className="golf-ops-toolbar">
      <Button
        size="sm"
        variant="outline"
        onClick={() =>
          run(
            () => updateGolfRobotCare(book, r.id, "serviceBooked"),
            `${r.name}: service booking updated.`,
          )
        }
      >
        {operations.care.find((c) => c.robotId === r.id)?.serviceBooked ? (
          <>
            <Check />
            Service booked
          </>
        ) : (
          "Book service"
        )}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() =>
          run(
            () => updateGolfRobotCare(book, r.id, "firmwareQueued"),
            `${r.name}: firmware queue updated.`,
          )
        }
      >
        {operations.care.find((c) => c.robotId === r.id)?.firmwareQueued
          ? "Update queued for tonight"
          : "Queue update tonight"}
      </Button>
    </div>
  );
  return (
    <>
      <OpsFrame
        title={id ? (robot?.name ?? "Robot not found") : "Robots"}
        summary={
          id ? (
            <>
              <a href={href("/robots")}>
                <ArrowLeft />
                Robots
              </a>{" "}
              · {id.replace("golf-robot-", "JD-")}
            </>
          ) : (
            <>
              {book.robots.length} robots <span>·</span> {statusCount("Working")} working{" "}
              <span>·</span> {charging.length} charging <span>·</span> {down.length} down
            </>
          )
        }
        tabs={id ? ["Overview", "Jobs", "Service"] : ["Fleet", "Charging", "Health"]}
        tab={id ? detailTab : tab}
        onTabChange={id ? setDetailTab : setTab}
        aside={
          <>
            {robot ? (
              <>
                <OpsPanel title="Now">
                  {current ? (
                    <>
                      <h3>{current.title}</h3>
                      <p>{current.note || `Holes ${current.fromHole} to ${current.toHole}`}</p>
                      <Progress value={current.progress} aria-label="Current job completion">
                        <span>{current.progress}%</span>
                      </Progress>
                      <p>{golfJobRange(current)}</p>
                    </>
                  ) : (
                    <>
                      <h3>{robot.status}</h3>
                      <p>{robot.task}</p>
                    </>
                  )}
                </OpsPanel>
                <OpsPanel title="Care">
                  <dl className="golf-ops-dl">
                    <dt>Next service</dt>
                    <dd>in {150 - (golfRobotHours(robot) % 150)} h</dd>
                    <dt>Firmware</dt>
                    <dd>{robot.group === "Grounds" ? "Turf 2.10.3" : "Courier 4.2.1"}</dd>
                    <dt>Battery holds</dt>
                    <dd>
                      {Math.max(74, 100 - (Number(robot.id.replace(/\D/g, "")) % 24))}% of new
                    </dd>
                    <dt>Booking</dt>
                    <dd>{care?.serviceBooked ? "Service booked" : "Nothing booked"}</dd>
                  </dl>
                  {careControls(robot)}
                </OpsPanel>
              </>
            ) : (
              <>
                {summary}
                {tab === "Charging" && (
                  <OpsPanel title="Caddies for the next tee">
                    <OpsMetric
                      label="ready caddies"
                      value={
                        book.robots.filter((r) => r.group === "Caddies" && r.status === "Ready")
                          .length
                      }
                    />
                    <p>
                      {book.teeTimes
                        .filter((t) => t.minute >= 920 && t.status !== "Available")
                        .reduce((sum, t) => sum + t.caddies, 0)}{" "}
                      caddies booked in the remaining tee times.
                    </p>
                    <a href={href("/tee-sheet")}>
                      Open tee sheet
                      <ArrowUpRight />
                    </a>
                  </OpsPanel>
                )}
              </>
            )}
          </>
        }
      >
        {id ? (
          robot ? (
            <>
              {detailTab === "Overview" ? (
                <>
                  <OpsPanel
                    title={robot.kind}
                    actions={
                      <OpsBadge tone={robot.status === "Down" ? "bad" : "good"}>
                        {robot.status}
                      </OpsBadge>
                    }
                  >
                    <p>{golfRobotDepartment(robot)} fleet · Since February 2025</p>
                    <div className="golf-ops-detail-grid">
                      <div>
                        <span>Where</span>
                        <strong>{golfRobotLocation(robot)}</strong>
                      </div>
                      <div>
                        <span>Charge</span>
                        <strong>{robot.battery}%</strong>
                      </div>
                      <div>
                        <span>Charges at</span>
                        <strong>{golfRobotDock(robot).name}</strong>
                      </div>
                      <div>
                        <span>Hours run</span>
                        <strong>{golfRobotHours(robot).toLocaleString()} h</strong>
                      </div>
                    </div>
                    <div className="golf-ops-toolbar">
                      <Button
                        className="golf-accent"
                        onClick={() =>
                          robot.status === "Down"
                            ? setRepair(true)
                            : run(
                                () =>
                                  robot.bay === null
                                    ? sendGolfRobotToBarn(book, robot.id)
                                    : releaseGolfRobot(book, robot.id),
                                `${robot.name}: dock assignment changed.`,
                              )
                        }
                      >
                        {robot.status === "Down"
                          ? "Put back in service"
                          : robot.bay !== null
                            ? "Release from bay"
                            : "Send to charging"}
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => navigator.clipboard?.writeText(robot.id)}
                      >
                        <Copy />
                        Copy reference
                      </Button>
                    </div>
                  </OpsPanel>
                  <OpsPanel title="Battery today" actions={<small>6 AM to 6 PM</small>}>
                    <div className="golf-ops-battery-chart">
                      <MiniTrend
                        values={[
                          100,
                          94,
                          89,
                          76,
                          68,
                          Math.min(100, robot.battery + 10),
                          robot.battery,
                        ]}
                        color="#c8f446"
                        label={`${robot.name} battery during the day`}
                      />
                    </div>
                    <div className="golf-ops-metrics">
                      <OpsMetric label="Now" value={`${robot.battery}%`} />
                      <OpsMetric label="Low today" value={`${Math.max(0, robot.battery - 2)}%`} />
                      <OpsMetric label="On a bay" value={robot.bay !== null ? "Now" : "1 time"} />
                    </div>
                  </OpsPanel>
                </>
              ) : detailTab === "Jobs" ? (
                <OpsPanel title="Jobs today">
                  <div className="golf-ops-list">
                    {jobs.length
                      ? jobs.map((j) => (
                          <a className="golf-ops-linked-row" href={href("/course")} key={j.id}>
                            <span>
                              <strong>{j.title}</strong>
                              <small>
                                {golfJobRange(j)} · Holes {j.fromHole}–{j.toHole}
                              </small>
                            </span>
                            <OpsBadge tone={j.status === "Stopped" ? "bad" : "good"}>
                              {j.status}
                            </OpsBadge>
                            <span>{j.progress}%</span>
                            <ChevronRight />
                          </a>
                        ))
                      : book.requests
                          .filter((r) => r.robotId === robot.id)
                          .map((r) => (
                            <a
                              className="golf-ops-linked-row"
                              key={r.id}
                              href={href(`/requests/${r.id}`)}
                            >
                              <span>
                                <strong>
                                  {r.id} to {r.destination}
                                </strong>
                                <small>{r.items}</small>
                              </span>
                              <OpsBadge>{r.status}</OpsBadge>
                              <ChevronRight />
                            </a>
                          ))}
                    {!jobs.length && !book.requests.some((r) => r.robotId === robot.id) && (
                      <p>No jobs assigned today.</p>
                    )}
                  </div>
                </OpsPanel>
              ) : (
                <>
                  <OpsPanel title="Service record">
                    {care?.issue && (
                      <div className="golf-ops-care-issue">
                        <Wrench />
                        <div>
                          <h3>{care.issue}</h3>
                          <p>
                            {care.acknowledged
                              ? "Acknowledged by the duty team"
                              : "Needs a technician"}
                          </p>
                        </div>
                        <OpsBadge tone={care.severity === "Fault" ? "bad" : "late"}>
                          {care.severity}
                        </OpsBadge>
                      </div>
                    )}
                    {careControls(robot)}
                    {work && (
                      <a className="golf-ops-linked-row" href={href("/course")}>
                        <span>
                          <strong>{work.title}</strong>
                          <small>
                            {work.id} · {work.assignee || "Unassigned"}
                          </small>
                        </span>
                        <OpsBadge>{work.status}</OpsBadge>
                        <ArrowUpRight />
                      </a>
                    )}
                    <p className="golf-ops-footnote">
                      Book service before the interval expires. Firmware updates run after the last
                      group.
                    </p>
                  </OpsPanel>
                  <OpsPanel title="Battery care">
                    <OpsMetric
                      label="Capacity retained"
                      value={`${Math.max(74, 100 - (Number(robot.id.replace(/\D/g, "")) % 24))}%`}
                    />
                    <Button
                      variant="outline"
                      onClick={() =>
                        run(
                          () => updateGolfRobotCare(book, robot.id, "swapBooked"),
                          `${robot.name}: battery booking updated.`,
                        )
                      }
                    >
                      {care?.swapBooked ? "Battery swap booked" : "Book battery swap"}
                    </Button>
                  </OpsPanel>
                </>
              )}
            </>
          ) : (
            <OpsPanel title="Robot not found">
              <a href={href("/robots")}>Return to fleet</a>
            </OpsPanel>
          )
        ) : tab === "Fleet" ? (
          <>
            <div className="golf-ops-toolbar">
              <OpsChoices
                label="Robot status"
                value={filter}
                options={robotStatusOptions}
                onChange={setFilter}
                counts={filterCounts}
                countNoun="robots"
              />
              <OpsSearch label="Search robots" value={search} onChange={setSearch} />
            </div>
            {groups.map((group) => {
              const rows = shown.filter((r) => golfRobotDepartment(r) === group);
              return rows.length ? (
                <OpsPanel
                  key={group}
                  title={group}
                  actions={
                    <span>
                      {rows.length} <small>robots</small>
                    </span>
                  }
                >
                  <div className="golf-ops-robot-grid">
                    {rows.map((r) => (
                      <RobotCard key={r.id} robot={r} href={href} />
                    ))}
                  </div>
                </OpsPanel>
              ) : null;
            })}
            {!shown.length && <p className="golf-ops-empty">No robots match these filters.</p>}
          </>
        ) : tab === "Charging" ? (
          <>
            {golfDocks.map((dock) => {
              const occupied = book.robots.filter(
                (r) => r.bay !== null && r.bay > dock.start && r.bay <= dock.start + dock.capacity,
              );
              return (
                <OpsPanel
                  key={dock.id}
                  title={dock.name}
                  actions={
                    <small>
                      {occupied.length} of {dock.capacity} occupied
                    </small>
                  }
                >
                  <div className="golf-ops-bay-grid">
                    {Array.from({ length: dock.capacity }, (_, i) => {
                      const bay = dock.start + i + 1;
                      const occupant = occupied.find((r) => r.bay === bay);
                      return (
                        <div className={`golf-ops-bay ${occupant ? "occupied" : ""}`} key={bay}>
                          <span>
                            {dock.label} {i + 1}
                          </span>
                          {occupant ? (
                            <>
                              <a href={href(`/robots/${occupant.id}`)}>
                                <Bot />
                                {occupant.name}
                              </a>
                              <Progress
                                value={occupant.battery}
                                aria-label={`${occupant.name} battery`}
                              >
                                <span>{occupant.battery}%</span>
                              </Progress>
                              <small>{occupant.status}</small>
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={occupant.status === "Down"}
                                onClick={() =>
                                  run(
                                    () => releaseGolfRobot(book, occupant.id),
                                    `${occupant.name}: released from ${dock.name}.`,
                                  )
                                }
                              >
                                Release
                              </Button>
                            </>
                          ) : (
                            <>
                              <PlugZap />
                              <strong>Free</strong>
                              <small>First free bay is assigned on return</small>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </OpsPanel>
              );
            })}
          </>
        ) : (
          <>
            <OpsPanel title="Needs attention" actions={<small>{attention.length} open</small>}>
              <div className="golf-ops-care-list">
                {attention.map((item) => {
                  const r = book.robots.find((r) => r.id === item.robotId)!;
                  return (
                    <article key={item.robotId}>
                      <header>
                        <a href={href(`/robots/${r.id}`)}>
                          <strong>{r.name}</strong>
                          <small>
                            {r.id} · {golfRobotLocation(r)}
                          </small>
                        </a>
                        <OpsBadge tone={item.severity === "Fault" ? "bad" : "late"}>
                          {item.severity}
                        </OpsBadge>
                      </header>
                      <h3>{item.issue}</h3>
                      <p>{r.task}</p>
                      <footer>
                        <span>{item.acknowledged ? "Duty team assigned" : "Nobody on it yet"}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            run(
                              () => updateGolfRobotCare(book, r.id, "acknowledged"),
                              `${r.name}: attention assignment updated.`,
                            )
                          }
                        >
                          {item.acknowledged ? "Unassign" : "Acknowledge"}
                        </Button>
                        <a href={href(`/robots/${r.id}`)}>
                          Open
                          <ArrowUpRight />
                        </a>
                      </footer>
                    </article>
                  );
                })}
              </div>
            </OpsPanel>
            <OpsPanel title="Service intervals">
              <div className="golf-ops-list">
                {book.robots
                  .filter((_, i) => i % 9 === 0)
                  .map((r) => (
                    <div className="golf-ops-linked-row" key={r.id}>
                      <span>
                        <strong>{r.name}</strong>
                        <small>{golfRobotHours(r) % 150} of 150 h since last service</small>
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          run(
                            () => updateGolfRobotCare(book, r.id, "serviceBooked"),
                            `${r.name}: service booking updated.`,
                          )
                        }
                      >
                        {operations.care.find((c) => c.robotId === r.id)?.serviceBooked
                          ? "Booked"
                          : "Book in"}
                      </Button>
                    </div>
                  ))}
              </div>
            </OpsPanel>
            <OpsPanel title="Battery wear">
              <div className="golf-ops-list">
                {book.robots
                  .filter((r) => ["Shade", "Caddie 09"].includes(r.name))
                  .map((r) => (
                    <div className="golf-ops-linked-row" key={r.id}>
                      <span>
                        <strong>{r.name}</strong>
                        <small>Capacity below the club’s service target</small>
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          run(
                            () => updateGolfRobotCare(book, r.id, "swapBooked"),
                            `${r.name}: battery swap updated.`,
                          )
                        }
                      >
                        {operations.care.find((c) => c.robotId === r.id)?.swapBooked
                          ? "Swap booked"
                          : "Book swap"}
                      </Button>
                    </div>
                  ))}
              </div>
            </OpsPanel>
            <OpsPanel title="Firmware">
              <div className="golf-ops-list">
                {groups.map((group) => (
                  <div className="golf-ops-linked-row" key={group}>
                    <span>
                      <strong>
                        {group === "Service"
                          ? "Courier"
                          : group === "Caddies"
                            ? "Follow"
                            : group === "Grounds"
                              ? "Turf"
                              : "Keeper"}
                      </strong>
                      <small>
                        {book.robots.filter((r) => golfRobotDepartment(r) === group).length} robots
                        · Updates after play
                      </small>
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        run(
                          () =>
                            book.robots
                              .filter((r) => golfRobotDepartment(r) === group)
                              .reduce(
                                (next, r) => updateGolfRobotCare(next, r.id, "firmwareQueued"),
                                book,
                              ),
                          `${group}: firmware queue updated.`,
                        )
                      }
                    >
                      {book.robots
                        .filter((r) => golfRobotDepartment(r) === group)
                        .every(
                          (r) => operations.care.find((c) => c.robotId === r.id)?.firmwareQueued,
                        )
                        ? "Queued for tonight"
                        : "Queue update tonight"}
                    </Button>
                  </div>
                ))}
              </div>
            </OpsPanel>
          </>
        )}
      </OpsFrame>
      <OpsDialog
        title="Record repair and return to service"
        description="Describe the repair and physical test. Completing it resolves the linked fault and reopens the affected bunker."
        open={repair}
        onClose={() => setRepair(false)}
      >
        <OpsInput label="Repair and test" value={resolution} onChange={setResolution} />
        {work ? (
          <Button
            className="golf-accent"
            disabled={!resolution.trim()}
            onClick={() => {
              if (
                run(
                  () => changeGolfWorkOrder(book, work.id, "Done", resolution),
                  `${robot?.name}: repair recorded and returned to service.`,
                )
              ) {
                setRepair(false);
                setResolution("");
              }
            }}
          >
            Record repair
          </Button>
        ) : (
          <p>No open repair order. Open Course → Maintenance to create one.</p>
        )}
      </OpsDialog>
    </>
  );
}
