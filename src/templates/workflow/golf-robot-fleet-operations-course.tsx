import { useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, CloudSun, Flag, Plus } from "lucide-react";
import { Gantt } from "@/components/reui/gantt/gantt";
import { GanttView } from "@/components/reui/gantt/gantt-view";
import type { GanttEvent, GanttResource } from "@/components/reui/gantt/gantt-types";
import { Progress } from "@/components/ui/template-progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/reui/badge";
import courseArt from "./golf-robot-fleet-course.webp";
import {
  golfAsOf,
  golfClubName,
  golfNowMinute,
  golfRobotDepartment,
  golfTime,
  type GolfBook,
} from "./golf-robot-fleet-model";
import { readGolfAdmin } from "./golf-robot-fleet-admin-model";
import {
  changeGolfGroundJob,
  changeGolfWorkOrder,
  endGolfClosure,
  golfJobRange,
  golfHoleYards,
  saveGolfClosure,
  saveGolfGroundJob,
  saveGolfPin,
  saveGolfWorkOrder,
  type GolfClosure,
  type GolfGroundJob,
  type GolfPin,
  type GolfWorkOrder,
} from "./golf-robot-fleet-operations-model";
import {
  OpsFrame,
  OpsPanel,
  OpsBadge,
  OpsMetric,
  OpsChoices,
  OpsDialog,
  OpsInput,
  OpsNumber,
  OpsSelect,
  OpsDate,
  OpsTime,
  type GolfOperationsRuntime,
} from "./golf-robot-fleet-operations-ui";
const courseStatusKeys: GolfClosure["kind"][] = [
  "Closed",
  "Ground under repair",
  "Cart path only",
  "Marked hazard",
];
type Editor =
  | { kind: "closure"; value: GolfClosure }
  | { kind: "job"; value: GolfGroundJob }
  | { kind: "work"; value: GolfWorkOrder }
  | { kind: "pin"; value: GolfPin }
  | { kind: "close"; value: GolfWorkOrder };
function CourseForm({
  editor,
  props,
  close,
}: {
  editor: Editor;
  props: GolfOperationsRuntime;
  close: () => void;
}) {
  const [draft, setDraft] = useState(editor);
  const [error, setError] = useState("");
  const [resolution, setResolution] = useState("");
  const staff = readGolfAdmin(props.book).staff.filter((s) => s.active);
  function submit(event: FormEvent) {
    event.preventDefault();
    try {
      let next: GolfBook;
      if (draft.kind === "closure") next = saveGolfClosure(props.book, draft.value);
      else if (draft.kind === "job") next = saveGolfGroundJob(props.book, draft.value);
      else if (draft.kind === "work") next = saveGolfWorkOrder(props.book, draft.value);
      else if (draft.kind === "pin") next = saveGolfPin(props.book, draft.value);
      else next = changeGolfWorkOrder(props.book, draft.value.id, "Done", resolution);
      props.onChange(
        next,
        `${draft.kind === "pin" ? `Hole ${draft.value.hole} pin` : draft.kind === "close" ? draft.value.id : "Course"}: changes saved.`,
      );
      close();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Check the form.");
    }
  }
  return (
    <form className="golf-ops-form" onSubmit={submit} noValidate>
      {draft.kind === "closure" ? (
        <>
          <OpsSelect
            label="Kind"
            value={draft.value.kind}
            options={["Closed", "Ground under repair", "Cart path only", "Marked hazard"].map(
              (value) => ({ value, label: value }),
            )}
            onChange={(kind) =>
              setDraft({ ...draft, value: { ...draft.value, kind: kind as GolfClosure["kind"] } })
            }
          />
          <OpsNumber
            label="Hole"
            value={draft.value.hole}
            min={1}
            max={18}
            onChange={(hole) => setDraft({ ...draft, value: { ...draft.value, hole } })}
          />
          <OpsInput
            label="Where"
            value={draft.value.where}
            onChange={(where) => setDraft({ ...draft, value: { ...draft.value, where } })}
          />
          <OpsInput
            label="Until"
            value={draft.value.until}
            onChange={(until) => setDraft({ ...draft, value: { ...draft.value, until } })}
          />
          <OpsInput
            label="Note for the starter"
            value={draft.value.note}
            onChange={(note) => setDraft({ ...draft, value: { ...draft.value, note } })}
          />
        </>
      ) : draft.kind === "pin" ? (
        <>
          <OpsSelect
            label="Depth"
            value={draft.value.depth}
            options={["Front", "Middle", "Back"].map((value) => ({ value, label: value }))}
            onChange={(depth) =>
              setDraft({ ...draft, value: { ...draft.value, depth: depth as GolfPin["depth"] } })
            }
          />
          <OpsSelect
            label="Side"
            value={draft.value.side}
            options={["Left", "Center", "Right"].map((value) => ({ value, label: value }))}
            onChange={(side) =>
              setDraft({ ...draft, value: { ...draft.value, side: side as GolfPin["side"] } })
            }
          />
          <OpsNumber
            label="Paces on"
            value={draft.value.paces}
            min={1}
            max={40}
            onChange={(paces) => setDraft({ ...draft, value: { ...draft.value, paces } })}
          />
        </>
      ) : draft.kind === "job" ? (
        <>
          <OpsInput
            label="Job title"
            value={draft.value.title}
            onChange={(title) => setDraft({ ...draft, value: { ...draft.value, title } })}
          />
          <OpsSelect
            label="Work category"
            value={draft.value.category}
            options={["Mowing", "Bunkers", "Spraying", "Ball picking"].map((value) => ({
              value,
              label: value,
            }))}
            onChange={(category) =>
              setDraft({
                ...draft,
                value: { ...draft.value, category: category as GolfGroundJob["category"] },
              })
            }
          />
          <OpsSelect
            label="Robot"
            value={draft.value.robotId}
            options={props.book.robots
              .filter((r) => golfRobotDepartment(r) === "Grounds")
              .map((r) => ({ value: r.id, label: `${r.name} · ${r.status}` }))}
            onChange={(robotId) => setDraft({ ...draft, value: { ...draft.value, robotId } })}
          />
          <div className="golf-ops-form-columns">
            <OpsNumber
              label="From hole"
              value={draft.value.fromHole}
              min={1}
              max={18}
              onChange={(fromHole) => setDraft({ ...draft, value: { ...draft.value, fromHole } })}
            />
            <OpsNumber
              label="To hole"
              value={draft.value.toHole}
              min={1}
              max={18}
              onChange={(toHole) => setDraft({ ...draft, value: { ...draft.value, toHole } })}
            />
          </div>
          <div className="golf-ops-form-columns">
            <OpsTime
              label="Start time"
              value={draft.value.start}
              onChange={(start) => setDraft({ ...draft, value: { ...draft.value, start } })}
            />
            <OpsNumber
              label="Length (min)"
              value={draft.value.duration}
              min={15}
              max={480}
              step={15}
              onChange={(duration) => setDraft({ ...draft, value: { ...draft.value, duration } })}
            />
          </div>
        </>
      ) : draft.kind === "work" ? (
        <>
          <OpsInput
            label="Work order title"
            value={draft.value.title}
            onChange={(title) => setDraft({ ...draft, value: { ...draft.value, title } })}
          />
          <div className="golf-ops-form-columns">
            <OpsSelect
              label="Kind"
              value={draft.value.kind}
              options={["Course", "Robots"].map((value) => ({ value, label: value }))}
              onChange={(kind) =>
                setDraft({
                  ...draft,
                  value: { ...draft.value, kind: kind as GolfWorkOrder["kind"] },
                })
              }
            />
            <OpsSelect
              label="Priority"
              value={draft.value.priority}
              options={["High", "Medium", "Low"].map((value) => ({ value, label: value }))}
              onChange={(priority) =>
                setDraft({
                  ...draft,
                  value: { ...draft.value, priority: priority as GolfWorkOrder["priority"] },
                })
              }
            />
          </div>
          {draft.value.kind === "Robots" ? (
            <OpsSelect
              label="Robot"
              value={draft.value.robotId ?? ""}
              options={props.book.robots.map((r) => ({ value: r.id, label: r.name }))}
              onChange={(robotId) =>
                setDraft({
                  ...draft,
                  value: {
                    ...draft.value,
                    robotId,
                    where: props.book.robots.find((r) => r.id === robotId)!.name,
                  },
                })
              }
            />
          ) : (
            <OpsInput
              label="Where"
              value={draft.value.where}
              onChange={(where) => setDraft({ ...draft, value: { ...draft.value, where } })}
            />
          )}
          <OpsSelect
            label="Assign to"
            value={draft.value.assignee || "unassigned"}
            options={[
              { value: "unassigned", label: "Unassigned" },
              ...staff.map((s) => ({ value: s.name, label: `${s.name} · ${s.role}` })),
            ]}
            onChange={(assignee) =>
              setDraft({
                ...draft,
                value: { ...draft.value, assignee: assignee === "unassigned" ? "" : assignee },
              })
            }
          />
          <OpsDate
            label="Due date"
            value={draft.value.due}
            onChange={(due) => setDraft({ ...draft, value: { ...draft.value, due } })}
          />
        </>
      ) : (
        <>
          <h3>{draft.value.title}</h3>
          <OpsInput label="Repair and test" value={resolution} onChange={setResolution} />
          <p className="golf-ops-muted">
            Record the completed work and test before closing. A linked robot fault and bunker
            closure will be resolved together.
          </p>
        </>
      )}
      {error && (
        <p role="alert" className="golf-ops-form-error">
          {error}
        </p>
      )}
      <footer>
        <Button variant="ghost" type="button" onClick={close}>
          Cancel
        </Button>
        <Button className="golf-accent" type="submit">
          {draft.kind === "close" ? "Close work order" : "Save changes"}
        </Button>
      </footer>
    </form>
  );
}
const dateAt = (minute: number) => new Date(Date.UTC(2026, 10, 24, 0, minute));
export function GolfCoursePage(props: GolfOperationsRuntime) {
  const { book, operations, run, href } = props;
  const [tab, setTab] = useState("Today");
  const [filter, setFilter] = useState("All 18");
  const [jobFilter, setJobFilter] = useState("All");
  const [workFilter, setWorkFilter] = useState("All");
  const [selectedJob, setSelectedJob] = useState("golf-job-8");
  const [editor, setEditor] = useState<Editor | null>(null);
  const editorOpener = useRef<HTMLElement | null>(null);
  function openEditor(next: Editor) {
    editorOpener.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setEditor(next);
  }
  const active = operations.closures.filter((c) => c.active);
  const grounds = book.robots.filter((r) => golfRobotDepartment(r) === "Grounds");
  const jobs = operations.jobs.filter((j) => jobFilter === "All" || j.category === jobFilter);
  const selected = operations.jobs.find((j) => j.id === selectedJob);
  const resources = useMemo<GanttResource[]>(
    () => grounds.map((r) => ({ id: r.id, title: r.name })),
    [grounds],
  );
  const events = useMemo<GanttEvent<GolfGroundJob>[]>(
    () =>
      jobs.map((j) => ({
        id: j.id,
        title: j.title,
        resourceId: j.robotId,
        start: dateAt(j.start),
        end: dateAt(j.start + j.duration),
        progress: j.progress,
        color:
          j.status === "Stopped"
            ? "#eaa18e"
            : j.status === "Done"
              ? "#637e69"
              : j.status === "Scheduled"
                ? "#99b7ad"
                : "#c8f446",
        data: j,
      })),
    [jobs],
  );
  const openWork = operations.workOrders.filter((w) => w.status !== "Done");
  const slow = book.holes.filter((h) => h.pace > 0);
  const pinDescription = (p: GolfPin) => `${p.depth} ${p.side.toLowerCase()}`;
  const addClosure = () =>
    openEditor({
      kind: "closure",
      value: {
        id: `golf-closure-${crypto.randomUUID()}`,
        hole: 14,
        kind: "Ground under repair",
        where: "",
        until: "End of today",
        note: "",
        since: golfNowMinute,
        active: true,
      },
    });
  const addJob = () =>
    openEditor({
      kind: "job",
      value: {
        id: `golf-job-${crypto.randomUUID()}`,
        title: "",
        category: "Mowing",
        robotId: grounds.find((r) => r.status === "Ready")?.id ?? grounds[0].id,
        fromHole: 1,
        toHole: 9,
        start: 990,
        duration: 60,
        status: "Scheduled",
        progress: 0,
        note: "",
      },
    });
  const addWork = () =>
    openEditor({
      kind: "work",
      value: {
        id: `JD-M${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
        title: "",
        kind: "Course",
        priority: "Medium",
        where: "",
        robotId: null,
        assignee: "",
        due: golfAsOf.slice(0, 10),
        status: "Open",
        resolution: "",
      },
    });
  const closureList = (
    <div className="golf-ops-closure-list">
      {active.map((closure) => (
        <article key={closure.id}>
          <header>
            <Button variant="ghost" onClick={() => openEditor({ kind: "closure", value: closure })}>
              Hole {closure.hole}, {closure.where}
            </Button>
            <OpsBadge
              tone={
                closure.kind === "Closed"
                  ? "bad"
                  : closure.kind === "Ground under repair"
                    ? "late"
                    : "muted"
              }
            >
              {closure.kind}
            </OpsBadge>
          </header>
          <p>{closure.note}</p>
          <footer>
            <small>
              Since {golfTime(closure.since)} · {closure.until}
            </small>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                run(
                  () => endGolfClosure(book, closure.id),
                  `Hole ${closure.hole}: restriction ended.`,
                )
              }
            >
              End restriction
            </Button>
          </footer>
        </article>
      ))}
    </div>
  );
  const conditions = (
    <OpsPanel title="Conditions" actions={<small>As of 3:20 PM</small>}>
      <div className="golf-ops-metrics">
        <OpsMetric label="Temperature" value="82°F" detail="Feels like 86°F" />
        <OpsMetric label="Wind" value="9 mph" detail="From the SE" />
        <OpsMetric label="Greens" value="10.5 ft" detail="On the stimpmeter" />
        <OpsMetric label="Lightning" value="None" detail="Within 10 mi" />
      </div>
      <h3>The rest of today</h3>
      <div className="golf-ops-weather">
        {[81, 79, 77, 76, 75, 74].map((temp, i) => (
          <div key={i}>
            <small>{i + 4} PM</small>
            <CloudSun />
            <strong>{temp}°</strong>
            <small>{[5, 10, 20, 20, 15, 10][i]}% rain</small>
          </div>
        ))}
      </div>
      <dl className="golf-ops-dl">
        <dt>Sky</dt>
        <dd>Partly cloudy</dd>
        <dt>Humidity</dt>
        <dd>68%</dd>
        <dt>Sunset</dt>
        <dd>5:31 PM</dd>
        <dt>Pins</dt>
        <dd>Set B, cut at 5:50 AM</dd>
      </dl>
      <p className="golf-ops-footnote">Last tee time 4:08 PM, before dark.</p>
    </OpsPanel>
  );
  return (
    <>
      <OpsFrame
        title="Course"
        summary={
          <>
            <OpsBadge>Open</OpsBadge> Cart paths on 4 and 13 <span>·</span> Greens 10.5 ft
          </>
        }
        tabs={["Today", "Grounds", "Maintenance", "Holes"]}
        tab={tab}
        onTabChange={setTab}
        aside={
          <>
            {tab === "Today" ? (
              conditions
            ) : tab === "Grounds" ? (
              <>
                <OpsPanel title="Grounds today">
                  <div className="golf-ops-metrics">
                    <OpsMetric
                      label="Running now"
                      value={operations.jobs.filter((j) => j.status === "Running").length}
                      detail={`of ${operations.jobs.length} jobs`}
                    />
                    <OpsMetric
                      label="Stopped"
                      value={operations.jobs.filter((j) => j.status === "Stopped").length}
                    />
                    <OpsMetric
                      label="Done today"
                      value={operations.jobs.filter((j) => j.status === "Done").length}
                    />
                    <OpsMetric
                      label="Next start"
                      value={golfTime(
                        operations.jobs
                          .filter((j) => j.status === "Scheduled")
                          .sort((a, b) => a.start - b.start)[0]?.start ?? 1170,
                      )}
                    />
                  </div>
                </OpsPanel>
                <OpsPanel title="Grounds robots">
                  {grounds.map((r) => (
                    <a className="golf-ops-ground-robot" href={href(`/robots/${r.id}`)} key={r.id}>
                      <span>
                        <strong>{r.name}</strong>
                        <small>{r.task}</small>
                      </span>
                      <span>{r.battery}%</span>
                      <OpsBadge tone={r.status === "Down" ? "bad" : "good"}>{r.status}</OpsBadge>
                    </a>
                  ))}
                </OpsPanel>
              </>
            ) : tab === "Maintenance" ? (
              <OpsPanel title="Work orders">
                <div className="golf-ops-metrics">
                  {["Open", "In progress", "Done"].map((status) => (
                    <OpsMetric
                      key={status}
                      label={status}
                      value={operations.workOrders.filter((w) => w.status === status).length}
                    />
                  ))}
                  <OpsMetric
                    label="High priority"
                    value={openWork.filter((w) => w.priority === "High").length}
                  />
                </div>
                <h3>Due today</h3>
                {openWork
                  .filter((w) => w.due === golfAsOf.slice(0, 10))
                  .slice(0, 5)
                  .map((w) => (
                    <div className="golf-ops-linked-row" key={w.id}>
                      <span>
                        <strong>{w.title}</strong>
                        <small>
                          {w.id}, {w.assignee || "nobody on it"}
                        </small>
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          w.status === "Open"
                            ? run(
                                () => changeGolfWorkOrder(book, w.id, "In progress"),
                                `${w.id}: work started.`,
                              )
                            : openEditor({ kind: "close", value: w })
                        }
                      >
                        {w.status === "Open" ? "Start" : "Close"}
                      </Button>
                    </div>
                  ))}
              </OpsPanel>
            ) : (
              <>
                <OpsPanel title="The course">
                  <div className="golf-ops-metrics">
                    <OpsMetric
                      label="Par"
                      value={book.holes.reduce((sum, h) => sum + h.par, 0)}
                      detail="Blue tees"
                    />
                    <OpsMetric
                      label="Behind pace"
                      value={slow.length}
                      detail="Slowest 14, +14 min"
                    />
                    <OpsMetric
                      label="On the course"
                      value={book.holes.reduce((sum, h) => sum + h.groups, 0)}
                      detail="groups"
                    />
                    <OpsMetric
                      label="Holes with restrictions"
                      value={new Set(active.map((c) => c.hole)).size}
                    />
                  </div>
                </OpsPanel>
                <OpsPanel title="Closures and hazards">{closureList}</OpsPanel>
              </>
            )}
          </>
        }
      >
        {tab === "Today" ? (
          <>
            <OpsPanel
              title={book.admin?.profile.name ?? golfClubName}
              actions={
                <a href={href("/dashboard")}>
                  Open live map
                  <ArrowUpRight />
                </a>
              }
            >
              <div
                className="golf-ops-course-map"
                style={{
                  backgroundImage: `linear-gradient(#07150a20,#07150a40),url(${courseArt})`,
                }}
              >
                <img
                  className="sr-only"
                  src={courseArt}
                  alt="Original Juniper Dunes eighteen-hole course"
                />
                {book.holes.map((h) => {
                  const restrictions = active.filter((closure) => closure.hole === h.id);
                  const condition =
                    courseStatusKeys.find((kind) =>
                      restrictions.some((closure) => closure.kind === kind),
                    ) ?? courseStatusKeys.find((kind) => h.condition === kind);
                  return (
                    <Button
                      key={h.id}
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Hole ${h.id} pin, ${h.condition}`}
                      aria-description={
                        restrictions.length
                          ? restrictions
                              .map((closure) => `${closure.kind}: ${closure.where}`)
                              .join("; ")
                          : undefined
                      }
                      data-course-status={condition}
                      className={`size-[25px] rounded-full p-0 text-[11px] leading-none tracking-normal normal-case ${restrictions.length ? "restricted" : ""}`}
                      style={{ left: `${h.x}%`, top: `${h.y}%` }}
                      onClick={() =>
                        openEditor({
                          kind: "pin",
                          value: operations.pins.find((p) => p.hole === h.id)!,
                        })
                      }
                    >
                      {h.id}
                    </Button>
                  );
                })}
              </div>
              <div className="golf-ops-metrics">
                <OpsMetric
                  label="Out"
                  value={`Par ${book.holes.slice(0, 9).reduce((sum, h) => sum + h.par, 0)}`}
                />
                <OpsMetric
                  label="In"
                  value={`Par ${book.holes.slice(9).reduce((sum, h) => sum + h.par, 0)}`}
                />
                <OpsMetric
                  label="Blue tees"
                  value={`${book.holes.reduce((sum, h) => sum + golfHoleYards(h.id), 0).toLocaleString()} yd`}
                />
                <OpsMetric label="Rating / slope" value="71.2 / 128" />
              </div>
              <ul className="golf-ops-course-legend" aria-label="Course status legend">
                {courseStatusKeys.map((kind) => (
                  <li key={kind}>
                    <Badge variant="outline" size="sm" className="golf-ops-course-key">
                      <span
                        className="golf-ops-course-swatch"
                        data-course-status={kind}
                        aria-hidden="true"
                      />
                      {kind}
                    </Badge>
                  </li>
                ))}
              </ul>
            </OpsPanel>
            <OpsPanel title="Pin sheet" actions={<small>Set B, cut at 5:50 AM</small>}>
              <div className="golf-ops-pin-grid">
                {operations.pins.map((pin) => (
                  <Button
                    variant="ghost"
                    key={pin.hole}
                    className="h-auto min-h-0 min-w-0 rounded-[14px] p-3 text-[12px] leading-normal tracking-normal normal-case whitespace-normal"
                    aria-label={`Move hole ${pin.hole} pin`}
                    onClick={() => openEditor({ kind: "pin", value: pin })}
                  >
                    <span className="golf-ops-pin-hole">{pin.hole}</span>
                    <span>
                      <small>Par {book.holes[pin.hole - 1].par}</small>
                      <strong>{pinDescription(pin)}</strong>
                      <small>{pin.paces} paces on</small>
                    </span>
                    <Flag />
                  </Button>
                ))}
              </div>
              <p className="golf-ops-footnote">
                Front {operations.pins.filter((p) => p.depth === "Front").length}, middle{" "}
                {operations.pins.filter((p) => p.depth === "Middle").length}, back{" "}
                {operations.pins.filter((p) => p.depth === "Back").length}
              </p>
            </OpsPanel>
            <OpsPanel
              title="Closures and hazards"
              actions={
                <Button variant="ghost" size="sm" onClick={addClosure}>
                  <Plus />
                  Add closure
                </Button>
              }
            >
              {closureList}
            </OpsPanel>
          </>
        ) : tab === "Grounds" ? (
          <>
            <OpsPanel
              title="Day plan"
              actions={
                <Button className="golf-accent" size="sm" onClick={addJob}>
                  <Plus />
                  Add job
                </Button>
              }
            >
              <OpsChoices
                label="Grounds job category"
                value={jobFilter}
                options={["All", "Mowing", "Bunkers", "Spraying", "Ball picking"]}
                onChange={setJobFilter}
              />
              <div className="golf-ops-gantt">
                <Gantt<GolfGroundJob>
                  events={events}
                  resources={resources}
                  defaultDate={dateAt(920)}
                  defaultScale="day"
                  timeZone="UTC"
                  rowCheckboxes={false}
                  parentScheduling={false}
                  treePanel={{ width: 146, minWidth: 120, maxWidth: 200, nameColumnWidth: 146 }}
                  interactions={{ drag: true, resize: true, selectSlot: false }}
                  onEventClick={({ event }) => setSelectedJob(event.id)}
                  onResourceClick={({ resource }) => {
                    const j = jobs.find((j) => j.robotId === resource.id);
                    if (j) setSelectedJob(j.id);
                  }}
                  onEventUpdate={(update) => {
                    const job = operations.jobs.find((j) => j.id === update.event.id);
                    if (!job || job.status === "Done") return false;
                    const start = update.start.getUTCHours() * 60 + update.start.getUTCMinutes();
                    const duration = Math.round(
                      (update.end.getTime() - update.start.getTime()) / 60000,
                    );
                    return run(
                      () => saveGolfGroundJob(book, { ...job, start, duration }),
                      `${job.title}: schedule updated.`,
                    );
                  }}
                  renderEvent={({ occurrence }) => <span>{occurrence.event.title}</span>}
                >
                  <GanttView />
                </Gantt>
              </div>
              <div className="golf-ops-legend">
                {["Done", "Running", "Paused", "Stopped", "Scheduled"].map((status) => (
                  <OpsBadge key={status} tone={status === "Stopped" ? "bad" : "good"}>
                    {status}
                  </OpsBadge>
                ))}
              </div>
            </OpsPanel>
            {selected && (
              <OpsPanel
                title={selected.title}
                actions={
                  <OpsBadge tone={selected.status === "Stopped" ? "bad" : "good"}>
                    {selected.status}
                  </OpsBadge>
                }
              >
                <div className="golf-ops-hole-range">
                  {book.holes.map((h) => (
                    <span
                      key={h.id}
                      data-active={h.id >= selected.fromHole && h.id <= selected.toHole}
                    >
                      {h.id}
                    </span>
                  ))}
                </div>
                <p>
                  {book.robots.find((r) => r.id === selected.robotId)?.name} · Holes{" "}
                  {selected.fromHole} to {selected.toHole}
                </p>
                <div className="golf-ops-detail-grid">
                  <div>
                    <span>When</span>
                    <strong>{golfJobRange(selected)}</strong>
                  </div>
                  <div>
                    <span>Length</span>
                    <strong>{selected.duration} min</strong>
                  </div>
                  <div>
                    <span>Done</span>
                    <strong>{selected.progress}%</strong>
                  </div>
                </div>
                <Progress value={selected.progress} aria-label="Job completion" />
                {selected.note && <p>{selected.note}</p>}
                <div className="golf-ops-toolbar">
                  <Button
                    variant="outline"
                    onClick={() => openEditor({ kind: "job", value: selected })}
                  >
                    Assign / edit
                  </Button>
                  {selected.status !== "Done" && (
                    <>
                      <Button
                        variant="ghost"
                        onClick={() =>
                          run(
                            () =>
                              changeGolfGroundJob(
                                book,
                                selected.id,
                                selected.status === "Running" ? "Paused" : "Running",
                              ),
                            `${selected.title}: status changed.`,
                          )
                        }
                      >
                        {selected.status === "Running" ? "Pause job" : "Resume job"}
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() =>
                          run(
                            () => changeGolfGroundJob(book, selected.id, "Done"),
                            `${selected.title}: completed.`,
                          )
                        }
                      >
                        Mark complete
                      </Button>
                    </>
                  )}
                </div>
              </OpsPanel>
            )}
          </>
        ) : tab === "Maintenance" ? (
          <>
            <div className="golf-ops-toolbar">
              <OpsChoices
                label="Work order kind"
                options={["All", "Course", "Robots"]}
                value={workFilter}
                onChange={setWorkFilter}
              />
              <span>{openWork.length} orders to work through</span>
              <Button className="golf-accent" onClick={addWork}>
                <Plus />
                New work order
              </Button>
            </div>
            {["Open", "In progress", "Done"].map((status) => (
              <OpsPanel
                key={status}
                title={status}
                actions={
                  <small>
                    {
                      operations.workOrders.filter(
                        (w) =>
                          w.status === status && (workFilter === "All" || w.kind === workFilter),
                      ).length
                    }
                  </small>
                }
              >
                <div className="golf-ops-work-list">
                  {operations.workOrders
                    .filter(
                      (w) => w.status === status && (workFilter === "All" || w.kind === workFilter),
                    )
                    .map((w) => (
                      <article key={w.id}>
                        <header>
                          <Button
                            variant="ghost"
                            onClick={() => openEditor({ kind: "work", value: w })}
                          >
                            {w.title}
                          </Button>
                          <OpsBadge
                            tone={w.priority === "High" && status !== "Done" ? "late" : "muted"}
                          >
                            {status === "Done" ? "Closed" : w.priority}
                          </OpsBadge>
                        </header>
                        <p>
                          <span>{w.id}</span>
                          <span>{w.where}</span>
                          <span>{w.assignee || "Unassigned"}</span>
                          <span>Due {w.due === golfAsOf.slice(0, 10) ? "today" : w.due}</span>
                        </p>
                        {w.resolution && <blockquote>{w.resolution}</blockquote>}
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`${status === "Open" ? "Start" : status === "In progress" ? "Close" : "Reopen"} ${w.id}`}
                          onClick={() =>
                            status === "In progress"
                              ? openEditor({ kind: "close", value: w })
                              : run(
                                  () =>
                                    changeGolfWorkOrder(
                                      book,
                                      w.id,
                                      status === "Open" ? "In progress" : "Open",
                                    ),
                                  `${w.id}: ${status === "Open" ? "started" : "reopened"}.`,
                                )
                          }
                        >
                          {status === "Open"
                            ? "Start"
                            : status === "In progress"
                              ? "Close"
                              : "Reopen"}
                          <ChevronRightIcon />
                        </Button>
                      </article>
                    ))}
                </div>
              </OpsPanel>
            ))}
          </>
        ) : (
          <>
            <OpsChoices
              label="Hole range"
              value={filter}
              options={["All 18", "Front nine", "Back nine", "Behind pace"]}
              onChange={setFilter}
            />
            <div className="golf-ops-holes-grid">
              {book.holes
                .filter(
                  (h) =>
                    filter === "All 18" ||
                    (filter === "Front nine" && h.id <= 9) ||
                    (filter === "Back nine" && h.id > 9) ||
                    (filter === "Behind pace" && h.pace > 0),
                )
                .map((h) => {
                  const pin = operations.pins.find((p) => p.hole === h.id)!;
                  return (
                    <OpsPanel
                      key={h.id}
                      title={`Hole ${h.id}`}
                      actions={
                        <OpsBadge tone={h.pace >= 10 ? "late" : "good"}>
                          {h.pace ? `+${h.pace} min` : "On pace"}
                        </OpsBadge>
                      }
                    >
                      <div className="golf-ops-hole-stat">
                        <OpsMetric label="Par" value={h.par} />
                        <OpsMetric label="Yards" value={golfHoleYards(h.id)} />
                        <OpsMetric label="Index" value={((h.id * 7) % 18) + 1} />
                      </div>
                      {active
                        .filter((c) => c.hole === h.id)
                        .map((c) => (
                          <OpsBadge key={c.id} tone={c.kind === "Closed" ? "bad" : "muted"}>
                            {c.kind}
                          </OpsBadge>
                        ))}
                      <Button
                        variant="ghost"
                        onClick={() => openEditor({ kind: "pin", value: pin })}
                      >
                        <Flag />
                        {pinDescription(pin)} pin
                      </Button>
                      <p>
                        {h.groups} {h.groups === 1 ? "group" : "groups"} on it
                      </p>
                    </OpsPanel>
                  );
                })}
            </div>
          </>
        )}
      </OpsFrame>
      <OpsDialog
        title={
          editor?.kind === "closure"
            ? "Closure or hazard"
            : editor?.kind === "job"
              ? "Grounds job"
              : editor?.kind === "pin"
                ? `Move hole ${editor.value.hole} pin`
                : editor?.kind === "close"
                  ? "Close work order"
                  : "Work order"
        }
        description={
          editor?.kind === "pin"
            ? "Set today’s cup position for the starter and players."
            : "Update the shared local club ledger."
        }
        open={!!editor}
        onClose={() => setEditor(null)}
        returnFocus={editorOpener}
      >
        {editor && (
          <CourseForm
            key={`${editor.kind}-${"id" in editor.value ? editor.value.id : editor.value.hole}`}
            editor={editor}
            props={props}
            close={() => setEditor(null)}
          />
        )}
      </OpsDialog>
    </>
  );
}
function ChevronRightIcon() {
  return <ArrowUpRight aria-hidden />;
}
