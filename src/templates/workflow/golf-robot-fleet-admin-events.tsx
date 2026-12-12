import { useMemo, useRef, useState } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { ArrowUpRight, Check, Plus } from "lucide-react";
import { DomainRecordGrid, type DomainField } from "@/blocks/data/grid-advanced-model-grid";
import { Badge } from "@/components/reui/badge";
import { NumberField, NumberFieldGroup, NumberFieldInput } from "@/components/reui/number-field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "./free/flowly-toggle-group";
import { GolfBeaconButton } from "./golf-robot-fleet-context";
import { GolfEventDetails } from "./golf-robot-fleet-event-details";
import { readGolfClubMembers } from "./golf-robot-fleet-club-model";
import { golfAsOf, golfNowMinute, golfTime } from "./golf-robot-fleet-model";
import {
  enterGolfEvent,
  golfDateLabel,
  golfMoney,
  golfEntryResult,
  golfEventFormats,
  golfEventHandicapStrokes,
  golfEventHoleNumbers,
  readGolfEventResults,
  golfStrokeIndexes,
  postGolfEventCards,
  recordGolfEventScores,
  saveGolfEvent,
  type GolfEvent,
  type GolfEventEntry,
} from "./golf-robot-fleet-admin-model";
import {
  GolfAdminButton,
  GolfAdminDate,
  GolfAdminDialog,
  GolfAdminFrame,
  GolfAdminNumber,
  GolfAdminPanel,
  GolfAdminPerson,
  GolfAdminSelect,
  GolfAdminTime,
  type GolfAdminRuntime,
} from "./golf-robot-fleet-admin-ui";

type ScoredEntry = GolfEventEntry &
  ReturnType<typeof golfEntryResult> & { name: string; rank: string; tee: number };

function EventEditor({
  runtime,
  event,
  onClose,
  opener,
}: {
  runtime: GolfAdminRuntime;
  event: GolfEvent;
  onClose: () => void;
  opener: React.RefObject<HTMLElement | null>;
}) {
  const { book, admin, error, run } = runtime;
  const current = admin.events.find((row) => row.id === event.id) ?? event;
  const [draft, setDraft] = useState(event);
  const members = readGolfClubMembers(book);
  const eligible = members.filter(
    (member) =>
      member.status === "Active" && !current.entries.some((entry) => entry.memberId === member.id),
  );
  const [memberId, setMemberId] = useState(eligible[0]?.id ?? "");
  const [entrantHandicap, setEntrantHandicap] = useState<number | null>(null);
  const selectedMember = eligible.find((member) => member.id === memberId) ?? eligible[0];
  const recorded = current.entries.some((entry) => entry.scores.some((score) => score !== null));
  return (
    <GolfAdminDialog
      title={event.name || "New event"}
      description={
        current.status === "Live"
          ? "In play now. Recorded holes and posted cards stay with their players."
          : "Plan the field, tee times and entry fee. Entries use the same club member records."
      }
      open
      onClose={onClose}
      opener={opener}
      error={error}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (run(() => saveGolfEvent(book, { ...draft, entries: current.entries }))) onClose();
        }}
      >
        <h3>Event</h3>
        <label className="golf-admin-field">
          Name
          <Input
            value={draft.name}
            required
            maxLength={100}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          />
        </label>
        <div className="golf-admin-form-grid">
          <GolfAdminSelect
            label="Format"
            value={draft.format}
            onChange={(value) => setDraft({ ...draft, format: value as GolfEvent["format"] })}
            disabled={recorded}
            options={golfEventFormats.map((value) => ({ value, label: value }))}
          />
          <GolfAdminSelect
            label="Holes"
            value={draft.holes === 18 ? "18" : draft.firstHole === 10 ? "back" : "front"}
            disabled={recorded}
            onChange={(value) =>
              setDraft({
                ...draft,
                holes: value === "18" ? 18 : 9,
                firstHole: value === "back" ? 10 : 1,
              })
            }
            options={[
              { value: "18", label: "All 18 holes" },
              { value: "front", label: "Front nine" },
              { value: "back", label: "Back nine" },
            ]}
          />
          <GolfAdminSelect
            label="Tees"
            disabled={recorded}
            value={draft.tees}
            onChange={(value) => setDraft({ ...draft, tees: value as GolfEvent["tees"] })}
            options={["White", "Yellow", "Red"].map((value) => ({ value, label: `${value} tees` }))}
          />
          <GolfAdminDate
            label="Day"
            value={draft.date}
            onChange={(value) => setDraft({ ...draft, date: value })}
          />
          <GolfAdminTime
            label="First tee time"
            value={draft.firstTee}
            onChange={(value) => setDraft({ ...draft, firstTee: value })}
          />
          <GolfAdminSelect
            label="How play starts"
            value={draft.start}
            onChange={(value) => setDraft({ ...draft, start: value as GolfEvent["start"] })}
            options={["Tee times", "Shotgun"].map((value) => ({ value, label: value }))}
          />
          <GolfAdminSelect
            label="Tee interval"
            disabled={draft.start === "Shotgun"}
            value={String(draft.interval)}
            onChange={(value) =>
              setDraft({ ...draft, interval: Number(value) as GolfEvent["interval"] })
            }
            options={[8, 10, 12].map((value) => ({
              value: String(value),
              label: `${value} minutes`,
            }))}
          />
          <GolfAdminNumber
            label="Places"
            min={Math.max(1, current.entries.length)}
            max={144}
            value={draft.capacity}
            onValueChange={(value) => setDraft({ ...draft, capacity: value })}
          />
          <GolfAdminNumber
            label="Entry fee, USD"
            min={0}
            max={10000}
            step={0.01}
            value={draft.feeCents / 100}
            onValueChange={(value) => setDraft({ ...draft, feeCents: Math.round(value * 100) })}
          />
        </div>
        <label className="golf-admin-switch">
          Taking entries
          <Switch
            checked={draft.entriesOpen}
            onCheckedChange={(value) => setDraft({ ...draft, entriesOpen: value })}
          />
        </label>
        <p className="golf-admin-muted">
          {current.entries.length} already entered ·{" "}
          {draft.start === "Shotgun"
            ? `All groups start at ${golfTime(draft.firstTee)}.`
            : `Tee times from ${golfTime(draft.firstTee)}, every ${draft.interval} minutes.`}
        </p>
        <footer>
          <GolfAdminButton type="button" variant="outline" onClick={onClose}>
            Cancel
          </GolfAdminButton>
          <GolfAdminButton type="submit" className="golf-admin-accent">
            {admin.events.some((row) => row.id === event.id) ? "Save changes" : "Create event"}
          </GolfAdminButton>
        </footer>
      </form>
      {admin.events.some((row) => row.id === event.id) && current.status !== "Results" && (
        <section className="golf-admin-entry-editor" aria-label="Members in the field">
          <h3>
            Members in the field <span>{current.entries.length}</span>
          </h3>
          <GolfAdminSelect
            label="Find a member to add"
            value={
              eligible.some((row) => row.id === memberId) ? memberId : (eligible[0]?.id ?? "none")
            }
            options={
              eligible.length
                ? eligible.map((member) => ({
                    value: member.id,
                    label: `${member.name} · ${member.handicap === null ? "Index not recorded" : member.handicap.toFixed(1)}`,
                  }))
                : [{ value: "none", label: "No eligible members" }]
            }
            onChange={(value) => {
              setMemberId(value);
              setEntrantHandicap(null);
            }}
            disabled={!eligible.length || current.entries.length >= current.capacity}
          />
          {selectedMember?.handicap === null && (
            <div className="golf-admin-field golf-admin-number">
              <span>Handicap index for {selectedMember.name}</span>
              <NumberField
                value={entrantHandicap}
                onValueChange={setEntrantHandicap}
                min={-10}
                max={54}
                step={0.1}
              >
                <NumberFieldGroup>
                  <NumberFieldInput
                    aria-label={`Handicap index for ${selectedMember.name}`}
                    placeholder="Enter the recorded index"
                  />
                </NumberFieldGroup>
              </NumberField>
              <p className="golf-admin-muted">
                This member has no recorded index. Enter the index agreed for this event.
              </p>
            </div>
          )}
          <GolfAdminButton
            disabled={!eligible.length || current.entries.length >= current.capacity}
            onClick={() => {
              const selected = eligible.find((row) => row.id === memberId) ?? eligible[0];
              if (
                selected &&
                run(() =>
                  enterGolfEvent(
                    book,
                    current.id,
                    selected.id,
                    crypto.randomUUID(),
                    entrantHandicap ?? undefined,
                  ),
                )
              )
                setEntrantHandicap(null);
            }}
          >
            <Plus />
            Add member
          </GolfAdminButton>
          <div className="golf-admin-field-members">
            {current.entries.map((entry) => {
              const member = members.find((row) => row.id === entry.memberId);
              return (
                <a key={entry.id} href={runtime.href(`/members/${entry.memberId}`)}>
                  <GolfAdminPerson
                    name={member?.name ?? "Former member"}
                    note={`${entry.handicap.toFixed(1)} · ${entry.paid ? "Paid" : golfMoney(current.feeCents) + " due"}`}
                  />
                </a>
              );
            })}
          </div>
        </section>
      )}
    </GolfAdminDialog>
  );
}

function ScoreEditor({
  runtime,
  event,
  group,
  hole: initialHole,
  onClose,
  opener,
}: {
  runtime: GolfAdminRuntime;
  event: GolfEvent;
  group: number;
  hole: number;
  onClose: () => void;
  opener: React.RefObject<HTMLElement | null>;
}) {
  const [hole, setHole] = useState(initialHole);
  const [scores, setScores] = useState<Record<string, number>>({});
  const entries = event.entries.filter((entry) => entry.group === group && !entry.posted);
  const members = readGolfClubMembers(runtime.book);
  const par = runtime.book.holes[hole - 1].par;
  return (
    <GolfAdminDialog
      title={`Hole ${hole}, ${golfTime(event.firstTee + group * event.interval)} group`}
      description={`Par ${par}, stroke index ${golfStrokeIndexes[hole - 1]}. Enter gross strokes; points follow from the playing handicap.`}
      open
      onClose={onClose}
      opener={opener}
      error={runtime.error}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (
            runtime.run(() =>
              recordGolfEventScores(
                runtime.book,
                event.id,
                hole,
                entries.map((entry) => ({
                  entryId: entry.id,
                  gross: scores[entry.id] ?? entry.scores[hole - 1] ?? par,
                })),
              ),
            )
          )
            onClose();
        }}
      >
        <GolfAdminSelect
          label="Hole"
          value={String(hole)}
          options={golfEventHoleNumbers(event).map((number) => ({
            value: String(number),
            label: `Hole ${number}`,
          }))}
          onChange={(value) => {
            setHole(Number(value));
            setScores({});
          }}
        />
        {entries.map((entry) => {
          const name =
            members.find((member) => member.id === entry.memberId)?.name ?? "Former member";
          const gross = scores[entry.id] ?? entry.scores[hole - 1] ?? par;
          const allowance = golfEventHandicapStrokes(entry, event, hole);
          return (
            <div className="golf-admin-score-input" key={entry.id}>
              <GolfAdminPerson name={name} />
              <GolfAdminNumber
                label={`Gross strokes for ${name}`}
                min={1}
                max={20}
                step={1}
                value={gross}
                onValueChange={(value) => setScores({ ...scores, [entry.id]: value })}
              />
              <p className="golf-admin-muted">
                {allowance >= 0 ? `Gets ${allowance}` : `Gives ${Math.abs(allowance)}`} strokes ·{" "}
                {Math.max(0, 2 + par + allowance - gross)} points
              </p>
            </div>
          );
        })}
        <footer>
          <GolfAdminButton type="button" variant="outline" onClick={onClose}>
            Cancel
          </GolfAdminButton>
          <GolfAdminButton className="golf-admin-accent" type="submit">
            Save scores
          </GolfAdminButton>
        </footer>
      </form>
    </GolfAdminDialog>
  );
}

type EventListView = { tab: string; filter: string };

export function GolfAdminEvents(runtime: GolfAdminRuntime) {
  const [view, setView] = useState<EventListView>({
    tab: runtime.path === "/events" ? "Live" : "Upcoming",
    filter: "All",
  });
  return <GolfEventPage key={runtime.path} runtime={runtime} view={view} onViewChange={setView} />;
}

function GolfEventPage({
  runtime,
  view: { tab, filter },
  onViewChange,
}: {
  runtime: GolfAdminRuntime;
  view: EventListView;
  onViewChange: (view: EventListView) => void;
}) {
  const mobile = useIsMobile(1024);
  const { book, admin, run, clearError } = runtime;
  const members = useMemo(() => readGolfClubMembers(book), [book]);
  const [editor, setEditor] = useState<GolfEvent | null>(null);
  const [recording, setRecording] = useState<{
    eventId: string;
    group: number;
    hole: number;
  } | null>(null);
  const [card, setCard] = useState<{ eventId: string; entryId: string } | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  function openEventEditor(event: GolfEvent, button: HTMLButtonElement) {
    clearError();
    opener.current = button;
    setEditor(event);
  }
  const eventForEditor = editor && (admin.events.find((event) => event.id === editor.id) ?? editor);
  const eventEditor = eventForEditor && (
    <EventEditor
      key={eventForEditor.id}
      runtime={runtime}
      event={eventForEditor}
      opener={opener}
      onClose={() => setEditor(null)}
    />
  );
  if (runtime.path !== "/events") {
    const event = admin.events.find((item) => runtime.path === `/events/${item.id}`);
    if (!event) {
      return (
        <GolfAdminPanel title="Event not found">
          <a className="golf-admin-link" href={runtime.href("/events")}>
            Back to events
          </a>
        </GolfAdminPanel>
      );
    }
    return (
      <>
        <GolfEventDetails
          key={event.id}
          event={event}
          book={book}
          href={runtime.href}
          onEdit={(button) => openEventEditor(event, button)}
        />
        {editor?.id === event.id && eventEditor}
      </>
    );
  }
  const live = admin.events.find((event) => event.status === "Live")!;
  const ahead = admin.events.filter((event) => event.status === "Upcoming");
  const results = admin.events.filter((event) => event.status === "Results");
  function rows(event: GolfEvent): ScoredEntry[] {
    const scored = event.entries
      .map((entry) => ({
        ...entry,
        ...golfEntryResult(book, entry, event),
        name: members.find((member) => member.id === entry.memberId)?.name ?? "Former member",
        tee: event.firstTee + entry.group * event.interval,
      }))
      .sort((a, b) =>
        event.format === "Stroke play"
          ? a.toPar - b.toPar || a.name.localeCompare(b.name)
          : b.points - a.points || a.name.localeCompare(b.name),
      );
    return scored.map((entry, index) => {
      const same = (a: typeof entry) =>
        event.format === "Stroke play" ? a.toPar === entry.toPar : a.points === entry.points;
      const first = scored.findIndex(same) + 1;
      return { ...entry, rank: (scored.filter(same).length > 1 ? "T" : "") + first, index };
    });
  }
  const standings = rows(live);
  const finished = standings.filter((row) => row.through === live.holes);
  const shown = standings.filter(
    (entry) =>
      filter === "All" ||
      (filter === "Finished" ? entry.through === live.holes : entry.through < live.holes),
  );
  const groups = [...new Set(live.entries.map((entry) => entry.group))].map((group) => {
    const entries = live.entries.filter((entry) => entry.group === group);
    const through = Math.min(...entries.map((entry) => golfEntryResult(book, entry, live).through));
    const nextHole = Math.min(
      ...entries.map((entry) => {
        const index = entry.scores.slice(0, live.holes).findIndex((score) => score === null);
        return index < 0 ? live.holes : index + 1;
      }),
    );
    return { group, entries, through, nextHole };
  });
  const field: DomainField<ScoredEntry>[] = [
    {
      id: "rank",
      title: "Pos",
      size: mobile ? 60 : 58,
      hideable: false,
      value: (row) => row.rank,
      render: (row) => (
        <span className="golf-admin-rank" data-leader={row.rank === "1" || row.rank === "T1"}>
          {row.rank}
        </span>
      ),
    },
    {
      id: "player",
      title: "Player",
      size: mobile ? 158 : 310,
      hideable: false,
      value: (row) => row.name,
      render: (row) => (
        <GolfAdminButton
          variant="ghost"
          className="golf-admin-player-button"
          aria-label={`Scorecard for ${row.name}`}
          onClick={(e) => {
            clearError();
            opener.current = e.currentTarget;
            setCard({ eventId: live.id, entryId: row.id });
          }}
        >
          <GolfAdminPerson
            name={row.name}
            note={`${row.handicap.toFixed(1)}, plays ${row.playingHandicap}`}
          />
        </GolfAdminButton>
      ),
    },
    {
      id: "group",
      title: "Group",
      size: 90,
      hideable: false,
      value: (row) => row.tee,
      render: (row) => golfTime(row.tee),
    },
    {
      id: "through",
      title: "Thru",
      size: mobile ? 48 : 55,
      hideable: false,
      value: (row) => row.through,
      render: (row) => (row.through === live.holes ? "F" : row.through),
    },
    {
      id: "pace",
      title: "Pace",
      size: 56,
      hideable: false,
      value: (row) => row.pace,
      render: (row) => (
        <span className={row.pace >= 0 ? "golf-admin-lime" : "golf-admin-muted"}>
          {row.pace > 0 ? "+" : ""}
          {row.pace || "E"}
        </span>
      ),
    },
    {
      id: "move",
      title: "Move",
      size: 62,
      hideable: false,
      value: () => 0,
      render: () => (
        <span className="golf-admin-muted" title="No earlier published position">
          —
        </span>
      ),
    },
    {
      id: "points",
      title: "Points",
      size: mobile ? 64 : 65,
      hideable: false,
      value: (row) => row.points,
      render: (row) => <strong data-golf-event-points={row.id}>{row.points}</strong>,
    },
  ];
  const scoreEvent = recording && admin.events.find((event) => event.id === recording.eventId);
  const cardEvent = card && admin.events.find((event) => event.id === card.eventId);
  const cardEntry = cardEvent?.entries.find((entry) => entry.id === card?.entryId);
  return (
    <GolfAdminFrame
      title="Events"
      badge={<Badge className="golf-admin-live-badge">In play</Badge>}
      summary={
        <>
          {live.name} on the course · {ahead.length} events ahead ·{" "}
          {
            ahead.filter((event) => event.entriesOpen && event.entries.length < event.capacity)
              .length
          }{" "}
          taking entries
        </>
      }
      tabs={["Live", "Upcoming", "Results"]}
      tab={tab}
      onTabChange={(value) => onViewChange({ tab: value, filter: "All" })}
    >
      <div className="golf-admin-columns">
        <div className="golf-admin-primary-scroll">
          {tab === "Live" ? (
            <GolfAdminPanel title="Live event" hideHeading className="golf-admin-live-panel">
              <GolfAdminPanel
                title={live.name}
                actions={
                  <GolfAdminButton
                    onClick={(e) => {
                      clearError();
                      opener.current = e.currentTarget;
                      setEditor(live);
                    }}
                  >
                    Open event
                  </GolfAdminButton>
                }
              >
                <p className="golf-admin-event-description">
                  {live.format} · Full handicap · {live.entries.length} players in {groups.length}{" "}
                  groups · Tee times from {golfTime(live.firstTee)} · {live.tees} tees
                </p>
              </GolfAdminPanel>
              <GolfAdminPanel
                title="Leaderboard"
                actions={
                  <ToggleGroup
                    value={[filter]}
                    onValueChange={(value) => value[0] && onViewChange({ tab, filter: value[0] })}
                    className="golf-admin-filter"
                  >
                    <ToggleGroupItem value="All">All</ToggleGroupItem>
                    <ToggleGroupItem value="On the course">
                      On the course <span>{standings.length - finished.length}</span>
                    </ToggleGroupItem>
                    <ToggleGroupItem value="Finished">
                      Finished <span>{finished.length}</span>
                    </ToggleGroupItem>
                  </ToggleGroup>
                }
              >
                <DomainRecordGrid
                  data={shown}
                  fields={field
                    .filter((column) => !mobile || !["group", "pace", "move"].includes(column.id))
                    .map((column) => ({ ...column, header: () => column.title }))}
                  getRowId={(row) => row.id}
                  scrollArea="horizontal"
                  className="golf-admin-grid golf-admin-leaderboard"
                />
                <p className="golf-admin-event-footnote">
                  {groups.filter((group) => group.through === live.holes).length} of {groups.length}{" "}
                  groups in · Pace is points against two a hole
                </p>
              </GolfAdminPanel>
              <div className="golf-admin-groups">
                {groups.map((group) => (
                  <article key={group.group}>
                    <header>
                      <strong>{golfTime(live.firstTee + group.group * live.interval)}</strong>
                      <Badge variant={group.through === live.holes ? "success-light" : "secondary"}>
                        {group.entries.every((entry) => entry.posted)
                          ? "Posted"
                          : group.through === live.holes
                            ? "Cards in"
                            : "On course"}
                      </Badge>
                    </header>
                    <p>
                      {group.through === live.holes
                        ? `Finished ${live.holes} holes`
                        : `On hole ${group.nextHole} · par ${book.holes[group.nextHole - 1].par}`}
                    </p>
                    <div className="golf-admin-group-avatars">
                      {group.entries.map((entry) => (
                        <GolfAdminPerson
                          key={entry.id}
                          name={
                            members.find((member) => member.id === entry.memberId)?.name ?? "Member"
                          }
                        />
                      ))}
                    </div>
                    <small>
                      {Math.floor(
                        (golfNowMinute - live.firstTee - group.group * live.interval) / 60,
                      )}
                      h {(golfNowMinute - live.firstTee - group.group * live.interval) % 60}m out
                    </small>
                    {group.through === live.holes ? (
                      <GolfAdminButton
                        disabled={group.entries.every((entry) => entry.posted)}
                        onClick={() => run(() => postGolfEventCards(book, live.id, group.group))}
                      >
                        <Check />
                        Post scores
                      </GolfAdminButton>
                    ) : (
                      <GolfAdminButton
                        onClick={(e) => {
                          clearError();
                          opener.current = e.currentTarget;
                          setRecording({
                            eventId: live.id,
                            group: group.group,
                            hole: group.nextHole,
                          });
                        }}
                      >
                        Record hole {group.nextHole}
                      </GolfAdminButton>
                    )}
                  </article>
                ))}
              </div>
            </GolfAdminPanel>
          ) : (
            <GolfAdminPanel
              title={tab === "Upcoming" ? "Events ahead" : "Results"}
              actions={
                tab === "Upcoming" && (
                  <GolfAdminButton
                    onClick={(e) => {
                      clearError();
                      opener.current = e.currentTarget;
                      setEditor({
                        id: crypto.randomUUID(),
                        name: "",
                        date: golfAsOf.slice(0, 10),
                        format: "Individual Stableford",
                        status: "Upcoming",
                        holes: 18,
                        tees: "White",
                        firstTee: 544,
                        interval: 8,
                        start: "Tee times",
                        capacity: 48,
                        feeCents: 2000,
                        entriesOpen: true,
                        entries: [],
                      });
                    }}
                  >
                    <Plus />
                    New event
                  </GolfAdminButton>
                )
              }
              footer={
                <>
                  {(tab === "Upcoming" ? ahead : results).length} events ·{" "}
                  {(tab === "Upcoming" ? ahead : results).reduce(
                    (sum, event) => sum + event.entries.length,
                    0,
                  )}{" "}
                  entries
                </>
              }
            >
              <ToggleGroup
                value={[filter]}
                onValueChange={(value) => value[0] && onViewChange({ tab, filter: value[0] })}
                className="golf-admin-filter golf-admin-list-filter"
              >
                {(tab === "Upcoming"
                  ? ["All", "Open", "Full", "Closed"]
                  : ["All", "Individual", "Pairs and teams"]
                ).map((value) => (
                  <ToggleGroupItem key={value} value={value}>
                    {value}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <div className="golf-admin-event-list">
                {(tab === "Upcoming" ? ahead : results)
                  .filter(
                    (event) =>
                      filter === "All" ||
                      (filter === "Open"
                        ? event.entriesOpen && event.entries.length < event.capacity
                        : filter === "Full"
                          ? event.entries.length >= event.capacity
                          : filter === "Closed"
                            ? !event.entriesOpen && event.entries.length < event.capacity
                            : filter === "Pairs and teams"
                              ? /ball|scramble/i.test(event.format)
                              : !/ball|scramble/i.test(event.format)),
                  )
                  .map((event) => {
                    const winner = readGolfEventResults(book, event)[0];
                    const summary = (
                      <>
                        <span className="golf-admin-date">
                          <small>
                            {new Date(event.date + "T12:00:00Z").toLocaleDateString("en-US", {
                              month: "short",
                              timeZone: "UTC",
                            })}
                          </small>
                          <strong>{Number(event.date.slice(-2))}</strong>
                        </span>
                        <span>
                          <strong>{event.name}</strong>
                          <small>
                            {golfDateLabel(event.date)} · {event.format}
                          </small>
                        </span>
                        <span>
                          {event.status === "Results" ? (
                            <>
                              <small>Won by</small>
                              <strong>
                                {winner?.memberIds
                                  .map(
                                    (id) =>
                                      members.find((member) => member.id === id)?.name ??
                                      "Former member",
                                  )
                                  .join(" / ") ?? "No cards"}
                              </strong>
                              <small>
                                {event.format === "Stroke play" ||
                                event.format === "Four-person scramble"
                                  ? `Net ${winner?.net ?? 0}`
                                  : `${winner?.points ?? 0} points`}
                              </small>
                            </>
                          ) : (
                            <>
                              <strong>
                                {event.entries.length} of {event.capacity}
                              </strong>
                              <small>
                                {event.capacity - event.entries.length} left ·{" "}
                                {golfMoney(event.feeCents)} a player
                              </small>
                            </>
                          )}
                        </span>
                        <Badge variant="secondary">
                          {event.status === "Results"
                            ? `${event.entries.length} players`
                            : event.entries.length >= event.capacity
                              ? "Full"
                              : event.entriesOpen
                                ? "Entries open"
                                : "Entries closed"}
                        </Badge>
                        <ArrowUpRight />
                      </>
                    );
                    if (event.status !== "Upcoming") {
                      return (
                        <GolfAdminButton
                          key={event.id}
                          variant="ghost"
                          className="golf-admin-event-row"
                          onClick={(e) => openEventEditor(event, e.currentTarget)}
                        >
                          {summary}
                        </GolfAdminButton>
                      );
                    }
                    return (
                      <div key={event.id} className="golf-admin-event-actions">
                        <GolfAdminButton asChild variant="ghost" className="golf-admin-event-row">
                          <a
                            aria-label={`Open field for ${event.name}`}
                            href={runtime.href(`/events/${event.id}`)}
                          >
                            {summary}
                          </a>
                        </GolfAdminButton>
                        <GolfAdminButton
                          variant="ghost"
                          aria-label={`Edit ${event.name}`}
                          onClick={(e) => openEventEditor(event, e.currentTarget)}
                        >
                          Edit
                        </GolfAdminButton>
                      </div>
                    );
                  })}
              </div>
            </GolfAdminPanel>
          )}
        </div>
        <aside className="golf-admin-side">
          <GolfAdminPanel
            title={tab === "Live" ? "In play" : tab === "Upcoming" ? "Upcoming" : "This season"}
            actions={
              <span className="golf-admin-muted">
                {tab === "Live"
                  ? live.name
                  : `${(tab === "Upcoming" ? ahead : results).length} events`}
              </span>
            }
          >
            <div className="golf-admin-metrics">
              {(tab === "Live"
                ? [
                    [
                      "Leader",
                      standings[0]?.points ?? 0,
                      `${standings[0]?.name ?? "No player"} · points`,
                    ],
                    [
                      "Finished",
                      finished.length,
                      `of ${standings.length} · ${finished.filter((entry) => !entry.posted).length} cards to post`,
                    ],
                    [
                      "On the course",
                      groups.filter((group) => group.through < live.holes).length,
                      "groups",
                    ],
                    [
                      "At handicap or better",
                      standings.filter((entry) => entry.pace >= 0).length,
                      `of ${standings.length}`,
                    ],
                  ]
                : tab === "Upcoming"
                  ? [
                      ["Events ahead", ahead.length, "Planned club events"],
                      [
                        "Taking entries",
                        ahead.filter(
                          (event) => event.entriesOpen && event.entries.length < event.capacity,
                        ).length,
                        "events",
                      ],
                      [
                        "Players entered",
                        ahead.reduce((sum, event) => sum + event.entries.length, 0),
                        `of ${ahead.reduce((sum, event) => sum + event.capacity, 0)}`,
                      ],
                      [
                        "Fees due",
                        golfMoney(
                          ahead.reduce(
                            (sum, event) =>
                              sum +
                              event.entries.filter((entry) => !entry.paid).length * event.feeCents,
                            0,
                          ),
                        ),
                        "Unpaid entry fees",
                      ],
                    ]
                  : [
                      ["Events played", results.length, "This season"],
                      [
                        "Players",
                        results.reduce((sum, event) => sum + event.entries.length, 0),
                        "Recorded starts",
                      ],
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
          {tab === "Live" && (
            <GolfAdminPanel
              title="Scores to take"
              actions={
                <span className="golf-admin-muted">
                  {groups.filter((group) => group.through === live.holes).length} of {groups.length}{" "}
                  groups in
                </span>
              }
            >
              {groups.map((group) => (
                <div className="golf-admin-score-task" key={group.group}>
                  <div>
                    <strong>{golfTime(live.firstTee + group.group * live.interval)} group</strong>
                    <small>
                      {group.entries
                        .map((entry) =>
                          members
                            .find((member) => member.id === entry.memberId)
                            ?.name.split(" ")
                            .at(-1),
                        )
                        .join(", ")}
                    </small>
                  </div>
                  <GolfAdminButton
                    disabled={group.entries.every((entry) => entry.posted)}
                    onClick={(e) => {
                      if (group.through === live.holes)
                        run(() => postGolfEventCards(book, live.id, group.group));
                      else {
                        clearError();
                        opener.current = e.currentTarget;
                        setRecording({
                          eventId: live.id,
                          group: group.group,
                          hole: group.nextHole,
                        });
                      }
                    }}
                  >
                    {group.through === live.holes ? "Post" : `Record ${group.nextHole}`}
                  </GolfAdminButton>
                </div>
              ))}
            </GolfAdminPanel>
          )}
          <GolfBeaconButton />
        </aside>
      </div>
      {eventEditor}
      {recording && scoreEvent && (
        <ScoreEditor
          key={`${scoreEvent.id}-${recording.group}`}
          runtime={runtime}
          event={scoreEvent}
          group={recording.group}
          hole={recording.hole}
          opener={opener}
          onClose={() => setRecording(null)}
        />
      )}
      {cardEvent && cardEntry && (
        <GolfAdminDialog
          title={`Scorecard · ${members.find((member) => member.id === cardEntry.memberId)?.name ?? "Member"}`}
          description={`${cardEvent.name} · ${cardEvent.tees} tees · Playing handicap ${cardEntry.playingHandicap}`}
          open
          opener={opener}
          onClose={() => setCard(null)}
        >
          <DomainRecordGrid
            data={golfEventHoleNumbers(cardEvent).map((number) => book.holes[number - 1])}
            getRowId={(hole) => String(hole.id)}
            className="golf-admin-grid"
            fields={[
              { id: "hole", title: "Hole", value: (hole) => hole.id },
              { id: "par", title: "Par", value: (hole) => hole.par },
              {
                id: "strokes",
                title: "Strokes",
                value: (hole) => cardEntry.scores[hole.id - 1] ?? "—",
              },
              {
                id: "points",
                title: "Points",
                value: (hole) =>
                  cardEntry.scores[hole.id - 1] === null
                    ? "—"
                    : Math.max(
                        0,
                        2 +
                          hole.par +
                          golfEventHandicapStrokes(cardEntry, cardEvent, hole.id) -
                          cardEntry.scores[hole.id - 1]!,
                      ),
              },
            ]}
          />
          <p>
            {golfEntryResult(book, cardEntry, cardEvent).points} points ·{" "}
            {cardEntry.posted ? "Card posted" : "Card not posted"}
          </p>
          <a className="golf-admin-link" href={runtime.href(`/members/${cardEntry.memberId}`)}>
            Open member <ArrowUpRight />
          </a>
        </GolfAdminDialog>
      )}
    </GolfAdminFrame>
  );
}
