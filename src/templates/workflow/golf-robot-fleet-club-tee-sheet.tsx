import { Fragment, useMemo, useRef, useState } from "react";
import { Bot, ChevronDown, Ellipsis, Flag, Search, Trash2, UserPlus } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  NativeGrid,
  NativeTable,
  useGridTable,
  type GridColumn,
} from "@/blocks/data/grid-base-engine";
import { MiniTrend } from "@/blocks/data/sparkline-primitives";
import {
  Timeline,
  TimelineContent,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
} from "@/components/reui/timeline";
import { golfNowMinute, golfTime, type GolfBook, type GolfTeeTime } from "./golf-robot-fleet-model";
import {
  advanceGolfTeeTime,
  cancelGolfTeeTime,
  golfClubDay,
  golfClubToday,
  golfClubTeeTimes,
  golfTeeDisplayStatus,
  golfTeeNextAction,
  golfTeeParty,
  removeGolfTeePlayer,
  type GolfClubChange,
} from "./golf-robot-fleet-club-model";
import { GolfClubAvatar, GolfClubCard, GolfClubFilter } from "./golf-robot-fleet-club-ui";
import { GolfTeePlayerDialog, type GolfTeeDialogState } from "./golf-robot-fleet-club-tee-dialog";
import type { GolfClubPageProps } from "./golf-robot-fleet-club";
import { GolfBeaconButton, GolfFeedback } from "./golf-robot-fleet-context";
import { useIsMobile } from "@/hooks/use-mobile";

const scopes = ["All", "Now", "Up next", "Open places", "On course", "Finished"];
function matchesScope(time: GolfTeeTime, scope: string) {
  switch (scope) {
    case "Now":
      return time.minute >= golfNowMinute - 24;
    case "Up next":
      return time.minute >= golfNowMinute && time.players > 0;
    case "Open places":
      return time.minute >= golfNowMinute && time.players < 4;
    case "On course":
      return golfTeeDisplayStatus(time) === "On course";
    case "Finished":
      return golfTeeDisplayStatus(time) === "Finished";
    default:
      return true;
  }
}

function Places({ players }: { players: number }) {
  return (
    <span className="golf-club-places" role="img" aria-label={`${players} of 4 places taken`}>
      <span>
        {[0, 1, 2, 3].map((index) => (
          <i key={index} data-taken={index < players} />
        ))}
      </span>
      {players}/4
    </span>
  );
}

function TeeGroup({
  time,
  book,
  expanded,
  onExpand,
  href,
  onAdd,
  apply,
  onCancel,
}: {
  time: GolfTeeTime;
  book: GolfBook;
  expanded: boolean;
  onExpand: () => void;
  href: GolfClubPageProps["href"];
  onAdd: (time: GolfTeeTime, opener: HTMLElement) => void;
  apply: (action: () => GolfClubChange) => void;
  onCancel: (time: GolfTeeTime, opener: HTMLElement) => void;
}) {
  const party = golfTeeParty(book, time);
  const status = golfTeeDisplayStatus(time);
  const action = golfTeeNextAction(time);
  const editable = time.minute >= golfNowMinute && time.status !== "On course";
  const menuOpener = useRef<HTMLButtonElement>(null);
  return (
    <li className="golf-club-tee-group" data-expanded={expanded} data-tee-id={time.id}>
      <div className="golf-club-tee-row">
        <div className="golf-club-tee-time">
          <time>{golfTime(time.minute)}</time>
          <small>{time.players ? `${time.holes} holes` : "Open"}</small>
        </div>
        <div className="golf-club-group-name">
          {party.length > 0 && (
            <span className="golf-club-avatar-stack">
              {party.map((player, index) => (
                <GolfClubAvatar key={player.id} name={player.name} color={index + time.minute} />
              ))}
            </span>
          )}
          <div>
            {time.players ? (
              <>
                <strong>{time.member}</strong>
                {time.players > 1 && <span> and {time.players - 1}</span>}
                <small>
                  {party.some((player) => !player.memberId) ? "With guests" : "Members"}
                </small>
              </>
            ) : (
              <span className="golf-club-muted">Not booked</span>
            )}
            {time.players > 0 && (
              <Badge className="golf-club-mobile-status" variant="secondary" data-status={status}>
                {status}
              </Badge>
            )}
          </div>
        </div>
        <div className="golf-club-tee-places">
          <Places players={time.players} />
        </div>
        <div className="golf-club-tee-caddies">
          <Bot aria-hidden />
          {time.caddies}
        </div>
        <div className="golf-club-tee-status">
          {time.players > 0 && (
            <Badge variant="secondary" data-status={status}>
              {status}
            </Badge>
          )}
        </div>
        <div className="golf-club-tee-actions">
          {action && (
            <Button
              size="xs"
              className="golf-accent golf-club-stage"
              onClick={() => apply(() => advanceGolfTeeTime(book, time.id))}
            >
              {action}
            </Button>
          )}
          <Button
            size="icon-xs"
            variant="ghost"
            aria-label={`${expanded ? "Hide" : "Show"} the ${golfTime(time.minute)} group`}
            aria-expanded={expanded}
            onClick={onExpand}
          >
            <ChevronDown className={expanded ? "rotate-180" : ""} />
          </Button>
          {editable && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  ref={menuOpener}
                  size="icon-xs"
                  variant="ghost"
                  aria-label={`Actions for the ${golfTime(time.minute)} tee time`}
                >
                  <Ellipsis />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="golf-popup">
                {action && (
                  <DropdownMenuItem onSelect={() => apply(() => advanceGolfTeeTime(book, time.id))}>
                    {action}
                  </DropdownMenuItem>
                )}
                {time.players < 4 && (
                  <DropdownMenuItem
                    onSelect={() => {
                      if (menuOpener.current) onAdd(time, menuOpener.current);
                    }}
                  >
                    Add player
                  </DropdownMenuItem>
                )}
                {time.players > 0 && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => {
                        if (menuOpener.current) onCancel(time, menuOpener.current);
                      }}
                    >
                      Cancel booking
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
      {expanded && (
        <ul className="golf-club-party" aria-label={`Players at ${golfTime(time.minute)}`}>
          {party.map((player) => (
            <li key={player.id}>
              <GolfClubAvatar name={player.name} />
              <div>
                {player.memberId ? (
                  <a href={href(`/members/${player.memberId}`)}>{player.name}</a>
                ) : (
                  <strong>{player.name}</strong>
                )}
                <small>
                  {player.memberId ? "Member" : "Guest"}, handicap {player.handicap ?? "not set"}
                </small>
              </div>
              {editable && (
                <Button
                  size="icon-xs"
                  variant="ghost"
                  aria-label={`Remove ${player.name}`}
                  onClick={() => apply(() => removeGolfTeePlayer(book, time.id, player.id))}
                >
                  <Trash2 />
                </Button>
              )}
            </li>
          ))}
          {editable && party.length < 4 && (
            <li className="golf-club-open-place">
              <Button variant="ghost" onClick={(event) => onAdd(time, event.currentTarget)}>
                <UserPlus />
                Open place, add a player
              </Button>
            </li>
          )}
          {party.length === 0 && !editable && (
            <li className="golf-club-muted">No booking for this tee time.</li>
          )}
        </ul>
      )}
    </li>
  );
}

function TeeHighlights({
  book,
  view,
  apply,
}: {
  book: GolfBook;
  view: string;
  apply: (action: () => GolfClubChange) => void;
}) {
  if (view === "week") return <WeekHighlights book={book} />;
  const times = book.teeTimes;
  const waiting = times.filter((time) =>
    ["Booked", "Checked in", "On the tee"].includes(time.status),
  );
  const course = times.filter((time) => golfTeeDisplayStatus(time) === "On course");
  const totalPlayers = times.reduce((sum, time) => sum + time.players, 0);
  const hourly = Array.from({ length: 10 }, (_, index) =>
    times
      .filter((time) => Math.floor(time.minute / 60) === index + 7)
      .reduce((sum, time) => sum + time.players, 0),
  );
  const slow = [...book.holes].sort((a, b) => b.pace - a.pace);
  return (
    <aside className="golf-club-highlights" aria-label="Highlights">
      <GolfClubCard label={view === "course" ? "Round times" : "Today"}>
        <div className="golf-club-card-heading">
          <h2>{view === "course" ? "Round times" : "Today"}</h2>
          <small>{golfTime(golfNowMinute)}</small>
        </div>
        {view === "course" ? (
          <RoundMetrics book={book} />
        ) : (
          <dl className="golf-club-metrics">
            <div>
              <dt>{view === "course" ? "Groups out" : "Tee times booked"}</dt>
              <dd>
                {view === "course"
                  ? course.length
                  : times.filter((time) => time.players > 0).length}
                <small>of {times.length}</small>
              </dd>
              <dd className="golf-club-lime">
                {times
                  .filter((time) => time.minute >= golfNowMinute)
                  .reduce((sum, time) => sum + 4 - time.players, 0)}{" "}
                places left to book
              </dd>
            </div>
            <div>
              <dt>Golfers today</dt>
              <dd>
                {totalPlayers}
                <MiniTrend
                  values={hourly}
                  label="Golfers by tee hour"
                  bars
                  height={32}
                  color="#91a396"
                />
              </dd>
              <dd className="golf-club-lime">
                {times.reduce(
                  (sum, time) =>
                    sum + golfTeeParty(book, time).filter((player) => !player.memberId).length,
                  0,
                )}{" "}
                guests among them
              </dd>
            </div>
            <div>
              <dt>Groups on the course</dt>
              <dd>
                {course.length}
                <MiniTrend
                  values={book.holes.map((hole) => hole.groups)}
                  label="Groups by hole"
                  bars
                  height={32}
                  color="#91a396"
                />
              </dd>
              <dd className="golf-club-rose">
                {book.holes.filter((hole) => hole.pace > 0).length} holes behind pace
              </dd>
            </div>
            <div>
              <dt>Waiting to start</dt>
              <dd>
                {waiting.length}
                <small>groups</small>
              </dd>
              <dd className="golf-club-lime">
                Next up {waiting[0] ? golfTime(waiting[0].minute) : "No groups waiting"}
              </dd>
            </div>
            <div className="golf-club-metric-wide">
              <dt>Caddies still to send</dt>
              <dd>
                {waiting.reduce((sum, time) => sum + time.caddies, 0)}
                <MiniTrend
                  values={waiting.map((time) => time.caddies)}
                  label="Caddies waiting by tee time"
                  bars
                  height={40}
                  color="#91a396"
                />
              </dd>
              <dd className="golf-club-lime">
                For {waiting.length} groups from {golfTime(golfNowMinute)}
              </dd>
            </div>
          </dl>
        )}
      </GolfClubCard>
      <GolfClubCard label={view === "course" ? "Slowest holes" : "Up next"}>
        <div className="golf-club-card-heading">
          <h2>{view === "course" ? "Slowest holes" : "Up next"}</h2>
          <small>{view === "course" ? "Behind pace now" : `${waiting.length} to move`}</small>
        </div>
        <ul className="golf-club-next-list">
          {view === "course"
            ? slow.slice(0, 8).map((hole) => (
                <li key={hole.id}>
                  <span className="golf-club-hole-number">{hole.id}</span>
                  <div>
                    <strong>Hole {hole.id}</strong>
                    <small>
                      Par {hole.par}, {hole.groups} groups on it
                    </small>
                  </div>
                  <Badge variant="secondary">+{hole.pace} min</Badge>
                </li>
              ))
            : waiting.map((time) => (
                <li key={time.id}>
                  <GolfClubAvatar name={time.member} />
                  <div>
                    <strong>
                      {golfTime(time.minute)}, {time.member}
                    </strong>
                    <small>
                      {time.players} playing {time.holes} holes, {time.caddies} caddies
                    </small>
                  </div>
                  <Button
                    size="xs"
                    className="golf-accent"
                    onClick={() => apply(() => advanceGolfTeeTime(book, time.id))}
                  >
                    {golfTeeNextAction(time)}
                  </Button>
                </li>
              ))}
        </ul>
      </GolfClubCard>
      <GolfBeaconButton />
    </aside>
  );
}

function RoundMetrics({ book }: { book: GolfBook }) {
  const pace = Math.round(book.holes.reduce((sum, hole) => sum + hole.pace, 0) / book.holes.length);
  const duration = (minute: number) =>
    `${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, "0")}`;
  const groups = book.teeTimes.filter((time) => golfTeeDisplayStatus(time) === "On course");
  return (
    <dl className="golf-club-metrics">
      <div>
        <dt>Average round today</dt>
        <dd>
          {duration(255 + pace)}
          <small>h</small>
        </dd>
        <dd className="golf-club-muted">Target 4h 15m</dd>
      </div>
      <div>
        <dt>Club target</dt>
        <dd>
          4:15<small>h</small>
        </dd>
        <dd className="golf-club-lime">
          {book.holes.filter((hole) => !hole.pace).length} of {book.holes.length} holes on pace
        </dd>
      </div>
      <div>
        <dt>Average turn</dt>
        <dd>
          {duration(128 + Math.round(pace / 2))}
          <small>h</small>
        </dd>
        <dd className="golf-club-muted">Front nine</dd>
      </div>
      <div>
        <dt>Groups out</dt>
        <dd>
          {groups.length}
          <MiniTrend
            values={book.holes.map((hole) => hole.groups)}
            label="Groups by hole"
            bars
            height={32}
            color="#91a396"
          />
        </dd>
        <dd className="golf-club-lime">
          {groups.reduce((sum, time) => sum + time.players, 0)} players out now
        </dd>
      </div>
    </dl>
  );
}

function WeekHighlights({ book }: { book: GolfBook }) {
  const monday = (new Date(`${golfClubToday}T12:00:00Z`).getUTCDay() + 6) % 7;
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = golfClubDay(index - monday);
    const times = golfClubTeeTimes(book, date);
    return {
      date,
      times,
      players: times.reduce((sum, time) => sum + time.players, 0),
      label: new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", {
        weekday: "short",
        day: "numeric",
        timeZone: "UTC",
      }),
    };
  });
  const hours = days
    .flatMap((day) =>
      Array.from({ length: 10 }, (_, index) => {
        const times = day.times.filter((time) => Math.floor(time.minute / 60) === index + 7);
        const players = times.reduce((sum, time) => sum + time.players, 0);
        return {
          label: `${day.label}, ${golfTime((index + 7) * 60)}`,
          ratio: times.length ? players / (times.length * 4) : 0,
        };
      }),
    )
    .sort((a, b) => b.ratio - a.ratio);
  const total = days.reduce((sum, day) => sum + day.times.length * 4, 0);
  const players = days.reduce((sum, day) => sum + day.players, 0);
  const quiet = [...days].sort(
    (a, b) => a.players / a.times.length - b.players / b.times.length,
  )[0];
  const tomorrow = golfClubTeeTimes(book, golfClubDay(1));
  return (
    <aside className="golf-club-highlights" aria-label="Highlights">
      <GolfClubCard label="This week">
        <div className="golf-club-card-heading">
          <h2>This week</h2>
          <small>
            {days[0].label} to {days[6].label}
          </small>
        </div>
        <dl className="golf-club-metrics">
          <div>
            <dt>Places booked</dt>
            <dd>
              {Math.round((players / total) * 100)}
              <small>%</small>
            </dd>
            <dd className="golf-club-lime">Across every open hour</dd>
          </div>
          <div>
            <dt>Fullest hour</dt>
            <dd>
              {Math.round(hours[0].ratio * 100)}
              <small>%</small>
            </dd>
            <dd className="golf-club-lime">{hours[0].label}</dd>
          </div>
          <div>
            <dt>Quietest day</dt>
            <dd>{quiet.label.split(" ")[0]}</dd>
            <dd className="golf-club-lime">
              {Math.round((quiet.players / (quiet.times.length * 4)) * 100)}% booked
            </dd>
          </div>
          <div>
            <dt>Tomorrow</dt>
            <dd>
              {Math.round(
                (tomorrow.reduce((sum, time) => sum + time.players, 0) / (tomorrow.length * 4)) *
                  100,
              )}
              <small>%</small>
            </dd>
            <dd className="golf-club-lime">
              {tomorrow.filter((time) => !time.players).length} times still open
            </dd>
          </div>
        </dl>
      </GolfClubCard>
      <GolfClubCard label="Nearly full">
        <div className="golf-club-card-heading">
          <h2>Nearly full</h2>
          <small>Hours at 90% or more</small>
        </div>
        <ul className="golf-club-next-list">
          {hours
            .filter((hour) => hour.ratio >= 0.9)
            .slice(0, 5)
            .map((hour) => (
              <li key={hour.label}>
                <div>
                  <strong>{hour.label}</strong>
                  <small>{Math.round((1 - hour.ratio) * 100)}% of places left</small>
                </div>
                <Badge variant="secondary">{Math.round(hour.ratio * 100)}%</Badge>
              </li>
            ))}
        </ul>
        {hours.every((hour) => hour.ratio < 0.9) && (
          <p className="golf-club-muted">Every hour still has room for more players.</p>
        )}
      </GolfClubCard>
      <GolfBeaconButton />
    </aside>
  );
}

function CourseGroups({ book, href }: Pick<GolfClubPageProps, "book" | "href">) {
  return (
    <div className="golf-club-course-groups">
      {[0, 9].map((start) => (
        <GolfClubCard key={start}>
          <div className="golf-club-card-heading">
            <h2>{start ? "Back nine" : "Front nine"}</h2>
            <small>
              Up to +{Math.max(...book.holes.slice(start, start + 9).map((hole) => hole.pace))} min
            </small>
          </div>
          <Timeline value={start ? 14 : 1} className="golf-club-hole-timeline">
            {book.holes.slice(start, start + 9).map((hole) => (
              <TimelineItem key={hole.id} step={hole.id}>
                <TimelineSeparator />
                <TimelineIndicator>{hole.id}</TimelineIndicator>
                <TimelineContent>
                  <a href={href(`/course?hole=${hole.id}`)}>
                    <div>
                      <strong>
                        Hole {hole.id} <small>Par {hole.par}</small>
                      </strong>
                      <span>
                        {hole.groups} groups · {hole.condition}
                      </span>
                    </div>
                    <Badge variant="secondary">{hole.pace ? `+${hole.pace} min` : "On pace"}</Badge>
                  </a>
                </TimelineContent>
              </TimelineItem>
            ))}
          </Timeline>
          <p className="golf-club-footer">
            {book.holes.slice(start, start + 9).reduce((sum, hole) => sum + hole.groups, 0)} groups
            on these nine
          </p>
        </GolfClubCard>
      ))}
    </div>
  );
}

interface WeekRow {
  id: number;
  date: string;
  label: string;
  times: GolfTeeTime[];
}
function TeeWeek({
  book,
  onBook,
}: {
  book: GolfBook;
  onBook: (state: GolfTeeDialogState, opener: HTMLElement) => void;
}) {
  const today = new Date(`${golfClubToday}T12:00:00Z`);
  const monday = (today.getUTCDay() + 6) % 7;
  const rows = useMemo<WeekRow[]>(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = golfClubDay(index - monday);
        return {
          id: index,
          date,
          label: new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", {
            weekday: "short",
            day: "numeric",
            timeZone: "UTC",
          }),
          times: golfClubTeeTimes(book, date),
        };
      }),
    [book, monday],
  );
  const firstHour = Math.floor(
    Math.min(...rows.flatMap((row) => row.times.map((time) => time.minute))) / 60,
  );
  const lastHour = Math.floor(
    Math.max(...rows.flatMap((row) => row.times.map((time) => time.minute))) / 60,
  );
  const fields = useMemo<GridColumn<WeekRow>[]>(
    () => [
      {
        id: "day",
        title: "Day",
        width: 92,
        sortable: false,
        hideable: false,
        cell: (row) => (
          <strong>
            {row.label}
            {row.date === golfClubToday && <small>Today</small>}
          </strong>
        ),
      },
      ...Array.from({ length: lastHour - firstHour + 1 }, (_, index): GridColumn<WeekRow> => ({
        id: `hour-${index + firstHour}`,
        title: golfTime((index + firstHour) * 60).replace(":00", ""),
        width: 76,
        sortable: false,
        hideable: false,
        cell: (row) => {
          const times = row.times.filter(
            (time) => Math.floor(time.minute / 60) === index + firstHour,
          );
          const players = times.reduce((sum, time) => sum + time.players, 0);
          const places = times.length * 4;
          const free =
            row.date < golfClubToday
              ? undefined
              : times.find(
                  (time) =>
                    time.players === 0 &&
                    (row.date > golfClubToday || time.minute >= golfNowMinute),
                );
          return (
            <Button
              variant="ghost"
              className="golf-club-week-cell"
              disabled={!free || row.date < golfClubToday}
              aria-label={`${row.label}, ${golfTime((index + firstHour) * 60)}: ${places - players} places left${free ? `, book ${golfTime(free.minute)}` : ""}`}
              onClick={(event) => {
                if (free)
                  onBook({ time: free, date: row.date, booking: true }, event.currentTarget);
              }}
            >
              <strong>{places ? Math.round((players / places) * 100) : 0}%</strong>
              <small>{places - players} left</small>
            </Button>
          );
        },
      })),
    ],
    [onBook, firstHour, lastHour],
  );
  const table = useGridTable({ data: rows, fields, pageSize: 7, filter: () => true });
  return (
    <GolfClubCard className="golf-club-week" label="This week">
      <div className="golf-club-card-heading">
        <h2>This week</h2>
        <small>Places booked by hour</small>
      </div>
      <NativeGrid table={table} className="golf-club-week-grid">
        <NativeTable />
      </NativeGrid>
      <p className="golf-club-footer">Choose an open hour to book the next available tee time.</p>
    </GolfClubCard>
  );
}

export function GolfTeeSheet({ book, onChange, href }: GolfClubPageProps) {
  const isMobile = useIsMobile(1024);
  const [view, setView] = useState("today");
  const [scope, setScope] = useState("Now");
  const [search, setSearch] = useState("");
  const [round, setRound] = useState("Any");
  const [caddies, setCaddies] = useState("Any");
  const [expanded, setExpanded] = useState<string[]>([
    book.teeTimes.find((time) => time.minute === golfNowMinute)?.id ?? "",
  ]);
  const [dialog, setDialog] = useState<GolfTeeDialogState | null>(null);
  const [cancel, setCancel] = useState<GolfTeeTime | null>(null);
  const [error, setError] = useState("");
  const opener = useRef<HTMLElement | null>(null);
  const pageTitle = useRef<HTMLHeadingElement>(null);
  function apply(action: () => GolfClubChange) {
    try {
      const next = action();
      setError("");
      onChange(next.book, next.notice);
    } catch (error) {
      setError(error instanceof Error ? error.message : "The group could not be updated.");
    }
  }
  const onBook = (state: GolfTeeDialogState, element: HTMLElement) => {
    opener.current = element;
    setDialog(state);
  };
  function addPlayer(time: GolfTeeTime, element: HTMLElement) {
    onBook({ time, date: golfClubToday, booking: time.players === 0 }, element);
  }
  const times = book.teeTimes;
  const filtered = times.filter(
    (time) =>
      matchesScope(time, scope) &&
      (round === "Any" || time.holes === Number(round.slice(0, 2))) &&
      (caddies === "Any" || (caddies === "Walking" ? time.caddies === 0 : time.caddies > 0)) &&
      `${golfTime(time.minute)} ${time.member} ${golfTeeParty(book, time)
        .map((player) => player.name)
        .join(" ")}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const timesByHour = new Map<number, GolfTeeTime[]>();
  for (const time of filtered) {
    const hour = Math.floor(time.minute / 60);
    const group = timesByHour.get(hour);
    if (group) group.push(time);
    else timesByHour.set(hour, [time]);
  }
  const addTime =
    times.find((time) => time.minute >= golfNowMinute && time.players > 0 && time.players < 4) ??
    times.find((time) => time.minute >= golfNowMinute && time.players < 4);
  const booked = times.filter((time) => time.players > 0).length;
  const golfers = times.reduce((sum, time) => sum + time.players, 0);
  return (
    <main className="golf-club-page" data-golf-club-page="tee-sheet">
      <GolfFeedback />
      <Tabs value={view} onValueChange={setView} className="golf-club-layout">
        <div className="golf-club-title">
          <h1 ref={pageTitle} tabIndex={-1}>
            Tee sheet
          </h1>
          <p>
            <span className="golf-club-meta-unit">
              {booked} of {times.length} tee times booked
            </span>{" "}
            <span>·</span> <span className="golf-club-meta-unit">{golfers} golfers</span>{" "}
            <span>·</span>{" "}
            <span className="golf-club-meta-unit">
              Last tee time {golfTime(times.at(-1)?.minute ?? 0)}
            </span>
          </p>
        </div>
        <TabsList className="golf-club-tabs" aria-label="Tee sheet view">
          <TabsTrigger value="today">Today</TabsTrigger>
          <TabsTrigger value="course">On course</TabsTrigger>
          <TabsTrigger value="week">Week</TabsTrigger>
        </TabsList>
        <TabsContent value="today" className="golf-club-content">
          <GolfClubCard className="golf-club-tee-card">
            <div className="golf-club-toolbar">
              <div className="golf-club-search">
                <Search aria-hidden />
                <Input
                  type="search"
                  aria-label="Search tee times"
                  placeholder="Search players, events or times"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              <GolfClubFilter
                label="Round"
                value={round}
                options={["Any", "18 holes", "9 holes"]}
                onChange={setRound}
                icon={<Flag />}
              />
              <GolfClubFilter
                label="Caddies"
                value={caddies}
                options={["Any", "With caddies", "Walking"]}
                onChange={setCaddies}
                icon={<Bot />}
              />
              <Button
                className="golf-accent golf-club-add-player"
                disabled={!addTime}
                onClick={(event) => {
                  if (addTime) addPlayer(addTime, event.currentTarget);
                }}
              >
                <UserPlus />
                Add a player{addTime ? ` at ${golfTime(addTime.minute)}` : ""}
              </Button>
            </div>
            {error && (
              <p role="alert" className="golf-club-error">
                {error}
              </p>
            )}
            <div className="golf-club-list-scroll">
              <div className="golf-club-list-header">
                <h2>Tee times</h2>
                <RadioGroup
                  value={scope}
                  onValueChange={setScope}
                  orientation="horizontal"
                  aria-label="Show tee times"
                  className="golf-club-scopes"
                >
                  {scopes.map((value) => (
                    <Label key={value}>
                      <RadioGroupItem className="sr-only" value={value} />
                      {value}
                      {value !== "All" && (
                        <span>{times.filter((time) => matchesScope(time, value)).length}</span>
                      )}
                    </Label>
                  ))}
                </RadioGroup>
              </div>
              <div className="golf-club-column-headings">
                <span>Time</span>
                <span>Group</span>
                <span>Places</span>
                <span>Caddies</span>
                <span>Status</span>
                <span />
              </div>
              <ul className="golf-club-tee-list" aria-label="Tee times">
                {Array.from(timesByHour, ([hour, group]) => {
                  const players = group.reduce((sum, time) => sum + time.players, 0);
                  return (
                    <Fragment key={hour}>
                      <li className="golf-club-hour">
                        <time>{golfTime(hour * 60).replace(":00", "")}</time>
                        <i />
                        <small>
                          {group.length} tee {group.length === 1 ? "time" : "times"}, {players}{" "}
                          {players === 1 ? "golfer" : "golfers"}
                        </small>
                      </li>
                      {group.map((time) => (
                        <Fragment key={time.id}>
                          {time.minute === golfNowMinute && (
                            <li className="golf-club-now">
                              <span>Now {golfTime(golfNowMinute)}</span>
                              <i />
                            </li>
                          )}
                          <TeeGroup
                            time={time}
                            book={book}
                            href={href}
                            expanded={expanded.includes(time.id)}
                            onExpand={() =>
                              setExpanded((current) =>
                                current.includes(time.id)
                                  ? current.filter((id) => id !== time.id)
                                  : [...current, time.id],
                              )
                            }
                            onAdd={addPlayer}
                            apply={apply}
                            onCancel={(time, element) => {
                              opener.current = element;
                              setCancel(time);
                            }}
                          />
                        </Fragment>
                      ))}
                    </Fragment>
                  );
                })}
              </ul>
              {filtered.length === 0 && (
                <p className="golf-club-empty">No tee times match these filters.</p>
              )}
              <p className="golf-club-footer">
                <strong>{booked}</strong> of {times.length} booked <span>·</span>{" "}
                <strong>{times.reduce((sum, time) => sum + 4 - time.players, 0)}</strong> places
                left to sell
              </p>
            </div>
          </GolfClubCard>
        </TabsContent>
        <TabsContent value="course" className="golf-club-content">
          <CourseGroups book={book} href={href} />
        </TabsContent>
        <TabsContent value="week" className="golf-club-content">
          <TeeWeek book={book} onBook={onBook} />
        </TabsContent>
        {!isMobile && <TeeHighlights book={book} view={view} apply={apply} />}
      </Tabs>
      <GolfTeePlayerDialog
        state={dialog}
        book={book}
        onChange={onChange}
        onClose={() => setDialog(null)}
        returnFocus={() => (opener.current?.isConnected ? opener.current : pageTitle.current)}
      />
      <AlertDialog
        open={Boolean(cancel)}
        onOpenChange={(open) => {
          if (!open) setCancel(null);
        }}
      >
        <AlertDialogContent
          className="golf-popup golf-club-dialog"
          onCloseAutoFocus={(event) => {
            if (opener.current?.isConnected) {
              event.preventDefault();
              opener.current.focus();
            }
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
            <AlertDialogDescription>
              {cancel
                ? `${golfTime(cancel.minute)}, ${cancel.member}'s group. All places and caddies will be released.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep booking</AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={() => {
                if (cancel) apply(() => cancelGolfTeeTime(book, cancel.id));
                setCancel(null);
              }}
            >
              Cancel booking
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
