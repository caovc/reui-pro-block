import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type MouseEvent,
} from "react";
import {
  ArrowDownToLine,
  ArrowUpRight,
  Bell,
  Bot,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  Flag,
  Grid2X2,
  Leaf,
  Luggage,
  Menu,
  Minus,
  Plus,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  Trophy,
  Umbrella,
  Users,
  Utensils,
  Wine,
  Wrench,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { ProgressCircle } from "@/components/reui/progress-circle";
import { SidebarRailButton } from "@/components/reui/sidebar";
import {
  Stepper,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperTitle,
} from "@/components/reui/stepper";
import { MiniTrend } from "@/blocks/data/sparkline-primitives";
import { Progress } from "@/components/ui/template-progress";
import { GolfDotMatrix } from "./golf-robot-fleet-dot-matrix";
import { readGolfOperations } from "./golf-robot-fleet-operations-model";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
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
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { SidebarProvider } from "@/components/ui/sidebar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIsMobile } from "@/hooks/use-mobile";
import courseArt from "./golf-robot-fleet-course.webp";
import {
  acceptGolfRequest,
  assignGolfTechnician,
  normalizeGolfDocks,
  golfRobotDock,
  golfRobotLocation,
  advanceGolfRequest,
  checkGolfRequestId,
  createGolfBook,
  dispatchGolfRanger,
  golfAssistantReply,
  golfClubName,
  golfNowMinute,
  golfOpenRequests,
  golfTime,
  readGolfDashboard,
  releaseGolfRobot,
  sendGolfRobotToBarn,
  setGolfHoleCondition,
  type GolfBook,
  type GolfGroup,
  type GolfHole,
  type GolfRequest,
} from "./golf-robot-fleet-model.ts";
import { GolfShellProvider, GolfFeedback, GolfBeaconButton } from "./golf-robot-fleet-context";
import { readGolfAlertSummary } from "./golf-robot-fleet-admin-model";
import { departGolfTeeTime, readGolfClubMembers } from "./golf-robot-fleet-club-model";
import { useGolfRoute, golfPages } from "./golf-robot-fleet-route";
import "./golf-robot-fleet.css";
const GolfClubPage = lazy(() =>
  import("./golf-robot-fleet-club").then((module) => ({ default: module.GolfClubPage })),
);
const GolfAdminPage = lazy(() =>
  import("./golf-robot-fleet-admin").then((module) => ({ default: module.GolfAdminPage })),
);
const GolfOperationsPage = lazy(() =>
  import("./golf-robot-fleet-operations").then((module) => ({
    default: module.GolfOperationsPage,
  })),
);

type SearchState = "open" | "closed" | "transferred";

function dismissSearch(state: SearchState): SearchState {
  return state === "open" ? "closed" : state;
}

type View = "Live" | "Operations" | "Service" | "Course";
type Detail =
  | { type: "request" | "robot"; id: string }
  | { type: "hole"; id: number }
  | { type: "alerts" | "club" };
const storageKey = "bricklane.golf-robot-fleet.v1";
const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const views: View[] = ["Live", "Operations", "Service", "Course"];
const hourly = [10, 16, 24, 32, 36, 42, 34, 26, 21, 42, 50, 38, 26];
function readSnapshot() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || "null") as GolfBook | null;
    if (
      data?.version === 1 &&
      data.holes?.length === 18 &&
      data.robots?.length === 54 &&
      data.teeTimes?.length === 69 &&
      Array.isArray(data.shopSales) &&
      Array.isArray(data.requests) &&
      data.requests.every(
        (request) =>
          typeof request.id === "string" &&
          ["New", "Preparing", "On the way", "Delivered", "Cancelled"].includes(request.status),
      ) &&
      data.robots.every(
        (robot) =>
          typeof robot.name === "string" &&
          ["Working", "Ready", "Charging", "Down"].includes(robot.status),
      )
    )
      return normalizeGolfDocks(data);
  } catch {
    /* Invalid or unavailable browser storage starts a fresh local club. */
  }
  return createGolfBook();
}
function Panel({
  title,
  meta,
  children,
  footer,
  className = "",
}: {
  title: string;
  meta?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <Frame variant="ghost" className={`golf-panel ${className}`} role="region" aria-label={title}>
      <FramePanel fit>
        <header className="golf-panel-heading">
          <h2>{title}</h2>
          {meta && <span>{meta}</span>}
        </header>
        {children}
        {footer && <footer className="golf-panel-footer">{footer}</footer>}
      </FramePanel>
    </Frame>
  );
}
function RequestIcon({ request }: { request: GolfRequest }) {
  const Icon =
    request.category === "Drinks"
      ? Wine
      : request.category === "Food"
        ? Utensils
        : request.category === "Comfort"
          ? Umbrella
          : request.category === "Bags"
            ? Luggage
            : Flag;
  return (
    <span className="golf-item-icon">
      <Icon />
    </span>
  );
}
function StateBadge({
  children,
  tone = "quiet",
}: {
  children: ReactNode;
  tone?: "quiet" | "good" | "late" | "bad";
}) {
  return (
    <Badge variant="outline" className="golf-state" data-tone={tone}>
      {children}
    </Badge>
  );
}

export function GolfRobotFleet() {
  return (
    <SidebarProvider defaultOpen={false} className="golf-provider">
      <GolfDashboard />
    </SidebarProvider>
  );
}

export default GolfRobotFleet;
function GolfDashboard() {
  const mobile = useIsMobile(1024);
  const route = useGolfRoute();
  const [ledger, setLedger] = useState(() => ({ book: readSnapshot(), history: [] as GolfBook[] }));
  const book = ledger.book;
  const clubName = (book.admin?.profile.name || golfClubName).replace(/\s+Golf Club$/i, "");
  const memberRecords = useMemo(() => readGolfClubMembers(book), [book]);
  const members = memberRecords.map((member) => member.name);
  const stats = readGolfDashboard(book);
  const alertSummary = useMemo(() => readGolfAlertSummary(book), [book]);
  const operations = useMemo(() => readGolfOperations(book), [book]);
  const groundsJobs = operations.jobs.filter((job) => job.status !== "Done");
  const requests = golfOpenRequests(book);
  const [view, setView] = useState<View>("Live");
  const [selectedHole, setSelectedHole] = useState(14);
  const [layers, setLayers] = useState(["Requests", "Service", "Grounds"]);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [sectionsOpen, setSectionsOpen] = useState(false);
  const [searchState, setSearchState] = useState<SearchState>("closed");
  const [beaconOpen, setBeaconOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [requestFilter, setRequestFilter] = useState("All");
  const [chartPeriod, setChartPeriod] = useState("Week");
  const [hour, setHour] = useState(8);
  const [message, setMessage] = useState("");
  const [question, setQuestion] = useState("");
  const [chat, setChat] = useState(() => [
    { role: "assistant", text: golfAssistantReply(book, "How is the club doing?") },
  ]);
  const [zoom, setZoom] = useState(1.1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [mapSelection, setMapSelection] = useState<Detail | null>(null);
  const pointer = useRef<{ id: number; x: number; y: number; panX: number; panY: number } | null>(
    null,
  );
  const opener = useRef<HTMLElement | SVGElement | null>(null);
  const searchButton = useRef<HTMLButtonElement>(null);
  const searchOpener = useRef<HTMLElement | SVGElement | null>(null);
  const mapViewport = useRef<HTMLDivElement>(null);
  const activeHole = book.holes.find((hole) => hole.id === selectedHole)!;
  const basePan = mobile
    ? { x: (800 - activeHole.x * 16) * zoom, y: (450 - activeHole.y * 9) * zoom }
    : { x: -80, y: 0 };
  const displayPan = { x: basePan.x + pan.x, y: basePan.y + pan.y };

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(book));
    } catch {
      /* Local session remains usable. */
    }
  }, [book]);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        const active = document.activeElement;
        if (
          (active instanceof HTMLElement || active instanceof SVGElement) &&
          !active.closest(".golf-search-dialog")
        ) {
          searchOpener.current = active === document.body ? searchButton.current : active;
        }
        setSearchState((state) => (state === "open" ? "closed" : "open"));
      }
    };
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);
  useEffect(() => {
    const closeOverlays = () => {
      setSectionsOpen(false);
      setMapSelection(null);
      setDetail(null);
      setSearchState(dismissSearch);
      setBeaconOpen(false);
      setView("Live");
    };
    window.addEventListener("hashchange", closeOverlays);
    return () => window.removeEventListener("hashchange", closeOverlays);
  }, []);
  function transact(update: (book: GolfBook) => GolfBook, notice: string) {
    try {
      const next = update(book);
      if (next === book) {
        setMessage(notice);
        return;
      }
      setLedger((current) => ({
        book: next,
        history: [...current.history.slice(-19), current.book],
      }));
      setMessage(notice);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "This action could not be completed.");
    }
  }
  function undo() {
    setLedger((current) => ({
      book: current.history.at(-1) ?? current.book,
      history: current.history.slice(0, -1),
    }));
    setMessage("Last club change undone.");
  }
  function remember(element: EventTarget | null) {
    if (element instanceof HTMLElement || element instanceof SVGElement) opener.current = element;
  }
  function openDetail(next: Detail, element?: EventTarget | null) {
    if (element instanceof HTMLElement || element instanceof SVGElement) {
      const popup = element.closest('[data-slot="popover-content"]');
      const trigger = popup?.id
        ? document.querySelector<HTMLElement>(
            `[data-slot="popover-trigger"][aria-controls="${CSS.escape(popup.id)}"]`,
          )
        : null;
      remember(trigger ?? element);
    }
    setMapSelection(null);
    setMessage("");
    setDetail(next);
  }
  function restoreFocus(event: Event, target = opener.current) {
    event.preventDefault();
    if (target?.isConnected) {
      target.focus();
      if (document.activeElement === target) return;
    }
    searchButton.current?.focus();
  }
  function selectHole(id: number, center = false) {
    const next = ((id - 1 + 18) % 18) + 1;
    setSelectedHole(next);
    setMapSelection(null);
    if (center && mapViewport.current) {
      const hole = book.holes[next - 1];
      const width = mapViewport.current.clientWidth;
      const height = mapViewport.current.clientHeight;
      const target = width >= 1024 ? (width - 440) / 2 : width / 2;
      setPan({
        x:
          target -
          width / 2 -
          ((hole.x / 100) * 1600 - 800) * zoom -
          (mobile ? (800 - hole.x * 16) * zoom : -80),
        y:
          height * 0.58 -
          height / 2 -
          ((hole.y / 100) * 900 - 450) * zoom -
          (mobile ? (450 - hole.y * 9) * zoom : 0),
      });
    }
  }
  function accept(request: GolfRequest) {
    transact(
      (current) => acceptGolfRequest(current, request.id),
      `${request.id} accepted. ${request.source} is preparing it.`,
    );
  }
  function sendCaddies() {
    const time =
      book.teeTimes.find((time) => time.status === "On the tee") ??
      book.teeTimes.find(
        (time) => time.minute >= golfNowMinute && ["Checked in", "Booked"].includes(time.status),
      );
    if (!time) {
      setMessage("No groups are waiting for departure.");
      return;
    }
    try {
      const result = departGolfTeeTime(book, time.id);
      transact(() => result.book, result.notice);
    } catch (issue) {
      setMessage(issue instanceof Error ? issue.message : "The group could not depart.");
    }
  }
  function technician() {
    transact(assignGolfTechnician, "A technician is assigned to Dunelet at hole 14.");
  }
  function ask(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setChat((current) => [
      ...current,
      { role: "user", text: trimmed },
      { role: "assistant", text: golfAssistantReply(book, trimmed) },
    ]);
    setQuestion("");
  }
  function sectionHref(label: string) {
    return route.href(golfPages[label as keyof typeof golfPages] ?? "/settings");
  }
  function closeSections(event: MouseEvent<HTMLAnchorElement>) {
    if (!event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey)
      setSectionsOpen(false);
  }
  const navigation = [
    { label: "Dashboard", icon: Grid2X2 },
    { label: "Tee sheet", icon: CalendarDays },
    { label: "Members", icon: Users },
    { label: "Events", icon: Trophy },
    { label: "Pro shop", icon: Store },
    { label: "Requests", icon: ClipboardList },
    { label: "Robots", icon: Bot },
    { label: "Course", icon: Flag },
  ];
  const displayedRequests = book.requests.filter(
    (request) =>
      requestFilter === "All" ||
      (requestFilter === "Done"
        ? ["Delivered", "Cancelled"].includes(request.status)
        : request.status === requestFilter),
  );
  const requestDetail =
    detail?.type === "request"
      ? book.requests.find((request) => request.id === detail.id)
      : undefined;
  const robotDetail =
    detail?.type === "robot" ? book.robots.find((robot) => robot.id === detail.id) : undefined;
  const holeDetail =
    detail?.type === "hole" ? book.holes.find((hole) => hole.id === detail.id) : undefined;

  function requestRows(compact = false) {
    const items = compact
      ? [...requests].sort((a, b) => {
          const rank = (request: GolfRequest) =>
            request.status === "New"
              ? 0
              : request.lateMinutes
                ? 1
                : request.status === "Preparing"
                  ? 2
                  : 3;
          return rank(a) - rank(b);
        })
      : displayedRequests;
    return (
      <ul className={compact ? "golf-live-requests" : "golf-request-list"}>
        {items.map((request) => (
          <li key={request.id}>
            <RequestIcon request={request} />
            <button
              type="button"
              className="golf-request-title"
              onClick={(event) =>
                openDetail({ type: "request", id: request.id }, event.currentTarget)
              }
              aria-label={`Review ${request.id} for ${request.member}`}
            >
              <strong>{request.destination}</strong>
              <span>
                {compact ? request.member.split(" ")[0] : request.member}, {request.items}
              </span>
              {!compact && (
                <small>
                  {request.source} · {golfTime(request.placed)} placed · {golfTime(request.due)} due
                </small>
              )}
            </button>
            {request.status === "New" ? (
              <Button
                size="xs"
                className="golf-accent"
                aria-label={`Accept ${request.id} for ${request.member}`}
                onClick={() => accept(request)}
              >
                Accept
              </Button>
            ) : (
              <StateBadge
                tone={
                  request.lateMinutes ? "late" : request.status === "On the way" ? "good" : "quiet"
                }
              >
                {request.lateMinutes ? `+${request.lateMinutes} min` : request.status}
              </StateBadge>
            )}
            {!compact && (
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Show the steps of ${request.id}`}
                onClick={(event) =>
                  openDetail({ type: "request", id: request.id }, event.currentTarget)
                }
              >
                <ChevronRight />
              </Button>
            )}
          </li>
        ))}
      </ul>
    );
  }
  function layerControls() {
    return (
      <div className="golf-layers" role="group" aria-label="Course map layers">
        {["Requests", "Service", "Caddies", "Grounds"].map((layer) => (
          <Button
            key={layer}
            variant="ghost"
            size="sm"
            aria-pressed={layers.includes(layer)}
            onClick={() =>
              setLayers((current) =>
                current.includes(layer)
                  ? current.filter((value) => value !== layer)
                  : [...current, layer],
              )
            }
          >
            <span className="golf-live-dot" />
            {layer}
            <span>
              {layer === "Requests"
                ? stats.openRequests
                : book.robots.filter((robot) => robot.group === layer).length}
            </span>
          </Button>
        ))}
      </div>
    );
  }
  function mapPopover(
    content: ReactNode,
    target: Detail,
    label: string,
    x: number,
    y: number,
    children: ReactNode,
    className = "",
  ) {
    const open =
      mapSelection?.type === target.type &&
      "id" in mapSelection &&
      "id" in target &&
      mapSelection.id === target.id;
    return (
      <Popover
        key={`${target.type}-${"id" in target ? target.id : ""}`}
        open={open}
        onOpenChange={(next) => setMapSelection(next ? target : null)}
      >
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className={`golf-marker ${className}`}
            aria-label={label}
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            {children}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="golf-popup" side="top" sideOffset={12} collisionPadding={12}>
          {content}
        </PopoverContent>
      </Popover>
    );
  }
  const accountMenu = (className: string) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className={className}
          aria-label="Account menu for Ada Cypress"
        >
          AC
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="golf-popup">
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <a href={route.href("/settings/profile")}>{clubName} club profile</a>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => setResetOpen(true)}>
          Reset local club demo
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
  const courseMap = (
    <div
      className="golf-map"
      ref={mapViewport}
      role="region"
      aria-label="Juniper Dunes live course map"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        const vectors: Record<string, [number, number]> = {
          ArrowLeft: [80, 0],
          ArrowRight: [-80, 0],
          ArrowUp: [0, 80],
          ArrowDown: [0, -80],
        };
        if (vectors[event.key]) {
          event.preventDefault();
          const [x, y] = vectors[event.key];
          setPan((current) => ({ x: current.x + x, y: current.y + y }));
        }
      }}
      onPointerDown={(event) => {
        if (
          (event.target as HTMLElement).closest("button,[data-slot=popover-content]") ||
          event.button !== 0
        )
          return;
        pointer.current = {
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          panX: pan.x,
          panY: pan.y,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const drag = pointer.current;
        if (!drag || drag.id !== event.pointerId) return;
        setPan({ x: drag.panX + event.clientX - drag.x, y: drag.panY + event.clientY - drag.y });
      }}
      onPointerUp={() => {
        pointer.current = null;
      }}
      onPointerCancel={() => {
        pointer.current = null;
      }}
    >
      <div
        className="golf-map-world"
        style={{
          transform: `translate(calc(-50% + ${displayPan.x}px),calc(-50% + ${displayPan.y}px)) scale(${zoom})`,
        }}
      >
        <img
          src={courseArt}
          alt="Original illustrated woodland golf course with fairways, lakes, club buildings and cart paths"
          draggable={false}
        />
        <div className="golf-map-shade" />
        {[
          ["Clubhouse", 14, 12],
          ["Pool", 25, 18],
          ["Courts", 21, 10],
          ["Robot barn", 61, 89],
          ["Halfway lodge", 35, 48],
        ].map(([label, x, y]) => (
          <span key={label} className="golf-landmark" style={{ left: `${x}%`, top: `${y}%` }}>
            {label}
          </span>
        ))}
        {book.holes.map((hole) => (
          <Button
            key={hole.id}
            variant="ghost"
            size="icon-sm"
            className="golf-hole-marker"
            data-tone={
              hole.condition === "Closed"
                ? "closed"
                : hole.pace >= 10
                  ? "slow"
                  : hole.pace >= 5
                    ? "behind"
                    : "pace"
            }
            data-selected={selectedHole === hole.id || undefined}
            aria-label={`Hole ${hole.id}, ${hole.pace ? `+${hole.pace} min` : "On pace"}`}
            style={{ left: `${hole.x}%`, top: `${hole.y}%` }}
            onClick={(event) => {
              selectHole(hole.id);
              openDetail({ type: "hole", id: hole.id }, event.currentTarget);
            }}
          >
            {hole.id}
          </Button>
        ))}
        {layers.includes("Requests") &&
          requests.map((request, index) => {
            const hole = book.holes[request.hole - 1];
            return mapPopover(
              <>
                <header>
                  <strong>{request.id}</strong>
                  <StateBadge tone={request.lateMinutes ? "late" : "good"}>
                    {request.lateMinutes ? `${request.lateMinutes} min late` : request.status}
                  </StateBadge>
                </header>
                <p>{request.member}</p>
                <dl>
                  <dt>Items</dt>
                  <dd>{request.items}</dd>
                  <dt>From</dt>
                  <dd>{request.source}</dd>
                  <dt>To</dt>
                  <dd>{request.destination}</dd>
                  <dt>Due</dt>
                  <dd>{golfTime(request.due)}</dd>
                </dl>
                <Button asChild className="golf-accent" size="sm">
                  <a href={route.href(`/requests/${request.id}`)}>
                    Open {request.id}
                    <ArrowUpRight />
                  </a>
                </Button>
              </>,
              { type: "request", id: request.id },
              `Request ${request.id} to ${request.destination}, ${request.status}`,
              hole.x + (index % 2 ? 3 : -3),
              hole.y - 4,
              <>
                <Wine />
                {request.status === "New"
                  ? "New"
                  : request.lateMinutes
                    ? `+${request.lateMinutes}m`
                    : golfTime(request.due).replace(" PM", "")}
              </>,
              `golf-request-marker ${request.lateMinutes ? "golf-late-marker" : ""}`,
            );
          })}
        {book.robots
          .filter((robot) => layers.includes(robot.group))
          .map((robot, index) => {
            const hole = book.holes[robot.hole - 1];
            const dock = golfRobotDock(robot);
            const depot =
              robot.group === "Caddies"
                ? [26, 57]
                : dock.id === "grounds-barn"
                  ? [20, 60]
                  : dock.id === "clubhouse-dock"
                    ? [22, 64]
                    : [23, 62];
            return mapPopover(
              <>
                <header>
                  <strong>{robot.name}</strong>
                  <StateBadge tone={robot.status === "Down" ? "bad" : "good"}>
                    {robot.status}
                  </StateBadge>
                </header>
                <p>{robot.kind}</p>
                <dl>
                  <dt>Where</dt>
                  <dd>{golfRobotLocation(robot)}</dd>
                  <dt>Doing</dt>
                  <dd>{robot.task}</dd>
                  <dt>Battery</dt>
                  <dd>{robot.battery}%</dd>
                </dl>
                <Button asChild size="sm" className="golf-accent">
                  <a href={route.href(`/robots/${robot.id}`)}>
                    Open {robot.name}
                    <ArrowUpRight />
                  </a>
                </Button>
              </>,
              { type: "robot", id: robot.id },
              `${robot.name}, ${robot.kind}, ${robot.status}`,
              robot.bay
                ? depot[0] + ((robot.bay - dock.start) % 6) * 1.3
                : hole.x + 2.5 + (index % 3),
              robot.bay ? depot[1] + Math.floor((robot.bay - dock.start) / 6) * 1.8 : hole.y + 4,
              robot.group === "Grounds" ? <Leaf /> : robot.group === "Caddies" ? <Flag /> : <Bot />,
              robot.status === "Down" ? "golf-down-marker" : "",
            );
          })}
      </div>
    </div>
  );

  return (
    <GolfShellProvider
      value={{
        message,
        canUndo: ledger.history.length > 0,
        undo,
        dismissNotice: () => setMessage(""),
        openBeacon: (element) => {
          remember(element);
          setBeaconOpen(true);
        },
      }}
    >
      <div
        className="golf-robot-fleet dark"
        data-golf-page={
          route.path === "/dashboard"
            ? "dashboard"
            : route.path.startsWith("/course")
              ? "course"
              : "section"
        }
        style={{ "--golf-art": `url(${courseArt})` } as CSSProperties}
      >
        {!mobile && route.path === "/dashboard" && courseMap}
        <header className="golf-header">
          <Button
            variant="ghost"
            size="icon-sm"
            className="golf-mobile-menu"
            aria-label="Open sections"
            onClick={(event) => {
              remember(event.currentTarget);
              setSectionsOpen(true);
            }}
          >
            <Menu />
          </Button>
          <a
            className="golf-club-brand"
            href={route.href("/dashboard")}
            onClick={closeSections}
            aria-label={`${clubName} home`}
          >
            <span>
              <BrandMark />
            </span>
            <span>
              <strong>{clubName}</strong>
              <small>Golf Club</small>
            </span>
          </a>
          <Button
            ref={searchButton}
            variant="ghost"
            className="golf-search-trigger"
            aria-label="Search members, tee times, robots"
            onClick={(event) => {
              remember(event.currentTarget);
              searchOpener.current = event.currentTarget;
              setSearchState("open");
            }}
          >
            <Search />
            <span>Search members, tee times, robots</span>
            <kbd>Ctrl K</kbd>
          </Button>
          <div className="golf-weather">
            <span className="golf-live-dot" />
            <time>3:20 PM</time>
            <span />
            <Sun />
            82°F
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            className="golf-mobile-alerts"
            aria-label={`${alertSummary.open} club alerts`}
            onClick={(event) => openDetail({ type: "alerts" }, event.currentTarget)}
          >
            <Bell />
          </Button>
          {mobile && accountMenu("golf-account")}
        </header>
        <nav className="golf-rail" aria-label="Sections">
          {navigation.map(({ label, icon: Icon }) => (
            <SidebarRailButton
              key={label}
              label={label}
              active={
                route.path === (golfPages[label as keyof typeof golfPages] ?? "") ||
                route.path.startsWith((golfPages[label as keyof typeof golfPages] ?? "_") + "/")
              }
            >
              <a
                href={sectionHref(label)}
                aria-label={label}
                aria-current={
                  route.path === golfPages[label as keyof typeof golfPages] ? "page" : undefined
                }
                onClick={closeSections}
              >
                <Icon />
              </a>
            </SidebarRailButton>
          ))}
          <span className="golf-rail-spacer" />
          <SidebarRailButton label="Alerts" active={route.path === "/alerts"}>
            <a href={route.href("/alerts")} aria-label={`${alertSummary.open} club alerts`}>
              <ShieldCheck />
            </a>
          </SidebarRailButton>
          <SidebarRailButton label="Settings" active={route.path.startsWith("/settings")}>
            <a href={route.href("/settings")} aria-label="Settings">
              <Settings2 />
            </a>
          </SidebarRailButton>
          {!mobile && accountMenu("golf-rail-account")}
        </nav>
        {route.path === "/dashboard" ? (
          <main className="golf-main">
            <h1 className="sr-only">{clubName} today</h1>
            <GolfFeedback />
            <Tabs
              value={view}
              onValueChange={(next) => {
                setView(next as View);
                setMapSelection(null);
              }}
              className="golf-dashboard-tabs"
            >
              <TabsList className="golf-view-tabs" aria-label="Dashboard view">
                {views.map((tab) => (
                  <TabsTrigger value={tab} key={tab}>
                    {tab === "Live" && <span className="golf-live-dot" />}
                    {tab}
                  </TabsTrigger>
                ))}
              </TabsList>
              <div className="golf-left-top">{view === "Live" && layerControls()}</div>
              {(view === "Live" || !mobile) && (
                <aside className="golf-live-panel" aria-label="Live">
                  <Panel title="Around the club" meta="3:20 PM" className="golf-around">
                    <dl className="golf-kpis">
                      <div>
                        <dt>Tee times booked</dt>
                        <dd>
                          <strong>{stats.bookedTees}</strong>
                          <span>of {book.teeTimes.length}</span>
                        </dd>
                        <dd className="golf-lime">
                          {
                            book.teeTimes.filter(
                              (time) => time.minute >= golfNowMinute && time.status === "Available",
                            ).length
                          }{" "}
                          tee time left to book
                        </dd>
                      </div>
                      <div>
                        <dt>Shop sales</dt>
                        <dd>
                          <strong>{stats.shopSales}</strong>
                          <MiniTrend
                            values={Array.from(
                              { length: 9 },
                              (_, i) =>
                                book.shopSales.filter(
                                  (sale) =>
                                    sale.amountCents > 0 && Math.floor(sale.minute / 60) === i + 7,
                                ).length,
                            )}
                            label="Local shop sales by hour"
                            color="currentColor"
                            bars
                            height={28}
                          />
                        </dd>
                        <dd className="golf-lime">{stats.shopLastHour} in the last hour</dd>
                      </div>
                      <div>
                        <dt>Open alerts</dt>
                        <dd>
                          <strong>{alertSummary.activeOpen}</strong>
                          <MiniTrend
                            values={[3, 3, 4, 4, 5, 5, alertSummary.activeOpen]}
                            label="Local club alerts"
                            color="currentColor"
                            beads
                            height={28}
                          />
                        </dd>
                        <dd className="golf-pink">
                          {book.technicianSent
                            ? "Technician on Dunelet"
                            : "Track inspection needed"}
                        </dd>
                      </div>
                      <div>
                        <dt>Members in today</dt>
                        <dd>
                          <strong>{stats.membersPresent}</strong>
                          <span>of {members.length}</span>
                        </dd>
                        <dd className="golf-lime">{stats.guestsPresent} guests with them</dd>
                      </div>
                    </dl>
                  </Panel>
                  <Panel
                    title="Requests"
                    meta={`${stats.openRequests} open, ${stats.lateRequests} late`}
                    className="golf-requests-panel"
                  >
                    {requestRows(true)}
                  </Panel>
                  <GolfBeaconButton />
                </aside>
              )}
              {view !== "Live" && (
                <section className="golf-expanded-panel" aria-label={view}>
                  <header className="golf-expanded-heading">
                    <h2>{view}</h2>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Close ${view}, back to Live`}
                      onClick={() => setView("Live")}
                    >
                      <X />
                    </Button>
                  </header>
                  <div className="golf-expanded-scroll">
                    {view === "Operations" && (
                      <>
                        <div className="golf-operations-top">
                          <dl className="golf-operation-kpis">
                            {[
                              ["Open requests", stats.openRequests],
                              ["Avg. delivery time", `${stats.averageDeliveryMinutes.toFixed(1)}m`],
                              ["Golfers today", stats.golfers],
                              ["Robots out", `${stats.working} of 54`],
                            ].map(([label, value], i) => (
                              <div key={label} data-highlight={i === 0 || undefined}>
                                <CircleHelp />
                                <dt>{label}</dt>
                                <dd>{value}</dd>
                              </div>
                            ))}
                          </dl>
                          <Panel
                            title="Service performance"
                            meta={
                              <div className="golf-inline-choice">
                                {["Week", "Month"].map((period) => (
                                  <Button
                                    key={period}
                                    variant="ghost"
                                    size="xs"
                                    aria-pressed={chartPeriod === period}
                                    onClick={() => setChartPeriod(period)}
                                  >
                                    {period}
                                  </Button>
                                ))}
                              </div>
                            }
                            footer={
                              <>
                                <StateBadge tone="good">
                                  {stats.lateRequests} requests late now
                                </StateBadge>
                                <span>Back nine on watch</span>
                              </>
                            }
                          >
                            <GolfDotMatrix
                              values={
                                chartPeriod === "Week"
                                  ? [87, 94, 90, 92, 95, 91, 93]
                                  : [88, 91, 87, 94, 90, 95, 93, 96, 92, 91, 94, 93]
                              }
                              names={
                                chartPeriod === "Week"
                                  ? ["Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu"]
                                  : [
                                      "6a",
                                      "7a",
                                      "8a",
                                      "9a",
                                      "10a",
                                      "11a",
                                      "12p",
                                      "1p",
                                      "2p",
                                      "3p",
                                      "4p",
                                      "5p",
                                    ]
                              }
                              label={`${chartPeriod} service on-time percentage demo`}
                            />
                          </Panel>
                        </div>
                        <Panel
                          title="Requests"
                          meta={
                            <div className="golf-inline-choice">
                              {["All", "New", "Preparing", "On the way", "Done"].map((status) => (
                                <Button
                                  key={status}
                                  size="xs"
                                  variant="ghost"
                                  aria-pressed={requestFilter === status}
                                  onClick={() => setRequestFilter(status)}
                                >
                                  {status}
                                </Button>
                              ))}
                            </div>
                          }
                          className="golf-operations-requests"
                        >
                          {requestRows()}
                          <footer className="golf-metric-footer">
                            <strong>{stats.openRequests}</strong> open{" "}
                            <strong>{stats.lateRequests}</strong> running late{" "}
                            <strong>{stats.idChecks}</strong> need an ID check
                          </footer>
                        </Panel>
                        <Panel
                          title="Pace of play"
                          meta={`${stats.groups} groups out`}
                          footer={
                            <>
                              <span>
                                Hole {activeHole.id} plays {activeHole.pace} min behind
                              </span>
                              <Button
                                size="xs"
                                className="golf-accent"
                                disabled={activeHole.ranger}
                                onClick={() =>
                                  transact(
                                    (current) => dispatchGolfRanger(current, activeHole.id),
                                    `A ranger is assigned to hole ${activeHole.id}.`,
                                  )
                                }
                              >
                                {activeHole.ranger
                                  ? "Ranger assigned"
                                  : `Send ranger to hole ${activeHole.id}`}
                              </Button>
                            </>
                          }
                        >
                          <div className="golf-pace-grid">
                            {book.holes.map((hole) => (
                              <Button
                                key={hole.id}
                                variant="ghost"
                                aria-label={`Review hole ${hole.id}, ${hole.pace} minutes behind`}
                                data-tone={
                                  hole.pace >= 10 ? "slow" : hole.pace >= 5 ? "behind" : "pace"
                                }
                                onClick={(event) => {
                                  setSelectedHole(hole.id);
                                  openDetail({ type: "hole", id: hole.id }, event.currentTarget);
                                }}
                              >
                                {hole.id}
                                <small>+{hole.pace}m</small>
                              </Button>
                            ))}
                          </div>
                        </Panel>
                        <Panel title="Robots by type" meta={`${stats.working} working`}>
                          <div className="golf-robot-type-grid">
                            {(["Service", "Caddies", "Grounds"] as GolfGroup[]).map((group) => (
                              <div key={group}>
                                <h3>
                                  {group}
                                  <small>
                                    {
                                      book.robots.filter(
                                        (robot) =>
                                          robot.group === group && robot.status === "Working",
                                      ).length
                                    }{" "}
                                    of {book.robots.filter((robot) => robot.group === group).length}{" "}
                                    out
                                  </small>
                                </h3>
                                {[
                                  ...new Set(
                                    book.robots
                                      .filter((robot) => robot.group === group)
                                      .map((robot) => robot.kind),
                                  ),
                                ].map((kind) => (
                                  <p key={kind}>
                                    {kind}
                                    <span>
                                      {
                                        book.robots.filter(
                                          (robot) =>
                                            robot.kind === kind && robot.status === "Working",
                                        ).length
                                      }{" "}
                                      of {book.robots.filter((robot) => robot.kind === kind).length}
                                    </span>
                                  </p>
                                ))}
                              </div>
                            ))}
                          </div>
                        </Panel>
                      </>
                    )}
                    {view === "Service" && (
                      <>
                        <Panel
                          title="Requests by hour"
                          meta="1 bar = local hourly requests"
                          footer={
                            <>
                              <span>
                                {golfTime((hour + 7) * 60)} · {hourly[hour]} requests
                              </span>
                              <Button
                                size="xs"
                                className="golf-accent"
                                onClick={(event) =>
                                  openDetail(
                                    {
                                      type: "robot",
                                      id: book.robots.find(
                                        (robot) =>
                                          robot.status === "Ready" && robot.group === "Service",
                                      )!.id,
                                    },
                                    event.currentTarget,
                                  )
                                }
                              >
                                Plan robots
                              </Button>
                            </>
                          }
                        >
                          <div className="golf-service-summary">
                            <strong>
                              {hourly.slice(0, 9).reduce((sum, value) => sum + value, 0)}
                            </strong>
                            <span>requests so far</span>
                            <strong>50</strong>
                            <span>rush, 5 PM</span>
                          </div>
                          <div className="golf-hour-bars">
                            {hourly.map((value, index) => (
                              <button
                                key={index}
                                type="button"
                                aria-label={`${golfTime((index + 7) * 60)}: ${value} requests`}
                                aria-pressed={hour === index}
                                onClick={() => setHour(index)}
                              >
                                <span style={{ height: `${value * 3}px` }} />
                                <small>{golfTime((index + 7) * 60).replace(":00", "")}</small>
                                <strong>{value}</strong>
                              </button>
                            ))}
                          </div>
                        </Panel>
                        <Panel
                          title="Order mix"
                          meta={`${book.requests.filter((request) => request.status !== "Cancelled").length} local requests`}
                          footer={
                            <>
                              <span>Local order ledger</span>
                              <strong>{money.format(stats.orderCents / 100)} in orders</strong>
                            </>
                          }
                        >
                          <div className="golf-order-mix">
                            {["Drinks", "Food", "Comfort", "Golf gear", "Bags"].map((category) => {
                              const rows = book.requests.filter(
                                (request) =>
                                  request.category === category && request.status !== "Cancelled",
                              );
                              return (
                                <div key={category}>
                                  <span>{category}</span>
                                  <ProgressCircle
                                    value={(rows.length / 15) * 100}
                                    size={48}
                                    strokeWidth={3}
                                  >
                                    <small>{Math.round((rows.length / 15) * 100)}%</small>
                                  </ProgressCircle>
                                  <strong>
                                    {money.format(
                                      rows.reduce((sum, request) => sum + request.amountCents, 0) /
                                        100,
                                    )}
                                  </strong>
                                  <small>{rows.length} requests</small>
                                </div>
                              );
                            })}
                          </div>
                        </Panel>
                        <Panel title="Requests by area" meta="Open now">
                          <div className="golf-table-scroll">
                            <table>
                              <thead>
                                <tr>
                                  <th>Area</th>
                                  <th>Open now</th>
                                  <th>On time</th>
                                </tr>
                              </thead>
                              <tbody>
                                {[
                                  ["Front nine", 1, 9],
                                  ["Back nine", 10, 18],
                                ].map(([name, start, end]) => {
                                  const rows = requests.filter(
                                    (request) =>
                                      request.hole >= Number(start) && request.hole <= Number(end),
                                  );
                                  return (
                                    <tr key={name}>
                                      <td>{name}</td>
                                      <td>{rows.length}</td>
                                      <td>
                                        {rows.length
                                          ? Math.round(
                                              (rows.filter((request) => !request.lateMinutes)
                                                .length /
                                                rows.length) *
                                                100,
                                            )
                                          : 100}
                                        %
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </Panel>
                        <Panel title="Service points" meta="Current local assignments">
                          <div className="golf-table-scroll">
                            <table>
                              <thead>
                                <tr>
                                  <th>Point</th>
                                  <th>Open orders</th>
                                  <th>New</th>
                                </tr>
                              </thead>
                              <tbody>
                                {[...new Set(book.requests.map((request) => request.source))].map(
                                  (source) => (
                                    <tr key={source}>
                                      <td>{source}</td>
                                      <td>
                                        {
                                          requests.filter((request) => request.source === source)
                                            .length
                                        }
                                      </td>
                                      <td>
                                        {
                                          requests.filter(
                                            (request) =>
                                              request.source === source && request.status === "New",
                                          ).length
                                        }
                                      </td>
                                    </tr>
                                  ),
                                )}
                              </tbody>
                            </table>
                          </div>
                        </Panel>
                      </>
                    )}
                    {view === "Course" && (
                      <>
                        <Panel
                          title="Tee sheet"
                          meta="Last tee time 4:08 PM"
                          footer={
                            <>
                              <span>
                                {
                                  book.robots.filter(
                                    (robot) =>
                                      robot.group === "Caddies" && robot.status === "Ready",
                                  ).length
                                }{" "}
                                caddies ready now
                              </span>
                              <Button size="xs" className="golf-accent" onClick={sendCaddies}>
                                Send caddies
                              </Button>
                            </>
                          }
                        >
                          <ul className="golf-tee-list">
                            {book.teeTimes
                              .filter((time) => time.minute >= 15 * 60 + 12)
                              .map((time) => (
                                <li key={time.id}>
                                  <time>{golfTime(time.minute)}</time>
                                  <div>
                                    <strong>{time.member || "Available tee time"}</strong>
                                    <small>
                                      {time.players
                                        ? `${time.players} players · ${time.caddies} caddies · ${time.holes} holes`
                                        : "Open for booking"}
                                    </small>
                                  </div>
                                  <StateBadge
                                    tone={
                                      time.status === "On the tee" || time.status === "On course"
                                        ? "good"
                                        : "quiet"
                                    }
                                  >
                                    {time.status}
                                  </StateBadge>
                                </li>
                              ))}
                          </ul>
                        </Panel>
                        <Panel
                          title="Grounds today"
                          meta={`${groundsJobs.filter((job) => job.status === "Running").length} running`}
                          footer={
                            <>
                              <span>Dunelet needs a track inspection at hole 14</span>
                              <Button
                                size="xs"
                                className="golf-accent"
                                disabled={book.technicianSent}
                                onClick={technician}
                              >
                                {book.technicianSent ? "Technician assigned" : "Send technician"}
                              </Button>
                            </>
                          }
                        >
                          <ul className="golf-grounds-list">
                            {groundsJobs.map((job) => {
                              const robot = book.robots.find((row) => row.id === job.robotId)!;
                              return (
                                <li key={job.id}>
                                  <button
                                    type="button"
                                    onClick={(event) =>
                                      openDetail(
                                        { type: "robot", id: robot.id },
                                        event.currentTarget,
                                      )
                                    }
                                  >
                                    <strong>{job.title}</strong>
                                    <span>{robot.name}</span>
                                    <small>
                                      {job.note ||
                                        `Holes ${job.fromHole} to ${job.toHole} · ${golfTime(job.start)}–${golfTime(job.start + job.duration)}`}
                                    </small>
                                    <Progress
                                      value={job.progress}
                                      aria-label={`${robot.name} job completion`}
                                    />
                                  </button>
                                  <StateBadge
                                    tone={
                                      job.status === "Stopped"
                                        ? "bad"
                                        : job.status === "Running"
                                          ? "good"
                                          : "quiet"
                                    }
                                  >
                                    {job.status}
                                  </StateBadge>
                                </li>
                              );
                            })}
                          </ul>
                        </Panel>
                        <Panel title="Course conditions" meta="82°F, partly cloudy">
                          <dl className="golf-conditions">
                            {[
                              ["Feels like", "86°F"],
                              ["Wind", "9 mph from SE"],
                              ["Humidity", "68%"],
                              ["Rain", "20% after 6 PM"],
                              ["Lightning", "None within 10 mi"],
                              ["Sunset", "5:31 PM"],
                              ["Greens", "10.5 ft, pins Set B"],
                              [
                                "Under repair",
                                book.holes
                                  .filter((hole) => hole.condition === "Ground under repair")
                                  .map((hole) => `Hole ${hole.id}`)
                                  .join(", ") || "None",
                              ],
                              [
                                "Closed",
                                book.holes
                                  .filter((hole) => hole.condition === "Closed")
                                  .map((hole) => `Hole ${hole.id}`)
                                  .join(", ") || "None",
                              ],
                            ].map(([name, value]) => (
                              <div key={name}>
                                <dt>{name}</dt>
                                <dd>{value}</dd>
                              </div>
                            ))}
                          </dl>
                        </Panel>
                      </>
                    )}
                  </div>
                </section>
              )}
              <div className="golf-map-footer">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Previous hole"
                  onClick={() => selectHole(selectedHole - 1, true)}
                >
                  <ChevronLeft />
                </Button>
                <div
                  className="golf-hole-context"
                  role="group"
                  aria-label={`Selected hole ${activeHole.id}`}
                >
                  <span>
                    <strong>{activeHole.par}</strong>
                    <small>Par</small>
                  </span>
                  <span>
                    <strong>{activeHole.id}</strong>
                    <small>Hole</small>
                  </span>
                  <span className={activeHole.pace >= 10 ? "golf-pink" : ""}>
                    <strong>{activeHole.pace ? `+${activeHole.pace}m` : "Even"}</strong>
                    <small>Pace</small>
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Next hole"
                  onClick={() => selectHole(selectedHole + 1, true)}
                >
                  <ChevronRight />
                </Button>
                <div className="golf-zoom">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Zoom out"
                    disabled={zoom <= 0.75}
                    onClick={() => setZoom((current) => Math.max(0.75, current - 0.15))}
                  >
                    <Minus />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Zoom in"
                    disabled={zoom >= 2.25}
                    onClick={() => setZoom((current) => Math.min(2.25, current + 0.15))}
                  >
                    <Plus />
                  </Button>
                </div>
              </div>
              {view === "Live" && (
                <div className="golf-phone-layers">
                  {layerControls()}
                  {mobile && courseMap}
                </div>
              )}
            </Tabs>
          </main>
        ) : ["/tee-sheet", "/members", "/shop"].some(
            (page) => route.path === page || route.path.startsWith(page + "/"),
          ) ? (
          <Suspense
            fallback={
              <main className="golf-route-status" role="status">
                Loading club services…
              </main>
            }
          >
            <GolfClubPage
              path={route.path}
              book={book}
              onChange={(next, notice) => transact(() => next, notice)}
              href={route.href}
            />
          </Suspense>
        ) : ["/requests", "/robots", "/course"].some(
            (page) => route.path === page || route.path.startsWith(page + "/"),
          ) ? (
          <Suspense
            fallback={
              <main className="golf-route-status" role="status">
                Loading club operations…
              </main>
            }
          >
            <GolfOperationsPage
              path={route.path}
              book={book}
              onChange={(next, notice) => transact(() => next, notice)}
              href={route.href}
            />
          </Suspense>
        ) : ["/events", "/alerts", "/settings"].some(
            (page) => route.path === page || route.path.startsWith(page + "/"),
          ) ? (
          <Suspense
            fallback={
              <main className="golf-route-status" role="status">
                Loading club management…
              </main>
            }
          >
            <GolfAdminPage
              path={route.path}
              book={book}
              onChange={(next, notice) => transact(() => next, notice)}
              href={route.href}
            />
          </Suspense>
        ) : (
          <main className="golf-route-status">
            <GolfFeedback />
            <h1>Page not available</h1>
            <p>This page is not available in this demo.</p>
            <a href={route.href("/dashboard")}>Return to dashboard</a>
          </main>
        )}

        <Sheet open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
          <SheetContent className="golf-sheet" onCloseAutoFocus={restoreFocus}>
            <SheetHeader>
              <SheetTitle>
                {requestDetail
                  ? requestDetail.id
                  : robotDetail
                    ? robotDetail.name
                    : holeDetail
                      ? `Hole ${holeDetail.id}`
                      : detail?.type === "alerts"
                        ? "Club alerts"
                        : golfClubName}
              </SheetTitle>
              <SheetDescription>
                {requestDetail
                  ? `Request for ${requestDetail.member}`
                  : robotDetail
                    ? robotDetail.kind
                    : holeDetail
                      ? `Par ${holeDetail.par} · ${holeDetail.groups} groups on this hole`
                      : "Local club operations and original demo records."}
              </SheetDescription>
            </SheetHeader>
            <div className="golf-sheet-body">
              {requestDetail && (
                <>
                  <StateBadge tone={requestDetail.lateMinutes ? "late" : "good"}>
                    {requestDetail.status}
                    {requestDetail.lateMinutes ? ` · ${requestDetail.lateMinutes} min late` : ""}
                  </StateBadge>
                  <dl className="golf-detail-list">
                    <dt>Member</dt>
                    <dd>{requestDetail.member}</dd>
                    <dt>Items</dt>
                    <dd>{requestDetail.items}</dd>
                    <dt>From</dt>
                    <dd>{requestDetail.source}</dd>
                    <dt>To</dt>
                    <dd>{requestDetail.destination}</dd>
                    <dt>Placed</dt>
                    <dd>{golfTime(requestDetail.placed)}</dd>
                    <dt>Due</dt>
                    <dd>{golfTime(requestDetail.due)}</dd>
                    <dt>Order</dt>
                    <dd>{money.format(requestDetail.amountCents / 100)}</dd>
                    <dt>Robot</dt>
                    <dd>
                      {book.robots.find((robot) => robot.id === requestDetail.robotId)?.name ||
                        "Not assigned"}
                    </dd>
                  </dl>
                  {requestDetail.status === "Cancelled" ? (
                    <p>This request was cancelled before handover.</p>
                  ) : (
                    <Stepper
                      orientation="vertical"
                      value={
                        requestDetail.status === "New"
                          ? 1
                          : requestDetail.status === "Preparing"
                            ? 3
                            : requestDetail.status === "On the way"
                              ? 4
                              : 5
                      }
                      className="golf-request-steps"
                    >
                      {["Placed", "Accepted", "Preparing", "On the way", "Delivered"].map(
                        (step, index) => (
                          <StepperItem key={step} step={index + 1}>
                            <StepperIndicator>{index + 1}</StepperIndicator>
                            <div>
                              <StepperTitle>{step}</StepperTitle>
                              <StepperDescription>
                                {index === 0
                                  ? golfTime(requestDetail.placed)
                                  : index === 4
                                    ? requestDetail.handedOver
                                      ? "Handed to the member"
                                      : `Due ${golfTime(requestDetail.due)}`
                                    : step === requestDetail.status
                                      ? "Current step"
                                      : requestDetail.status === "New"
                                        ? "Not started"
                                        : "Local workflow"}
                              </StepperDescription>
                            </div>
                          </StepperItem>
                        ),
                      )}
                    </Stepper>
                  )}
                  {requestDetail.alcohol && (
                    <div className="golf-id-check">
                      <ShieldCheck />
                      <div>
                        <strong>
                          {requestDetail.idChecked ? "ID checked" : "ID check required"}
                        </strong>
                        <p>The member’s ID must be checked before drinks are handed over.</p>
                      </div>
                      {!requestDetail.idChecked && (
                        <Button
                          size="sm"
                          className="golf-accent"
                          onClick={() =>
                            transact(
                              (current) => checkGolfRequestId(current, requestDetail.id),
                              `${requestDetail.id}: ID checked.`,
                            )
                          }
                        >
                          Confirm ID checked
                        </Button>
                      )}
                    </div>
                  )}
                  {!["Delivered", "Cancelled"].includes(requestDetail.status) && (
                    <Button
                      className="golf-accent"
                      onClick={() =>
                        transact(
                          (current) => advanceGolfRequest(current, requestDetail.id),
                          `${requestDetail.id}: next delivery step recorded.`,
                        )
                      }
                    >
                      {requestDetail.status === "New"
                        ? "Accept request"
                        : requestDetail.status === "Preparing"
                          ? "Dispatch ready robot"
                          : "Mark delivered"}
                    </Button>
                  )}
                </>
              )}
              {robotDetail && (
                <>
                  <div className="golf-robot-detail-hero">
                    <Bot />
                    <div>
                      <h3>{robotDetail.name}</h3>
                      <StateBadge tone={robotDetail.status === "Down" ? "bad" : "good"}>
                        {robotDetail.status}
                      </StateBadge>
                    </div>
                    <ProgressCircle value={robotDetail.battery} size={64}>
                      {robotDetail.battery}%
                    </ProgressCircle>
                  </div>
                  <dl className="golf-detail-list">
                    <dt>Where</dt>
                    <dd>{golfRobotLocation(robotDetail)}</dd>
                    <dt>Doing</dt>
                    <dd>{robotDetail.task}</dd>
                    <dt>Group</dt>
                    <dd>{robotDetail.group}</dd>
                    <dt>Battery</dt>
                    <dd>{robotDetail.battery}%</dd>
                  </dl>
                  <Button
                    className="golf-accent"
                    onClick={() =>
                      robotDetail.bay
                        ? transact(
                            (current) => releaseGolfRobot(current, robotDetail.id),
                            `${robotDetail.name} released from the barn.`,
                          )
                        : transact(
                            (current) => sendGolfRobotToBarn(current, robotDetail.id),
                            `${robotDetail.name} assigned to the first free barn bay.`,
                          )
                    }
                  >
                    <ArrowDownToLine />
                    {robotDetail.bay ? "Release from barn" : "Send to barn"}
                  </Button>
                  {robotDetail.status === "Down" && (
                    <Button variant="outline" disabled={book.technicianSent} onClick={technician}>
                      <Wrench />
                      {book.technicianSent ? "Technician assigned" : "Send technician"}
                    </Button>
                  )}
                </>
              )}
              {holeDetail && (
                <>
                  <div className="golf-hole-detail">
                    <strong>{holeDetail.id}</strong>
                    <span>Par {holeDetail.par}</span>
                    <StateBadge tone={holeDetail.pace >= 10 ? "bad" : "good"}>
                      {holeDetail.pace ? `${holeDetail.pace} min behind pace` : "On pace"}
                    </StateBadge>
                  </div>
                  <label className="golf-field">
                    <span>Course condition</span>
                    <Select
                      value={holeDetail.condition}
                      onValueChange={(value) =>
                        transact(
                          (current) =>
                            setGolfHoleCondition(
                              current,
                              holeDetail.id,
                              value as GolfHole["condition"],
                            ),
                          `Hole ${holeDetail.id}: ${value}.`,
                        )
                      }
                    >
                      <SelectTrigger aria-label={`Course condition for hole ${holeDetail.id}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="golf-popup">
                        <SelectGroup>
                          {["Open", "Ground under repair", "Closed"].map((condition) => (
                            <SelectItem key={condition} value={condition}>
                              {condition}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </label>
                  <p>
                    {holeDetail.groups} groups are currently on the hole. Marking a hole changes its
                    condition throughout the local course view.
                  </p>
                  <Button
                    className="golf-accent"
                    disabled={holeDetail.ranger}
                    onClick={() =>
                      transact(
                        (current) => dispatchGolfRanger(current, holeDetail.id),
                        `A ranger is assigned to hole ${holeDetail.id}.`,
                      )
                    }
                  >
                    {holeDetail.ranger ? "Ranger assigned" : `Send ranger to hole ${holeDetail.id}`}
                  </Button>
                </>
              )}
              {detail?.type === "alerts" && (
                <ul className="golf-alert-list">
                  {book.robots
                    .filter((robot) => robot.status === "Down")
                    .map((robot) => (
                      <li key={robot.id}>
                        <Wrench />
                        <div>
                          <strong>{robot.name} needs attention</strong>
                          <p>
                            {robot.task} · Hole {robot.hole}
                          </p>
                        </div>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => setDetail({ type: "robot", id: robot.id })}
                        >
                          Review
                        </Button>
                      </li>
                    ))}
                  {book.holes
                    .filter((hole) => hole.pace >= 10)
                    .map((hole) => (
                      <li key={hole.id}>
                        <Flag />
                        <div>
                          <strong>
                            Hole {hole.id} plays {hole.pace} min behind
                          </strong>
                          <p>{hole.ranger ? "Ranger assigned" : "No ranger assigned"}</p>
                        </div>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => setDetail({ type: "hole", id: hole.id })}
                        >
                          Review
                        </Button>
                      </li>
                    ))}
                </ul>
              )}
              {detail?.type === "club" && (
                <>
                  <BrandMark className="golf-club-mark" />
                  <h3>{clubName} Golf Club</h3>
                  <p>
                    An original local club demo with {members.length} members,{" "}
                    {book.teeTimes.length} eight-minute tee times, {book.holes.length} holes and{" "}
                    {book.robots.length} robots across fifteen kinds.
                  </p>
                  <dl className="golf-detail-list">
                    <dt>Club manager</dt>
                    <dd>Ada Cypress</dd>
                    <dt>Local demo time</dt>
                    <dd>November 24, 2026 · 3:20 PM</dd>
                    <dt>Clubhouse</dt>
                    <dd>Juniper Dunes, East Course</dd>
                  </dl>
                  <p>
                    Changes are saved in this browser. The club assistant uses local keyword
                    replies.
                  </p>
                  <h4>Member roster</h4>
                  <ul className="golf-member-roster">
                    {members.map((member) => (
                      <li key={member}>{member}</li>
                    ))}
                  </ul>
                </>
              )}
              {message && (
                <p className="golf-form-status" role="status">
                  {message}
                </p>
              )}
            </div>
          </SheetContent>
        </Sheet>

        <Sheet open={sectionsOpen} onOpenChange={setSectionsOpen}>
          <SheetContent
            side="left"
            className="golf-sheet golf-sections"
            onCloseAutoFocus={restoreFocus}
          >
            <SheetHeader>
              <SheetTitle>Sections</SheetTitle>
              <SheetDescription>The club console's sections.</SheetDescription>
            </SheetHeader>
            <nav aria-label="Club sections">
              {navigation.map(({ label, icon: Icon }) => (
                <Button key={label} variant="ghost" asChild>
                  <a href={sectionHref(label)} onClick={closeSections}>
                    <Icon />
                    {label}
                  </a>
                </Button>
              ))}
              <Button variant="ghost" asChild>
                <a href={route.href("/alerts")} onClick={closeSections}>
                  <ShieldCheck />
                  Alerts
                </a>
              </Button>
              <Button variant="ghost" asChild>
                <a href={route.href("/settings")} onClick={closeSections}>
                  <Settings2 />
                  Settings
                </a>
              </Button>
            </nav>
          </SheetContent>
        </Sheet>
        <Dialog
          open={searchState === "open"}
          onOpenChange={(open) => setSearchState(open ? "open" : dismissSearch)}
        >
          <DialogContent
            className="golf-search-dialog"
            onCloseAutoFocus={(event) => {
              // The dialog can finish its exit after the selected sheet has already closed.
              if (searchState === "transferred") event.preventDefault();
              else restoreFocus(event, searchOpener.current);
            }}
          >
            <DialogHeader className="sr-only">
              <DialogTitle>Search the club</DialogTitle>
              <DialogDescription>
                Find an original club member, request, tee time or robot.
              </DialogDescription>
            </DialogHeader>
            <Command>
              <CommandInput placeholder="Search members, tee times, robots" />
              <CommandList>
                <CommandEmpty>No club records found.</CommandEmpty>
                <CommandGroup heading="Requests">
                  {requests.map((request) => (
                    <CommandItem
                      key={request.id}
                      value={`${request.id} ${request.member} ${request.destination}`}
                      onSelect={() => {
                        setSearchState("transferred");
                        setDetail({ type: "request", id: request.id });
                      }}
                    >
                      <ClipboardList />
                      <span>
                        {request.id} · {request.destination}
                        <small>{request.member}</small>
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
                <CommandGroup heading="Robots">
                  {book.robots.map((robot) => (
                    <CommandItem
                      key={robot.id}
                      value={`${robot.name} ${robot.kind}`}
                      onSelect={() => {
                        setSearchState("transferred");
                        setDetail({ type: "robot", id: robot.id });
                      }}
                    >
                      <Bot />
                      <span>
                        {robot.name}
                        <small>
                          {robot.kind} · {robot.status}
                        </small>
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
                <CommandGroup heading="Tee times">
                  {book.teeTimes
                    .filter((time) => time.minute >= golfNowMinute && time.players > 0)
                    .map((time) => (
                      <CommandItem
                        key={time.id}
                        value={`${golfTime(time.minute)} ${time.member} tee time`}
                        onSelect={() => {
                          setSearchState("transferred");
                          window.location.hash = route.href("/tee-sheet");
                        }}
                      >
                        <CalendarDays />
                        <span>
                          {golfTime(time.minute)}, {time.member}
                          <small>
                            {time.players} playing {time.holes} holes · {time.status}
                          </small>
                        </span>
                      </CommandItem>
                    ))}
                </CommandGroup>
                <CommandGroup heading="Members">
                  {memberRecords.map((member) => (
                    <CommandItem
                      key={member.id}
                      value={`${member.name} ${member.number}`}
                      onSelect={() => {
                        setSearchState("transferred");
                        window.location.hash = route.href(`/members/${member.id}`);
                      }}
                    >
                      <Users />
                      <span>
                        {member.name}
                        <small>
                          {member.tier} member #{member.number}
                        </small>
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </DialogContent>
        </Dialog>
        <Sheet open={beaconOpen} onOpenChange={setBeaconOpen}>
          <SheetContent className="golf-sheet golf-beacon-sheet" onCloseAutoFocus={restoreFocus}>
            <SheetHeader>
              <SheetTitle>
                <Sparkles />
                Beacon
              </SheetTitle>
              <SheetDescription>
                Ask about the local club. Replies use the current demo ledger.
              </SheetDescription>
            </SheetHeader>
            <MessageScrollerProvider>
              <MessageScroller className="golf-chat-scroller">
                <MessageScrollerViewport role="log" aria-label="Club assistant conversation">
                  <MessageScrollerContent>
                    {chat.map((item, index) => (
                      <MessageScrollerItem key={index}>
                        <article className="golf-chat-message" data-role={item.role}>
                          <strong>{item.role === "assistant" ? "Beacon" : "Ada Cypress"}</strong>
                          <p>{item.text}</p>
                        </article>
                      </MessageScrollerItem>
                    ))}
                  </MessageScrollerContent>
                </MessageScrollerViewport>
                <MessageScrollerButton />
              </MessageScroller>
            </MessageScrollerProvider>
            <div className="golf-chat-suggestions">
              {["Where are requests late?", "Do we have caddies?", "Which robot is stuck?"].map(
                (text) => (
                  <Button key={text} variant="outline" size="xs" onClick={() => ask(text)}>
                    {text}
                  </Button>
                ),
              )}
            </div>
            <form
              className="golf-chat-form"
              onSubmit={(event) => {
                event.preventDefault();
                ask(question);
              }}
            >
              <Input
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                aria-label="Ask Beacon"
                placeholder="Ask Beacon"
              />
              <Button
                className="golf-accent"
                size="icon"
                type="submit"
                disabled={!question.trim()}
                aria-label="Send to Beacon"
              >
                <Send />
              </Button>
            </form>
          </SheetContent>
        </Sheet>
        <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
          <AlertDialogContent className="golf-popup">
            <AlertDialogHeader>
              <AlertDialogTitle>Reset the local club demo?</AlertDialogTitle>
              <AlertDialogDescription>
                Restore the original club records, requests and robot assignments. You can undo this
                change.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep my changes</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => transact(() => createGolfBook(), "Original club demo restored.")}
              >
                Reset demo
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </GolfShellProvider>
  );
}
