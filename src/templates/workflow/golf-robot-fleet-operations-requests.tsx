import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Bot,
  Check,
  ChevronRight,
  ChefHat,
  Clock3,
  Luggage,
  Martini,
  ShoppingBag,
  Store,
  Waves,
  Copy,
  Plus,
  ShieldCheck,
  Wine,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/template-progress";
import { GolfHistoryMatrix } from "./golf-robot-fleet-dot-matrix";
import { readGolfAdmin } from "./golf-robot-fleet-admin-model";
import {
  Stepper,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperTitle,
} from "@/components/reui/stepper";
import {
  acceptGolfRequest,
  advanceGolfRequest,
  checkGolfRequestId,
  golfOpenRequests,
  golfTime,
  type GolfRequest,
} from "./golf-robot-fleet-model";
import {
  golfAllRequests,
  golfMenuKinds,
  golfRequestDay,
  golfRequestStats,
  golfServicePoints,
  cancelGolfRequest,
  reassignGolfRequest,
  saveGolfMenuItem,
  toggleGolfMenuItem,
  golfMoney,
  type GolfMenuItem,
  type GolfMenuKind,
} from "./golf-robot-fleet-operations-model";
import {
  OpsFrame,
  OpsPanel,
  OpsMetric,
  OpsBadge,
  OpsChoices,
  OpsSearch,
  OpsFilter,
  OpsDialog,
  OpsInput,
  OpsSelect,
  OpsNumber,
  type GolfOperationsRuntime,
} from "./golf-robot-fleet-operations-ui";

const servicePointIcons = [Store, ChefHat, Martini, Waves, ShoppingBag, Luggage];

function RequestSteps({ request }: { request: GolfRequest }) {
  const current =
    request.status === "New"
      ? 1
      : request.status === "Preparing"
        ? 3
        : request.status === "On the way"
          ? 4
          : 5;
  return (
    <Stepper
      orientation="horizontal"
      value={current}
      className="golf-ops-steps"
      aria-label="Delivery progress"
    >
      {["Placed", "Accepted", "Ready", "Sent", "Handed over"].map((step, index) => (
        <StepperItem key={step} step={index + 1}>
          <StepperIndicator>{index < current - 1 ? <Check /> : index + 1}</StepperIndicator>
          <div>
            <StepperTitle>{step}</StepperTitle>
            <StepperDescription>
              {index === 0
                ? golfTime(request.placed % 1440)
                : index === 4 && request.deliveredMinute !== null
                  ? golfTime(request.deliveredMinute % 1440)
                  : index === current - 1
                    ? "Current step"
                    : ""}
            </StepperDescription>
          </div>
        </StepperItem>
      ))}
    </Stepper>
  );
}
function MenuForm({
  item,
  props,
  close,
}: {
  item: GolfMenuItem;
  props: GolfOperationsRuntime;
  close: () => void;
}) {
  const [draft, setDraft] = useState(item);
  const [error, setError] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    try {
      const book = saveGolfMenuItem(props.book, draft);
      props.onChange(book, `${draft.name}: menu saved.`);
      close();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Check this item.");
    }
  }
  return (
    <form onSubmit={submit} className="golf-ops-form" noValidate>
      <OpsInput
        label="Item name"
        value={draft.name}
        onChange={(name) => setDraft({ ...draft, name })}
      />
      <OpsSelect
        label="Kind"
        value={draft.kind}
        options={golfMenuKinds.map((value) => ({ value, label: value }))}
        onChange={(kind) => setDraft({ ...draft, kind: kind as GolfMenuKind })}
      />
      <div className="golf-ops-form-columns">
        <OpsNumber
          label="Price ($)"
          value={draft.priceCents / 100}
          onChange={(price) => setDraft({ ...draft, priceCents: Math.round(price * 100) })}
          step={0.25}
        />
        <OpsNumber
          label="Prep (min)"
          value={draft.prep}
          min={1}
          max={120}
          onChange={(prep) => setDraft({ ...draft, prep })}
        />
      </div>
      <fieldset>
        <legend>Made at</legend>
        {golfServicePoints.map((point) => (
          <Label key={point}>
            <Checkbox
              checked={draft.points.includes(point)}
              onCheckedChange={(checked) =>
                setDraft({
                  ...draft,
                  points: checked
                    ? [...draft.points, point]
                    : draft.points.filter((p) => p !== point),
                })
              }
            />
            {point}
          </Label>
        ))}
      </fieldset>
      <Label>
        <Switch
          checked={draft.alcohol}
          onCheckedChange={(alcohol) => setDraft({ ...draft, alcohol })}
        />
        ID check at handover
      </Label>
      <Label>
        <Switch
          checked={draft.available}
          onCheckedChange={(available) => setDraft({ ...draft, available })}
        />
        On the menu
      </Label>
      <p className="golf-ops-muted">
        Alcohol: the member’s ID is checked at handover. Free bag services may cost $0.
      </p>
      {error && (
        <p role="alert" className="golf-ops-form-error">
          {error}
        </p>
      )}
      <footer>
        <Button type="button" variant="ghost" onClick={close}>
          Cancel
        </Button>
        <Button className="golf-accent" type="submit">
          Save item
        </Button>
      </footer>
    </form>
  );
}
export function GolfRequestsPage(props: GolfOperationsRuntime) {
  const { book, operations, run, href, path } = props;
  const [tab, setTab] = useState("Live");
  const [filter, setFilter] = useState("All");
  const [kind, setKind] = useState("All");
  const [search, setSearch] = useState("");
  const [day, setDay] = useState("All days");
  const [historyStatus, setHistoryStatus] = useState("All statuses");
  const [limit, setLimit] = useState(20);
  const [expanded, setExpanded] = useState("");
  const [editor, setEditor] = useState<GolfMenuItem | null>(null);
  const [reassign, setReassign] = useState(false);
  const [robotId, setRobotId] = useState("");
  const [cancel, setCancel] = useState(false);
  const [detailTab, setDetailTab] = useState("Overview");
  const stats = useMemo(() => golfRequestStats(book), [book]);
  const serviceSettings = useMemo(() => readGolfAdmin(book).servicePoints, [book]);
  const historySummary = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, index) => 6 - index).map((day) => {
      const rows = stats.all.filter((request) => golfRequestDay(request) === day);
      const delivered = rows.filter((request) => request.status === "Delivered");
      return {
        label: day === 0 ? "Today" : ["Wed", "Thu", "Fri", "Sat", "Sun", "Mon"][6 - day],
        total: rows.length,
        onTime: delivered.filter((request) => request.lateMinutes === 0).length,
        late: delivered.filter((request) => request.lateMinutes > 0).length,
        cancelled: rows.filter((request) => request.status === "Cancelled").length,
        average: delivered.length
          ? delivered.reduce((sum, request) => sum + request.deliveredMinute! - request.placed, 0) /
            delivered.length
          : 0,
      };
    });
    const byKind = golfMenuKinds.map((kind) => {
      const rows = stats.all.filter(
        (request) =>
          request.category === kind && ["Delivered", "Cancelled"].includes(request.status),
      );
      return {
        kind,
        count: rows.length,
        onTime: rows.length
          ? (rows.filter((request) => request.status === "Delivered" && request.lateMinutes === 0)
              .length /
              rows.length) *
            100
          : 0,
      };
    });
    const items = new Map<string, { name: string; count: number; cents: number }>();
    for (const request of stats.all.filter((request) => request.status === "Delivered")) {
      const key = request.menuItemId ?? request.items;
      const item = items.get(key) ?? { name: request.items, count: 0, cents: 0 };
      items.set(key, { ...item, count: item.count + 1, cents: item.cents + request.amountCents });
    }
    return {
      days,
      byKind,
      items: [...items.values()].sort((a, b) => b.count - a.count).slice(0, 8),
    };
  }, [stats.all]);
  const open = golfOpenRequests(book);
  const detailId = decodeURIComponent(path.split("/")[2] ?? "");
  const request = detailId ? golfAllRequests(book).find((r) => r.id === detailId) : null;
  const active =
    !!request &&
    book.requests.some((r) => r.id === request.id) &&
    !["Delivered", "Cancelled"].includes(request.status);
  const ready = book.robots.filter(
    (r) => r.group === "Service" && r.status === "Ready" && r.bay === null,
  );
  const history = stats.all.filter(
    (r) =>
      ["Delivered", "Cancelled"].includes(r.status) &&
      (!search ||
        `${r.id} ${r.member} ${r.items} ${r.destination}`
          .toLowerCase()
          .includes(search.toLowerCase())) &&
      (day === "All days" || golfRequestDay(r) === Number(day.split(" ")[0])) &&
      (historyStatus === "All statuses" || r.status === historyStatus),
  );
  const points = golfServicePoints.map((name, index) => {
    const setting = serviceSettings.find((point) => point.name === name);
    const queue = open.filter((r) => r.source === name && r.status !== "On the way");
    const robots = book.robots.filter(
      (robot) =>
        setting?.robotIds.includes(robot.id) &&
        robot.bay === null &&
        !book.requests.some(
          (request) => request.robotId === robot.id && request.status === "On the way",
        ),
    );
    return {
      name,
      queue,
      robots,
      capacity: setting?.capacity ?? [4, 6, 4, 3, 2, 2][index],
      prep: setting?.prepMinutes ?? [4, 13, 3, 5, 4, 2][index],
      accepting: setting?.accepting ?? true,
      filled: stats.today.filter((r) => r.source === name && r.status === "Delivered").length,
    };
  });
  const slowestPoint = points.reduce(
    (slowest, point) => (point.prep > slowest.prep ? point : slowest),
    points[0]!,
  );
  const menuTotals = golfMenuKinds.map((category) => ({
    category,
    items: operations.menu.filter((item) => item.kind === category),
  }));
  const commonSummary = (
    <OpsPanel title={tab === "History" ? "Last seven days" : "Requests today"}>
      <div className="golf-ops-metrics">
        <OpsMetric
          value={tab === "History" ? stats.weekly : open.length}
          label={tab === "History" ? "requests" : "open"}
        />
        <OpsMetric
          value={tab === "History" ? stats.late : open.filter((r) => r.lateMinutes > 0).length}
          label={tab === "History" ? "delivered late" : "running late"}
        />
        <OpsMetric
          value={open.filter((r) => r.alcohol && !r.idChecked).length}
          label="with an ID check"
        />
        <OpsMetric value={`${stats.average.toFixed(1)} min`} label="average delivery" />
      </div>
      {tab === "Menu" && (
        <p>
          {operations.menu.filter((i) => i.available).length} available of {operations.menu.length}{" "}
          menu items
        </p>
      )}
    </OpsPanel>
  );
  const action = (row: GolfRequest) =>
    run(() => advanceGolfRequest(book, row.id), `${row.id}: delivery progress updated.`);
  const detailContent = request ? (
    <>
      <OpsPanel
        title="Delivery"
        actions={
          <OpsBadge
            tone={request.status === "Cancelled" ? "muted" : request.lateMinutes ? "late" : "good"}
          >
            {request.status}
          </OpsBadge>
        }
      >
        {request.status !== "Cancelled" && <RequestSteps request={request} />}
        {detailTab === "Activity" ? (
          <div className="golf-ops-activity">
            <p>
              <strong>{golfTime((request.placed + 1440) % 1440)}</strong> Member placed this
              request.
            </p>
            {request.accepted && <p>Kitchen accepted the request.</p>}
            {request.robotId && (
              <p>{book.robots.find((r) => r.id === request.robotId)?.name} assigned to delivery.</p>
            )}
            {request.idChecked && <p>Member’s ID verified for handover.</p>}
            {request.handedOver && (
              <p>Handed over and {golfMoney(request.amountCents)} charged to the house account.</p>
            )}
            {request.status === "Cancelled" && <p>Cancelled before handover. No charge posted.</p>}
          </div>
        ) : (
          <>
            <div className="golf-ops-detail-grid">
              <div>
                <span>Member</span>
                <strong>{request.member}</strong>
              </div>
              <div>
                <span>From</span>
                <strong>{request.source}</strong>
              </div>
              <div>
                <span>Deliver to</span>
                <strong>{request.destination}</strong>
              </div>
              <div>
                <span>Robot</span>
                <a href={request.robotId ? href(`/robots/${request.robotId}`) : undefined}>
                  {book.robots.find((r) => r.id === request.robotId)?.name ?? "Not assigned"}
                </a>
              </div>
              <div>
                <span>Placed</span>
                <strong>{golfTime((request.placed + 1440 * 7) % 1440)}</strong>
              </div>
              <div>
                <span>Due</span>
                <strong>{golfTime((request.due + 1440 * 7) % 1440)}</strong>
              </div>
            </div>
            <div className="golf-ops-order-line">
              <Wine />
              <strong>{request.items}</strong>
              <span>{golfMoney(request.amountCents)}</span>
            </div>
            <p className="golf-ops-muted">
              Charged to the member’s house account when handed over.
            </p>
          </>
        )}
        {active && (
          <div className="golf-ops-toolbar">
            {request.alcohol && !request.idChecked && (
              <Button
                variant="outline"
                onClick={() =>
                  run(
                    () => checkGolfRequestId(book, request.id),
                    `${request.id}: member ID checked.`,
                  )
                }
              >
                <ShieldCheck />
                Confirm ID checked
              </Button>
            )}
            <Button className="golf-accent" onClick={() => action(request)}>
              {request.status === "New"
                ? "Accept request"
                : request.status === "Preparing"
                  ? "Dispatch ready robot"
                  : "Mark delivered"}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setRobotId("");
                setReassign(true);
              }}
            >
              Reassign robot
            </Button>
            <Button variant="ghost" onClick={() => setCancel(true)}>
              Cancel request
            </Button>
          </div>
        )}
      </OpsPanel>
      <OpsPanel title="Member’s requests this week">
        <div className="golf-ops-list">
          {stats.all
            .filter((r) => r.member === request.member)
            .slice(0, 12)
            .map((row) => (
              <a className="golf-ops-linked-row" key={row.id} href={href(`/requests/${row.id}`)}>
                <span>
                  <strong>{row.items}</strong>
                  <small>
                    {row.destination} · {row.id}
                  </small>
                </span>
                <OpsBadge tone={row.status === "Cancelled" ? "muted" : "good"}>
                  {row.status}
                </OpsBadge>
                <span>{golfMoney(row.amountCents)}</span>
                <ChevronRight />
              </a>
            ))}
        </div>
      </OpsPanel>
    </>
  ) : (
    <OpsPanel title="Request not found">
      <a href={href("/requests")}>Return to requests</a>
    </OpsPanel>
  );
  return (
    <>
      <OpsFrame
        title={detailId ? (request?.destination ?? "Request not found") : "Requests"}
        summary={
          detailId ? (
            <>
              <a href={href("/requests")}>
                <ArrowLeft />
                Requests
              </a>{" "}
              · {detailId}
            </>
          ) : (
            <>
              {stats.today.length} requests today <span>·</span> {stats.weekly.toLocaleString()} in
              the last 7 days <span>·</span> 6 service points
            </>
          )
        }
        tabs={detailId ? ["Overview", "Activity"] : ["Live", "History", "Menu"]}
        tab={detailId ? detailTab : tab}
        onTabChange={detailId ? setDetailTab : setTab}
        aside={
          <>
            {detailId && request ? (
              <OpsPanel title="Request details">
                <dl className="golf-ops-dl">
                  <dt>Reference</dt>
                  <dd>{request.id}</dd>
                  <dt>Order total</dt>
                  <dd>{golfMoney(request.amountCents)}</dd>
                  <dt>ID at handover</dt>
                  <dd>
                    {request.alcohol
                      ? request.idChecked
                        ? "Checked"
                        : "Required"
                      : "Not required"}
                  </dd>
                  <dt>Account</dt>
                  <dd>{request.handedOver ? "Posted once" : "Not charged"}</dd>
                </dl>
                <Button variant="ghost" onClick={() => navigator.clipboard?.writeText(request.id)}>
                  <Copy />
                  Copy reference
                </Button>
              </OpsPanel>
            ) : tab === "History" ? (
              commonSummary
            ) : null}
          </>
        }
      >
        {detailId ? (
          detailContent
        ) : tab === "Live" ? (
          <>
            <OpsPanel
              title="Service points"
              className="golf-ops-service-points"
              actions={<small>Prep target 10 min</small>}
            >
              <div className="golf-ops-point-grid">
                {points.map((point, index) => {
                  const Icon = servicePointIcons[index] ?? Store;
                  return (
                    <article
                      className="golf-ops-point"
                      key={point.name}
                      aria-label={`${point.name} service point`}
                    >
                      <header>
                        <span className="golf-ops-point-identity">
                          <span className="golf-ops-point-icon">
                            <Icon />
                          </span>
                          <span className="golf-ops-point-name">
                            <strong>{point.name}</strong>
                            <small>{point.filled} filled today</small>
                          </span>
                        </span>
                        <OpsBadge
                          tone={
                            !point.accepting
                              ? "muted"
                              : point.prep > 10
                                ? "late"
                                : point.robots.length
                                  ? "good"
                                  : "muted"
                          }
                        >
                          {!point.accepting
                            ? "Paused"
                            : point.prep > 10
                              ? "Slow"
                              : point.robots.length
                                ? "On pace"
                                : "No robot"}
                        </OpsBadge>
                      </header>
                      <div className="golf-ops-point-metrics">
                        <div>
                          <span>Queue</span>
                          <Progress
                            value={point.queue.length}
                            max={point.capacity}
                            aria-label={`${point.name} queue`}
                          />
                          <strong>
                            {point.queue.length} of {point.capacity}
                          </strong>
                        </div>
                        <div>
                          <span>Prep</span>
                          <Progress
                            value={point.prep}
                            max={20}
                            aria-label={`${point.name} preparation`}
                            className={point.prep > 10 ? "slow" : ""}
                          />
                          <strong>{point.prep} min</strong>
                        </div>
                        <div className="golf-ops-point-docked">
                          <span>Docked</span>
                          <div>
                            {point.robots.length ? (
                              point.robots.map((robot) => (
                                <span className="golf-ops-point-robot" key={robot.id}>
                                  <Bot />
                                  {robot.name}
                                </span>
                              ))
                            ) : (
                              <span className="golf-ops-point-no-robot">No robot docked</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
              <p className="golf-ops-footnote golf-ops-service-footnote">
                <span>
                  <Clock3 />
                  {slowestPoint.name} takes {slowestPoint.prep} min
                </span>
                <span>·</span>
                {open.filter((r) => r.status === "Preparing").length +
                  open.filter((r) => r.status === "New").length}{" "}
                orders in hand <span>·</span>{" "}
                {points.reduce((total, point) => total + point.robots.length, 0)} robots docked{" "}
                <a href={href("/settings/service-points")}>
                  Manage service points
                  <ArrowUpRight />
                </a>
              </p>
            </OpsPanel>
            <OpsPanel
              title="Today’s requests"
              className="golf-ops-today-requests"
              actions={
                <OpsChoices
                  label="Request status"
                  options={["All", "New", "Preparing", "On the way", "Done"]}
                  value={filter}
                  onChange={setFilter}
                  counts={Object.fromEntries(
                    ["New", "Preparing", "On the way"].map((status) => [
                      status,
                      book.requests.filter((request) => request.status === status).length,
                    ]),
                  )}
                  countNoun="requests"
                />
              }
            >
              <div className="golf-ops-list">
                {book.requests
                  .filter(
                    (r) =>
                      filter === "All" ||
                      (filter === "Done"
                        ? ["Delivered", "Cancelled"].includes(r.status)
                        : r.status === filter),
                  )
                  .map((row) => (
                    <article className="golf-ops-request-row" key={row.id}>
                      <div className="golf-ops-request-line">
                        <Button
                          variant="ghost"
                          aria-expanded={expanded === row.id}
                          aria-label={`Expand ${row.id}`}
                          className="golf-ops-expand h-7 w-6 min-w-0 p-0"
                          onClick={() => setExpanded(expanded === row.id ? "" : row.id)}
                        >
                          <ChevronRight />
                        </Button>
                        <a href={href(`/requests/${row.id}`)}>
                          <small>{row.source}</small>
                          <strong>{row.destination}</strong>
                        </a>
                        <OpsBadge
                          tone={
                            row.lateMinutes ? "late" : row.status === "Cancelled" ? "muted" : "good"
                          }
                        >
                          {row.lateMinutes ? `+${row.lateMinutes} min` : row.status}
                        </OpsBadge>
                        <span className="golf-ops-request-member">
                          {row.member}
                          <small>
                            {book.robots.find((r) => r.id === row.robotId)?.name ?? "Not assigned"}
                          </small>
                        </span>
                        <span>
                          {golfTime(row.placed)}
                          <small>placed</small>
                        </span>
                        <span>
                          {golfTime(row.due)}
                          <small>due</small>
                        </span>
                        {row.status === "New" ? (
                          <Button
                            className="golf-accent"
                            size="sm"
                            onClick={() =>
                              run(() => acceptGolfRequest(book, row.id), `${row.id}: accepted.`)
                            }
                          >
                            Accept
                          </Button>
                        ) : (
                          <a
                            className="golf-ops-open"
                            aria-label={`Open ${row.id}`}
                            href={href(`/requests/${row.id}`)}
                          >
                            <ArrowUpRight />
                          </a>
                        )}
                      </div>
                      {expanded === row.id && (
                        <div className="golf-ops-request-expanded">
                          <p>
                            {row.items} · {golfMoney(row.amountCents)}{" "}
                            {row.alcohol && "· ID at handover"}
                          </p>
                          {row.status !== "Cancelled" && <RequestSteps request={row} />}
                          <a href={href(`/requests/${row.id}`)}>
                            Open request details
                            <ArrowUpRight />
                          </a>
                        </div>
                      )}
                    </article>
                  ))}
              </div>
            </OpsPanel>
          </>
        ) : tab === "History" ? (
          <>
            <OpsPanel title="Requests over seven days">
              <GolfHistoryMatrix
                days={historySummary.days}
                onSelect={(index) => {
                  setDay(`${6 - index} days ago`);
                  setLimit(20);
                }}
              />
              <p className="golf-ops-footnote">
                {stats.weekly.toLocaleString()} requests · {golfMoney(stats.revenue)} delivered ·{" "}
                {stats.late} delivered after target
              </p>
            </OpsPanel>
            <div className="golf-ops-history-breakdown">
              <OpsPanel title="Top items" actions={<small>Handed this week</small>}>
                {historySummary.items.map((item, index) => (
                  <div className="golf-ops-top-item" key={item.name}>
                    <small>{index + 1}</small>
                    <div>
                      <strong>{item.name}</strong>
                      <Progress
                        value={item.count}
                        max={historySummary.items[0]?.count ?? 1}
                        aria-label={`${item.name} fulfilled requests`}
                      />
                    </div>
                    <span>
                      {item.count}
                      <small>{golfMoney(item.cents)}</small>
                    </span>
                  </div>
                ))}
              </OpsPanel>
              <OpsPanel title="By kind" actions={<small>Closed this week</small>}>
                <table className="golf-ops-kind-table">
                  <thead>
                    <tr>
                      <th>Kind</th>
                      <th>Requests</th>
                      <th>On time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historySummary.byKind.map((row) => (
                      <tr key={row.kind}>
                        <th>{row.kind}</th>
                        <td>{row.count}</td>
                        <td>{row.onTime.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </OpsPanel>
            </div>
            <OpsPanel title="Request history">
              <div className="golf-ops-toolbar">
                <OpsSearch
                  label="Search requests"
                  value={search}
                  onChange={(value) => {
                    setSearch(value);
                    setLimit(20);
                  }}
                />
                <OpsFilter
                  label="Day"
                  value={day}
                  options={["All days", ...Array.from({ length: 7 }, (_, i) => `${i} days ago`)]}
                  onChange={(value) => {
                    setDay(value);
                    setLimit(20);
                  }}
                />
                <OpsFilter
                  label="Status"
                  value={historyStatus}
                  options={["All statuses", "Delivered", "Cancelled"]}
                  onChange={(value) => {
                    setHistoryStatus(value);
                    setLimit(20);
                  }}
                />
              </div>
              <div className="golf-ops-list">
                {history.slice(0, limit).map((row) => (
                  <a
                    className="golf-ops-linked-row"
                    key={row.id}
                    href={href(`/requests/${row.id}`)}
                  >
                    <span>
                      <strong>{row.items}</strong>
                      <small>
                        {row.member} · {row.destination}
                      </small>
                    </span>
                    <OpsBadge tone={row.status === "Cancelled" ? "muted" : "good"}>
                      {row.status}
                    </OpsBadge>
                    <span>{golfMoney(row.amountCents)}</span>
                    <ChevronRight />
                  </a>
                ))}
              </div>
              {!history.length && (
                <p className="golf-ops-empty">No requests match these filters.</p>
              )}
              <footer className="golf-ops-footer">
                <span>
                  Showing {Math.min(limit, history.length)} of {history.length}
                </span>
                {limit < history.length && (
                  <Button variant="ghost" onClick={() => setLimit(limit + 20)}>
                    Show 20 more
                  </Button>
                )}
              </footer>
            </OpsPanel>
          </>
        ) : (
          <OpsPanel
            title="Items"
            actions={
              <Button
                className="golf-accent"
                size="sm"
                onClick={() =>
                  setEditor({
                    id: `golf-menu-${crypto.randomUUID()}`,
                    name: "",
                    kind: "Drinks",
                    priceCents: 0,
                    prep: 1,
                    points: [],
                    alcohol: false,
                    available: true,
                  })
                }
              >
                <Plus />
                Add item
              </Button>
            }
          >
            <OpsChoices
              label="Menu kind"
              options={["All", ...golfMenuKinds]}
              value={kind}
              onChange={setKind}
            />
            {menuTotals
              .filter((group) => kind === "All" || group.category === kind)
              .map((group) => (
                <section key={group.category} className="golf-ops-menu-group">
                  <h3>
                    {group.category}
                    <small>{group.items.length}</small>
                  </h3>
                  {group.items.map((item) => {
                    const sales = stats.all.filter(
                      (r) =>
                        r.status === "Delivered" &&
                        (r.menuItemId === item.id || (!r.menuItemId && r.items === item.name)),
                    );
                    return (
                      <article className="golf-ops-menu-row" key={item.id}>
                        <div>
                          <Button variant="ghost" onClick={() => setEditor(item)}>
                            {item.name}
                          </Button>
                          {item.alcohol && (
                            <OpsBadge>
                              <ShieldCheck />
                              ID check
                            </OpsBadge>
                          )}
                          <small>{item.points.join(", ")}</small>
                        </div>
                        <span>
                          {golfMoney(item.priceCents)}
                          <small>each</small>
                        </span>
                        <span>
                          {item.prep} min<small>prep</small>
                        </span>
                        <span className="golf-ops-menu-sold">
                          {sales.length}
                          <small>sold this week</small>
                        </span>
                        <span className="golf-ops-menu-revenue">
                          {golfMoney(sales.reduce((sum, r) => sum + r.amountCents, 0))}
                          <small>in sales</small>
                        </span>
                        <Switch
                          aria-label={`${item.name} on the menu`}
                          checked={item.available}
                          onCheckedChange={() =>
                            run(
                              () => toggleGolfMenuItem(book, item.id),
                              `${item.name}: availability changed.`,
                            )
                          }
                        />
                      </article>
                    );
                  })}
                </section>
              ))}
          </OpsPanel>
        )}
      </OpsFrame>
      <OpsDialog
        title={editor?.name ? "Edit item" : "Add item"}
        description="Set price, preparation and the service points that make this item."
        open={!!editor}
        onClose={() => setEditor(null)}
      >
        {editor && (
          <MenuForm key={editor.id} item={editor} props={props} close={() => setEditor(null)} />
        )}
      </OpsDialog>
      <OpsDialog
        title="Reassign robot"
        description="Choose an available service robot for this request."
        open={reassign}
        onClose={() => setReassign(false)}
      >
        <OpsSelect
          label="Ready robot"
          value={robotId}
          options={ready.map((r) => ({ value: r.id, label: `${r.name} · ${r.battery}%` }))}
          onChange={setRobotId}
        />
        {!ready.length && <p>No robots are available. Release a charging robot first.</p>}
        <Button
          className="golf-accent"
          disabled={!robotId}
          onClick={() => {
            if (
              request &&
              run(
                () => reassignGolfRequest(book, request.id, robotId),
                `${request.id}: robot reassigned.`,
              )
            )
              setReassign(false);
          }}
        >
          Assign robot
        </Button>
      </OpsDialog>
      <OpsDialog
        title="Cancel request?"
        description="Cancel before handover. The member’s house account will not be charged."
        open={cancel}
        onClose={() => setCancel(false)}
      >
        <div className="golf-ops-toolbar">
          <Button variant="ghost" onClick={() => setCancel(false)}>
            Keep request
          </Button>
          <Button
            className="golf-accent"
            onClick={() => {
              if (
                request &&
                run(
                  () => cancelGolfRequest(book, request.id),
                  `${request.id}: cancelled without a charge.`,
                )
              )
                setCancel(false);
            }}
          >
            Confirm cancellation
          </Button>
        </div>
      </OpsDialog>
    </>
  );
}
