import { useState } from "react";
import { CalendarDays, GripVertical, Plus } from "lucide-react";
import { Button, Input, Status } from "./shared";
import { SideForm, Choice, Person, DateChoice } from "./controls";
import { Textarea } from "@/components/ui/textarea";
import {
  Kanban,
  KanbanBoard,
  KanbanColumn,
  KanbanColumnContent,
  KanbanColumnHandle,
  KanbanItem,
  KanbanItemHandle,
  KanbanOverlay,
} from "@/components/reui/kanban";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Badge } from "@/components/reui/badge";
import { ProgressCircle } from "@/components/reui/progress-circle";
export type Task = {
  health?: string;
  id: string;
  name: string;
  description: string;
  owner: string;
  tag: string;
  priority: string;
  status: string;
  progress: number;
  date: string;
  reference: string;
};
const meshRows = [
  [
    "Backlog",
    "Backend",
    "Goals",
    "Not started",
    "Track route planning time for the 30% goal",
    "Ravi Shah",
    "Nov 2",
    12,
  ],
  [
    "Backlog",
    "Content",
    "Launch plan",
    "At risk",
    "Write help articles for Route Planner",
    "Owen Hale",
    "Nov 4",
    60,
  ],
  [
    "Backlog",
    "QA",
    "Driver Screen",
    "Not started",
    "Fix the top beta bugs before the GA build",
    "Nora Vale",
    "Nov 13",
    5,
  ],
  [
    "Backlog",
    "Launch",
    "Launch plan",
    "Not started",
    "Run the go or no go review for GA",
    "Iris Fox",
    "Nov 18",
    4,
  ],
  [
    "Backlog",
    "Launch",
    "Launch plan",
    "Not started",
    "Announce Route Planner GA to fleet customers",
    "Ada Brooks",
    "Nov 19",
    6,
  ],
  [
    "To Do",
    "QA",
    "Driver Screen",
    "At risk",
    "Test offline maps on older driver phones",
    "Nora Vale",
    "Oct 17",
    68,
  ],
  [
    "To Do",
    "Research",
    "Synthesis",
    "At risk",
    "Plan a beta diary study with 20 drivers",
    "Theo Park",
    "Oct 18",
    62,
  ],
  [
    "To Do",
    "Design",
    "Driver Screen",
    "Not started",
    "Design the offline maps download settings",
    "Mira Stone",
    "Oct 21",
    10,
  ],
  [
    "In Progress",
    "Launch",
    "Launch plan",
    "On track",
    "Invite 200 drivers to the Route Planner beta",
    "Ada Brooks",
    "Oct 18",
    92,
  ],
  [
    "In Progress",
    "Content",
    "User Flow",
    "On track",
    "Write copy explaining each automatic re-route",
    "Owen Hale",
    "Oct 16",
    91,
  ],
  [
    "In Progress",
    "Backend",
    "User Flow",
    "On track",
    "Re-route stops around live traffic delays",
    "Ravi Shah",
    "Oct 19",
    86,
  ],
  [
    "In Progress",
    "Mobile",
    "Open Questions",
    "On track",
    "Shrink offline map packs for older phones",
    "Kai Chen",
    "Oct 19",
    88,
  ],
  [
    "In Progress",
    "Frontend",
    "User Flow",
    "On track",
    "Show driver reorders in the dispatcher console",
    "Kai Chen",
    "Oct 22",
    79,
  ],
  [
    "In Review",
    "Design",
    "Crit notes",
    "On track",
    "Finish stop list designs with drag to reorder",
    "Mira Stone",
    "Today",
    94,
  ],
  [
    "In Review",
    "Launch",
    "Open Questions",
    "Blocked",
    "Agree dispatcher override rules with operations",
    "Leo Grant",
    "Waiting",
    81,
  ],
  [
    "Done",
    "Research",
    "Synthesis",
    "On track",
    "Interview drivers about how they plan their day",
    "Theo Park",
    "Sep 25",
    100,
  ],
  [
    "Done",
    "Launch",
    "Product brief",
    "On track",
    "Write the Route Planner product brief",
    "Leo Grant",
    "Sep 24",
    100,
  ],
];
const tempoRows = [
  [
    "Backlog",
    "Low",
    "1033",
    "notifications",
    "Task reminder email sequence",
    "Amara Osei",
    "Aug 02",
    0,
  ],
  ["Backlog", "Medium", "1035", "data", "Event ingestion rate limits", "Alex Johnson", "Aug 08", 0],
  ["Backlog", "Medium", "1041", "mobile", "Session device management", "Marcus Reed", "Aug 11", 0],
  ["Backlog", "Medium", "1046", "backend", "Feature flag rollout", "Marcus Reed", "Aug 15", 0],
  ["Todo", "Medium", "1028", "growth", "Referral program spec", "Daniel Parker", "Jul 25", 0],
  ["Todo", "Urgent", "1032", "mobile", "Push notification service", "Marcus Reed", "Jul 24", 0],
  ["Todo", "Medium", "1036", "growth", "Onboarding checklist widget", "Daniel Parker", "Jul 28", 0],
  ["Todo", "Medium", "1039", "data", "Cohort retention report", "Alex Johnson", "Jul 30", 0],
  ["Todo", "High", "1044", "growth", "Activation funnel dashboard", "Daniel Parker", "Aug 01", 0],
  [
    "In Progress",
    "Medium",
    "1025",
    "design",
    "Homepage hero exploration",
    "Sophie Bennett",
    "Jul 18",
    55,
  ],
  ["In Progress", "High", "1027", "reports", "PDF export for reports", "Amara Osei", "Jul 21", 40],
  ["In Progress", "Medium", "1034", "design", "Pricing page rebuild", "Elena Ruiz", "Jul 20", 35],
  ["In Progress", "High", "1038", "mobile", "Search relevance tuning", "Nora Vale", "Jul 22", 60],
  [
    "In Progress",
    "Urgent",
    "1042",
    "reporting",
    "Time-tracking accuracy",
    "Amara Osei",
    "Jul 18",
    50,
  ],
  ["In Progress", "Low", "1047", "growth", "Weekly digest email", "Daniel Parker", "Jul 23", 25],
  [
    "Review",
    "Urgent",
    "1026",
    "mobile",
    "Offline sync conflict handling",
    "Marcus Reed",
    "Jul 17",
    80,
  ],
  ["Review", "High", "1030", "qa", "Onboarding smoke suite", "Liam Carter", "Jul 16", 85],
  ["Review", "Low", "1040", "design", "Empty states pass", "Elena Ruiz", "Jul 19", 90],
  ["Done", "High", "1024", "frontend", "Ship responsive nav bar", "Nora Vale", "Jul 12", 100],
  ["Done", "High", "1029", "data", "Warehouse schema migration", "Alex Johnson", "Jul 09", 100],
  ["Done", "Medium", "1031", "design", "Token contrast audit", "Elena Ruiz", "Jul 08", 100],
  ["Done", "Low", "1037", "design", "Component API docs", "Sophie Bennett", "Jul 07", 100],
  ["Done", "Low", "1043", "design", "Motion guidelines", "Sophie Bennett", "Jul 06", 100],
  ["Done", "Medium", "1045", "qa", "Accessibility regression tests", "Liam Carter", "Jul 05", 100],
];
function MeshTaskFooter({ task }: { task: Task }) {
  const progress = Math.max(0, Math.min(100, task.progress));
  const ringColor =
    progress >= 75 ? "text-emerald-500" : progress >= 40 ? "text-amber-500" : "text-rose-500";

  return (
    <footer className="wf-mesh-task-footer">
      <Person name={task.owner} />
      <div className="wf-mesh-task-metrics">
        <Badge variant="outline" className="gap-1.5 bg-background font-normal">
          <CalendarDays className="size-3.5 text-muted-foreground" aria-hidden="true" />
          <span>{task.date}</span>
        </Badge>
        <div
          className="wf-mesh-task-completion"
          role="progressbar"
          aria-label="Completion"
          aria-valuenow={progress}
        >
          <div className="grid size-5 shrink-0 place-items-center" aria-hidden="true">
            <ProgressCircle
              value={progress}
              size={17}
              strokeWidth={2}
              trackClassName="text-border"
              indicatorClassName={`${ringColor} motion-reduce:transition-none`}
            />
          </div>
          <span>{progress}%</span>
        </div>
      </div>
    </footer>
  );
}

function TempoTaskFooter({ task }: { task: Task }) {
  const progress = Math.max(0, Math.min(100, task.progress));
  const ringColor =
    progress >= 75 ? "text-emerald-500" : progress >= 40 ? "text-amber-500" : "text-rose-500";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(task.date)
    ? new Date(`${task.date}T12:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
      })
    : task.date;

  return (
    <footer className="tempo-board-task-footer">
      <Person name={task.owner} />
      <div className="tempo-board-task-metrics">
        <Badge variant="outline" className="tempo-board-task-date">
          <CalendarDays className="size-3.5" aria-hidden="true" />
          <span>{date}</span>
        </Badge>
        <span
          className="tempo-board-task-completion"
          role="progressbar"
          aria-label={`${task.name} completion`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <ProgressCircle
            value={progress}
            size={20}
            strokeWidth={2.5}
            trackClassName="text-border"
            indicatorClassName={`${ringColor} motion-reduce:transition-none`}
            aria-hidden="true"
          />
          <span>{progress}%</span>
        </span>
      </div>
    </footer>
  );
}

export function ProjectBoard({
  kind,
  createOpen,
  onCreateClose,
  onCreate,
}: {
  kind: "mesh" | "tempo";
  createOpen: boolean;
  onCreateClose: () => void;
  onCreate?: () => void;
}) {
  const [tasks, setTasks] = useState<Task[]>(() =>
    kind === "mesh"
      ? meshRows.map((r, i) => ({
          id: `TASK-${i + 1}`,
          status: String(r[0]),
          tag: String(r[1]),
          reference: String(r[2]),
          priority: "Medium",
          health: String(r[3]),
          name: String(r[4]),
          owner: String(r[5]),
          date: String(r[6]),
          progress: Number(r[7]),
          description: "",
        }))
      : tempoRows.map((r) => ({
          id: `TASK-${r[2]}`,
          status: String(r[0]),
          priority: String(r[1]),
          tag: String(r[3]),
          name: String(r[4]),
          owner: String(r[5]),
          date: String(r[6]),
          progress: Number(r[7]),
          description: "",
          reference: "",
        })),
  );
  const [selected, setSelected] = useState<Task | null>(null);
  const [columns, setColumns] = useState(
    kind === "mesh"
      ? ["Backlog", "To Do", "In Progress", "In Review", "Done"]
      : ["Backlog", "Todo", "In Progress", "Review", "Done"],
  );
  const groups = Object.fromEntries(columns.map((c) => [c, tasks.filter((t) => t.status === c)]));
  function card(t: Task) {
    return (
      <Frame dense className="wf-board-card-frame">
        <FramePanel>
          <div className="wf-board-card-meta">
            {kind === "tempo" ? (
              <div className="tempo-board-task-labels">
                <Badge
                  variant={
                    t.priority === "Urgent"
                      ? "destructive-light"
                      : t.priority === "High"
                        ? "warning-light"
                        : t.priority === "Medium"
                          ? "info-light"
                          : "secondary"
                  }
                >
                  {t.priority}
                </Badge>
                <small>{t.id}</small>
                <small>{t.tag}</small>
              </div>
            ) : (
              <>
                <Status>{t.tag}</Status>
                <small>{t.reference}</small>
              </>
            )}
            <Status>{kind === "mesh" ? t.health || "Not started" : t.status}</Status>
          </div>
          <strong className={t.status === "Done" ? "wf-completed" : ""}>{t.name}</strong>
          {kind === "mesh" ? <MeshTaskFooter task={t} /> : <TempoTaskFooter task={t} />}
        </FramePanel>
      </Frame>
    );
  }
  function lane(column: string, index: number, preview = false) {
    const content = (
      <>
        <header>
          <strong>
            {kind === "mesh" ? `${index + 1}. ` : ""}
            {column}
          </strong>
          <Status>{groups[column].length}</Status>
          <KanbanColumnHandle aria-label={`Move ${column} column`}>
            <GripVertical className="size-3" />
          </KanbanColumnHandle>
        </header>
        <KanbanColumnContent value={column}>
          {groups[column].map((task) => (
            <KanbanItem value={task.id} key={task.id}>
              {preview ? (
                <div className="wf-board-card">{card(task)}</div>
              ) : (
                <KanbanItemHandle asChild>
                  <button type="button" className="wf-board-card" onClick={() => setSelected(task)}>
                    {card(task)}
                  </button>
                </KanbanItemHandle>
              )}
            </KanbanItem>
          ))}
        </KanbanColumnContent>
      </>
    );
    return (
      <KanbanColumn
        className={kind === "mesh" ? "wf-mesh-lane" : "wf-board-column"}
        data-column={index}
        value={column}
        key={column}
      >
        {kind === "mesh" ? (
          <div className="wf-board-column" data-stage={column}>
            {content}
          </div>
        ) : (
          content
        )}
      </KanbanColumn>
    );
  }

  return (
    <>
      {kind === "tempo" && (
        <div className="wf-page-heading wf-board-toolbar tempo-board-toolbar">
          <h1 className="sr-only">Task board</h1>
          <p role="status">
            {tasks.length} tasks across {columns.length} columns
          </p>
          <Button onClick={onCreate}>
            <Plus aria-hidden="true" />
            New task
          </Button>
        </div>
      )}
      {kind === "mesh" && (
        <div className="wf-board-head sr-only">
          <p>
            {tasks.length} tasks across {columns.length} columns
          </p>
        </div>
      )}
      <Kanban
        value={groups}
        getItemValue={(t) => t.id}
        restoreOnCancel={kind === "mesh"}
        onValueChange={(v) => {
          setColumns(Object.keys(v));
          setTasks(
            Object.entries(v).flatMap(([status, items]) =>
              items.map((t) => ({ ...t, status, progress: status === "Done" ? 100 : t.progress })),
            ),
          );
        }}
      >
        <KanbanBoard
          className={`wf-native-board wf-${kind}-board`}
          role="region"
          aria-label={kind === "mesh" ? "Q4 Launch Board" : "Task board"}
        >
          {columns.map((column, index) => lane(column, index))}
        </KanbanBoard>
        <KanbanOverlay className={kind === "mesh" ? "pointer-events-none" : undefined}>
          {({ value, variant }) => {
            const column = String(value);
            if (variant === "column") {
              if (kind !== "mesh") return <div className="wf-board-column">{column}</div>;
              return (
                <div
                  className="wf-root wf-mesh-board wf-board-drag-preview"
                  data-drag-preview="column"
                  inert
                >
                  {lane(column, columns.indexOf(column), true)}
                </div>
              );
            }
            const task = tasks.find((entry) => entry.id === value);
            if (!task) return null;
            return (
              <div
                className={`wf-root wf-${kind}-board wf-board-drag-preview`}
                data-drag-preview="item"
                inert
              >
                <div className="wf-board-card">{card(task)}</div>
              </div>
            );
          }}
        </KanbanOverlay>
      </Kanban>
      <BoardTaskForm
        key={selected?.id || "new"}
        task={selected}
        kind={kind}
        open={createOpen || !!selected}
        onClose={() => {
          setSelected(null);
          onCreateClose();
        }}
        onSave={(t) => {
          setTasks(
            selected
              ? tasks.map((x) => (x.id === t.id ? t : x))
              : [...tasks, { ...t, id: `TASK-${1100 + tasks.length}` }],
          );
          setSelected(null);
          onCreateClose();
        }}
      />
    </>
  );
}
function BoardTaskForm(props: {
  task: Task | null;
  kind: "mesh" | "tempo";
  open: boolean;
  onClose: () => void;
  onSave: (t: Task) => void;
}) {
  return props.kind === "mesh" ? <MeshTaskForm {...props} /> : <TempoTaskForm {...props} />;
}
function MeshTaskForm({
  task,
  open,
  onClose,
  onSave,
}: {
  task: Task | null;
  open: boolean;
  onClose: () => void;
  onSave: (t: Task) => void;
}) {
  const [name, setName] = useState(task?.name || "");
  const [description, setDescription] = useState(task?.description || "");
  const [status, setStatus] = useState(task?.status || "Backlog");
  const [tag, setTag] = useState(task?.tag || "Research");
  const [priority, setPriority] = useState(task?.priority || "Medium");
  const [health, setHealth] = useState(task?.health || "Not started");
  const [owner, setOwner] = useState(task?.owner || "Leo Grant");
  const [date, setDate] = useState(task?.date || "");
  const [progress, setProgress] = useState(task?.progress || 0);
  const [reference, setReference] = useState(task?.reference || "No link");
  return (
    <SideForm
      title={task ? "Edit task" : "New task"}
      description="Add a task to the Route Planner launch."
      open={open}
      onClose={onClose}
      submit={task ? "Save changes" : "Create task"}
      onSubmit={() => {
        if (name.trim())
          onSave({
            id: task?.id || "",
            name: name.trim(),
            description,
            status,
            tag,
            priority,
            health,
            owner,
            date: date || "No date",
            progress,
            reference: reference === "No link" ? "" : reference,
          });
      }}
    >
      <label>
        <span className="wf-inline wf-between">
          Title <small className="wf-muted">{name.length}/80</small>
        </span>
        <Input
          required
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Task title"
        />
      </label>
      <label>
        Description
        <Textarea
          maxLength={280}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <small className="wf-muted">{description.length}/280 characters</small>
      </label>
      <div className="wf-form-columns">
        <label>
          Status
          <Choice
            label="Task status"
            value={status}
            onChange={setStatus}
            items={["Backlog", "To Do", "In Progress", "In Review", "Done"]}
          />
        </label>
        <label>
          Tag
          <Choice
            label="Task tag"
            value={tag}
            onChange={setTag}
            items={[
              "Research",
              "Design",
              "Backend",
              "Frontend",
              "Mobile",
              "QA",
              "Content",
              "Launch",
            ]}
          />
        </label>
      </div>
      <div className="wf-form-columns">
        <label>
          Priority
          <Choice
            label="Task priority"
            value={priority}
            onChange={setPriority}
            items={["Low", "Medium", "High", "Urgent"]}
          />
        </label>
        <label>
          Health
          <Choice
            label="Task health"
            value={health}
            onChange={setHealth}
            items={["Not started", "On track", "At risk", "Blocked"]}
          />
        </label>
      </div>
      <label>
        Owner
        <Choice
          label="Task owner"
          value={owner}
          onChange={setOwner}
          items={[
            "Leo Grant",
            "Nora Vale",
            "Ada Brooks",
            "Mira Stone",
            "Ravi Shah",
            "Iris Fox",
            "Owen Hale",
            "Theo Park",
            "Kai Chen",
          ]}
        />
      </label>
      <label>
        Due date
        <DateChoice value={date} onChange={setDate} />
      </label>
      <label>
        Completion
        <Input
          type="number"
          min="0"
          max="100"
          value={progress}
          onChange={(e) => setProgress(+e.target.value)}
        />
      </label>
      <label>
        Linked to
        <Choice
          label="Linked to"
          value={reference}
          onChange={setReference}
          items={[
            "No link",
            "Goals",
            "User Flow",
            "Driver Screen",
            "Open Questions",
            "Decisions",
            "Product brief",
            "Launch plan",
            "Crit notes",
            "Synthesis",
          ]}
        />
      </label>
    </SideForm>
  );
}
function TempoTaskForm({
  task,
  kind,
  open,
  onClose,
  onSave,
}: {
  task: Task | null;
  kind: "mesh" | "tempo";
  open: boolean;
  onClose: () => void;
  onSave: (t: Task) => void;
}) {
  const [name, setName] = useState(task?.name || "");
  const [description, setDescription] = useState(task?.description || "");
  const [status, setStatus] = useState(task?.status || (kind === "mesh" ? "Backlog" : "Todo"));
  const [priority, setPriority] = useState(task?.priority || "Medium");
  const [owner, setOwner] = useState(task?.owner || "No assignee");
  const [date, setDate] = useState(task?.date || "");
  return (
    <SideForm
      title={task ? "Edit task" : "Create task"}
      description="Add a task title, description, status, priority, assignee, and due date."
      hideTitle={kind === "tempo"}
      open={open}
      onClose={onClose}
      submit={task ? "Save changes" : "Create task"}
      onSubmit={() => {
        if (name.trim())
          onSave({
            id: task?.id || "",
            name: name.trim(),
            description,
            status,
            priority,
            owner,
            date: date || "No due date",
            tag: task?.tag || "Product",
            reference: task?.reference || "",
            progress: status === "Done" ? 100 : task?.progress || 0,
          });
      }}
    >
      <label>
        Task name
        <Input
          autoFocus
          required
          placeholder="Task name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label>
        Task description
        <Textarea
          placeholder="Add a description, acceptance criteria, or context…"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      <div className="wf-form-columns">
        <Choice
          label="Select task status"
          value={status}
          onChange={setStatus}
          items={
            kind === "mesh"
              ? ["Backlog", "To Do", "In Progress", "In Review", "Done"]
              : ["Backlog", "Todo", "In Progress", "Review", "Done"]
          }
        />
        <Choice
          label="Select task priority"
          value={priority}
          onChange={setPriority}
          items={
            kind === "mesh"
              ? ["Not started", "On track", "At risk", "Blocked"]
              : ["Low", "Medium", "High", "Urgent"]
          }
        />
      </div>
      <Choice
        label="Select task assignee"
        value={owner}
        onChange={setOwner}
        items={[
          "No assignee",
          "Nora Vale",
          "Alex Johnson",
          "Mira Stone",
          "Amara Osei",
          "Sophie Bennett",
          "Marcus Reed",
          "Daniel Parker",
          "Elena Ruiz",
          "Liam Carter",
          "Ravi Shah",
          "Owen Hale",
          "Kai Chen",
          "Leo Grant",
          "Ada Brooks",
        ]}
      />
      <label>
        Due date
        <DateChoice value={date} onChange={setDate} label="Select due date" />
      </label>
      <div className="wf-quick-tips">
        <strong>Quick tips</strong>
        <p>✨ Lead with the outcome, not every checklist item.</p>
        <p>🎯 Pick one owner so the card never stalls.</p>
        <p>🏷️ Set the column so the card lands where work happens.</p>
      </div>
    </SideForm>
  );
}
export function DeliverableForm({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (value: {
    name: string;
    owner: string;
    team: string;
    progress: number;
    estimate: number;
    status: string;
    ref: string;
  }) => void;
}) {
  const [name, setName] = useState("");
  const [owner, setOwner] = useState("");
  const [status, setStatus] = useState("In Progress");
  const [team, setTeam] = useState("Product");
  const [stage, setStage] = useState("Backlog");
  const [ref, setRef] = useState("");
  const [progress, setProgress] = useState(0);
  const [estimate, setEstimate] = useState(0);
  const [subtasks, setSubtasks] = useState(0);
  return (
    <SideForm
      title="Create task"
      description="Add a deliverable, assignee, project, stage, status, and estimate."
      hideTitle
      open={open}
      onClose={onClose}
      submit="Create task"
      onSubmit={() => {
        if (name.trim()) {
          onCreate({ name, owner: owner || "Unassigned", team, progress, estimate, status, ref });
          setName("");
          onClose();
        }
      }}
    >
      <label>
        Deliverable name
        <Input
          required
          autoFocus
          placeholder="Deliverable name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <div className="wf-form-columns wf-form-three">
        <Choice
          label="Status"
          value={status}
          onChange={setStatus}
          items={["In Progress", "Blocked", "Review", "Done", "Todo"]}
        />
        <Choice
          label="Project"
          value={team}
          onChange={setTeam}
          items={["Product", "Platform", "Growth", "Ops"]}
        />
        <Choice
          label="Stage"
          value={stage}
          onChange={setStage}
          items={["Backlog", "Todo", "In Progress", "Review", "Done"]}
        />
      </div>
      <label>
        Assignee
        <Input
          placeholder="Assignee name"
          value={owner}
          onChange={(e) => setOwner(e.target.value)}
        />
      </label>
      <label>
        Reference
        <Input placeholder="e.g. WEB-142" value={ref} onChange={(e) => setRef(e.target.value)} />
      </label>
      <div className="wf-form-columns wf-form-three">
        <label>
          Subtasks
          <Input
            type="number"
            min="0"
            value={subtasks}
            onChange={(e) => setSubtasks(+e.target.value)}
          />
        </label>
        <label>
          Estimate (h)
          <Input
            type="number"
            min="0"
            value={estimate}
            onChange={(e) => setEstimate(+e.target.value)}
          />
        </label>
        <label>
          Progress (%)
          <Input
            type="number"
            min="0"
            max="100"
            value={progress}
            onChange={(e) => setProgress(+e.target.value)}
          />
        </label>
      </div>
    </SideForm>
  );
}
