// Resource groups, calendar toolbar, assignment gestures and adjustable left
// panel from the official free ReUI c-gantt-4 / c-gantt-5 (MIT © Keenthemes).
import {
  Ban,
  Check,
  Ellipsis,
  Plus,
  UserRound,
  Filter,
  Globe,
  Link,
  Building2,
  Star,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Gantt, type GanttColumn } from "@/components/reui/gantt/gantt";
import { GanttView } from "@/components/reui/gantt/gantt-view";
import {
  GanttNav,
  GanttNavPrev,
  GanttNavNext,
  GanttTitle,
  GanttScaleSwitcher,
} from "@/components/reui/gantt/gantt-nav";
import type {
  GanttEvent,
  GanttProposedUpdate,
  GanttResource,
  GanttSlotDraft,
} from "@/components/reui/gantt/gantt-types";
import { Badge } from "@/components/reui/badge";
import { createFilterQuery } from "@/components/reui/filters/filters-query";
import { Button } from "@/components/ui/button";
import { ContextMenuItem } from "@/components/ui/context-menu";
import { Progress } from "@/components/ui/progress";
import { useIsMobile } from "@/hooks/use-mobile";
import { MetricMenu } from "../application/metrics-gauge-menu";
import { BoardDay } from "./dispatchdesk-rooms-fields";
import {
  covers,
  dateOf,
  euros,
  figures,
  findRoom,
  floors,
  isoDay,
  movedStay,
  nights,
  occupies,
  rooms,
  roomStatus,
  shift,
  statuses,
  stayIssue,
  today,
  type Status,
  type Stay,
  type Action,
} from "./dispatchdesk-rooms-model";
import { matchesMerchQuery } from "./grid-advanced-merch-review-model";
import { GridSearch } from "./grid-advanced-shared";
import { choiceField } from "./ops-ledger";
import { Filters } from "@/components/reui/filters/filters";
import { Frame, FrameHeader, FramePanel, FrameFooter } from "@/components/reui/frame";

export type RoomDesk = {
  day: string;
  rows: Stay[];
  start: (
    anchor: HTMLElement | null,
    kind: "reserve" | "block" | "walk",
    room?: string,
    day?: string,
    length?: number,
  ) => void;
  view: (stay: Stay, anchor: HTMLElement | null, mode?: "view" | "edit" | Action) => void;
};

const colors: Record<Status, string> = {
  Confirmed: "#8b5cf6",
  "Checked in": "#129e88",
  "Checked out": "#94a3b8",
  "No show": "#e34e5a",
  "Maintenance block": "#dda23e",
  Cancelled: "#94a3b8",
};
const selectors = [
  choiceField(
    "room",
    "Room type",
    rooms.map((r) => r.type),
  ),
  choiceField("channel", "Channel", ["Direct", "Agency", "Corporate", "Walk-in"]),
  choiceField("status", "Status", statuses.slice(0, -1)),
];
const editable = (s: Stay) =>
  s.status === "Confirmed" || s.status === "Maintenance block" || s.status === "Checked in";
const legends = statuses.slice(0, -1);
const config = {
  labels: { resources: "Room" },
  functions: {
    formatEventAriaLabel: ({
      title,
      rowTitle,
      timeLabel,
    }: {
      title: string;
      rowTitle?: string;
      timeLabel: string;
    }) => title + ", room " + rowTitle + ", " + timeLabel,
  },
};

export function RoomGantt({
  desk,
  changeDay,
  move,
}: {
  desk: RoomDesk;
  changeDay: (date: string) => void;
  move: (s: Stay) => void;
}) {
  const { day, rows, start, view } = desk;
  const compact = useIsMobile(960);
  const [departed, setDeparted] = useState(true);
  const [maintenance, setMaintenance] = useState(true);
  const [folded, setFolded] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState(createFilterQuery);
  const [scale, setScale] = useState<"week" | "month">("week");
  const date = useMemo(() => dateOf(day), [day]);
  const { resources, events } = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = rows.filter(
      (s) =>
        s.status !== "Cancelled" &&
        (departed || s.status !== "Checked out") &&
        (maintenance || s.status !== "Maintenance block"),
    );
    const relevant = (id: string, s?: Stay) => {
      const room = findRoom(id)!;
      return (
        [s?.name, s?.id, id, room.type, room.floor].some((value) =>
          value?.toLowerCase().includes(q),
        ) &&
        matchesMerchQuery(
          { room: room.type, channel: s?.channel ?? "", status: s?.status ?? "" },
          query,
        ) !== false
      );
    };
    const visible = filtered.filter((s) => relevant(s.room, s));
    const resources: GanttResource[] = floors
      .map((floor) => ({
        title: floor,
        id: floor,
        children: rooms
          .filter(
            (room) =>
              room.floor === floor &&
              (relevant(room.id) || visible.some((s) => s.room === room.id)),
          )
          .map((room) => ({ id: room.id, title: room.id })),
      }))
      .filter((r) => r.children.length);
    const events: GanttEvent<Stay>[] = visible.map((s) => ({
      id: s.id,
      title: s.name + ", " + s.status,
      start: dateOf(s.start),
      end: dateOf(s.end),
      allDay: true,
      color: colors[s.status],
      resourceId: s.room,
      data: s,
      draggable: editable(s),
      resizable: editable(s),
    }));
    return { resources, events };
  }, [rows, search, query, departed, maintenance]);
  const stats = figures(rows, day);
  function menu(id: string) {
    const current = rows.find((s) => s.room === id && occupies(s) && covers(s, day));
    return (
      <MetricMenu
        label={"Actions for room " + id}
        heading={"Room " + id}
        triggerIcon={Ellipsis}
        items={[
          { name: "Reserve Room", icon: Plus, dialog: true, run: (el) => start(el, "reserve", id) },
          { name: "Block Room", icon: Ban, dialog: true, run: (el) => start(el, "block", id) },
          ...(current
            ? [
                {
                  name: "Open Tonight's Stay",
                  icon: UserRound,
                  dialog: true,
                  run: (el: HTMLElement | null) => view(current, el),
                },
              ]
            : []),
        ]}
      />
    );
  }
  const columns: GanttColumn[] = compact
    ? []
    : [
        {
          id: "status",
          title: "Tonight",
          width: 98,
          render: ({ resource, isGroup }) => {
            if (isGroup) {
              const list = rooms.filter((r) => r.floor === resource.id);
              const count = stats.sold.filter(
                (s) => findRoom(s.room)?.floor === resource.id,
              ).length;
              return (
                <span className="flex w-full items-center gap-2">
                  <Progress
                    aria-label={
                      resource.id + ": " + count + " of " + list.length + " rooms sold tonight"
                    }
                    value={(100 * count) / list.length}
                    className="h-1.5"
                  />
                  {count}/{list.length}
                </span>
              );
            }
            const status = roomStatus(rows, resource.id, day);
            return (
              <span className="flex items-center gap-1.5">
                <span
                  className="size-1.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor:
                      status === "Occupied"
                        ? colors["Checked in"]
                        : status === "Arriving"
                          ? colors.Confirmed
                          : status === "No show"
                            ? colors[status]
                            : status === "Vacant"
                              ? colors.Cancelled
                              : colors["Maintenance block"],
                  }}
                />
                {status}
              </span>
            );
          },
        },
        {
          id: "sleeps",
          title: "Sleeps",
          width: 60,
          align: "center",
          render: ({ resource }) => findRoom(resource.id)?.sleeps,
        },
        {
          id: "rack",
          title: "Rack",
          width: 68,
          render: ({ resource, isGroup }) => !isGroup && euros(findRoom(resource.id)!.rack),
        },
        {
          id: "actions",
          title: "Actions",
          width: 63,
          align: "center",
          render: ({ resource, isGroup }) => !isGroup && menu(resource.id),
        },
      ];
  const proposal = (v: GanttProposedUpdate<Stay>) =>
    v.event.data && movedStay(v.event.data, v.resourceId ?? v.event.data.room, v.start, v.end);
  const atSlot = (slot: GanttSlotDraft) => {
    if (!slot.resourceId || !findRoom(slot.resourceId)) return;
    const from = isoDay(slot.start);
    start(
      null,
      "reserve",
      slot.resourceId,
      from,
      Math.max(1, nights({ start: from, end: isoDay(slot.end) })),
    );
  };
  const allClosed = folded.length === floors.length;
  return (
    <Frame dense role="region" aria-label="Room Board" className="min-w-0">
      <FrameHeader className="flex-row items-center justify-between gap-2 px-4 py-2">
        <div className="min-w-0 leading-tight">
          <h2 className="font-semibold">Room Board</h2>
          <p className="truncate text-xs text-muted-foreground">
            14 rooms on 3 floors, drag a stay to move it
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            size={compact ? "icon-sm" : "sm"}
            variant="outline"
            aria-label="Block Room"
            onClick={(e) => start(e.currentTarget, "block")}
          >
            <Ban />
            {!compact && "Block Room"}
          </Button>
          <Button
            size={compact ? "icon-sm" : "sm"}
            aria-label="Reserve Room"
            onClick={(e) => start(e.currentTarget, "reserve")}
          >
            <Plus />
            {!compact && "Reserve Room"}
          </Button>
          <MetricMenu
            label="Board options"
            triggerIcon={Ellipsis}
            triggerVariant="outline"
            items={[
              {
                name: allClosed ? "Expand All Floors" : "Collapse All Floors",
                run: () => setFolded(allClosed ? [] : floors),
              },
              {
                name: "Departed Stays",
                separator: true,
                icon: departed ? Check : undefined,
                run: () => setDeparted(!departed),
              },
              {
                name: "Maintenance Blocks",
                icon: maintenance ? Check : undefined,
                run: () => setMaintenance(!maintenance),
              },
            ]}
          />
        </div>
      </FrameHeader>
      <FramePanel className="mx-0! min-w-0 border-x-0 p-0">
        <Gantt<Stay>
          className="h-[34rem] min-w-0"
          resources={resources}
          events={events}
          date={date}
          scale={scale}
          i18n={config}
          weekStartsOn={0}
          initialCenter="anchor"
          scheduleMode="multiple"
          nowIndicator={false}
          offDays
          zoomControl
          wheelZoom={false}
          infiniteScroll={false}
          barLabel="inside"
          parentScheduling={false}
          summaryBars
          rowCheckboxes={false}
          timelineLines="both"
          rowAlign="center"
          scrollbars="native"
          treePanel={
            compact
              ? { width: 132, nameColumnWidth: 132, minWidth: 116, resizable: false }
              : { width: 489, nameColumnWidth: 200, minWidth: 220, maxWidth: 580 }
          }
          columns={columns}
          collapsedGroups={folded}
          onCollapsedGroupsChange={setFolded}
          metrics={{
            minRowHeight: 2.5,
            laneHeight: 1.75,
            minTimelineWidth: 105,
            unitWidths: { week: compact ? 6.5 : 5.5, month: 2.625 },
          }}
          onDateChange={(v) => changeDay(isoDay(v))}
          onScaleChange={(v) => setScale(v === "month" ? "month" : "week")}
          renderResourceLabel={({ resource, isGroup }) => {
            if (isGroup)
              return (
                <span className="truncate font-semibold">
                  {resource.title}
                  {!compact && (
                    <span className="ms-2 text-muted-foreground">
                      {resource.children?.length} rooms
                    </span>
                  )}
                </span>
              );
            const r = findRoom(resource.id)!;
            return (
              <span className="flex min-w-0 flex-1 items-center gap-2">
                <Badge size="sm" variant="outline" className="shrink-0">
                  {r.id}
                </Badge>
                {compact ? (
                  menu(r.id)
                ) : (
                  <span className="min-w-0 truncate font-medium">
                    {r.type}
                    <span className="block text-muted-foreground">{r.beds}</span>
                  </span>
                )}
              </span>
            );
          }}
          renderEvent={({ occurrence }) => {
            const s = occurrence.event.data!;
            const Channel =
              s.channel === "Agency"
                ? Globe
                : s.channel === "Corporate"
                  ? Building2
                  : s.channel === "Direct"
                    ? Link
                    : null;
            return (
              <span className="flex min-w-0 flex-1 items-center gap-1">
                {Channel && <Channel className="hidden size-3 shrink-0 @[7rem]:block" />}
                <span className="min-w-0 flex-1 truncate font-medium" data-stay={s.id}>
                  {s.name}
                </span>
                {s.vip && <Star className="hidden size-3 shrink-0 @[9rem]:block" />}
                {nights(s) > 1 && (
                  <span className="hidden text-[10px] opacity-80 @[7rem]:inline">{nights(s)}n</span>
                )}
              </span>
            );
          }}
          renderEventMenu={({ occurrence }) => {
            const stay = occurrence.event.data!;
            return (
              <>
                <ContextMenuItem onSelect={() => view(stay, null)}>View Stay</ContextMenuItem>
                {editable(stay) && (
                  <ContextMenuItem onSelect={() => view(stay, null, "edit")}>
                    Edit Stay
                  </ContextMenuItem>
                )}
              </>
            );
          }}
          onEventClick={(occurrence, e) =>
            view(occurrence.event.data!, e.currentTarget as HTMLElement)
          }
          defaultInteractions={{ drag: true, resize: true, selectSlot: true }}
          dragCreate
          canSelectSlot={(s) => !!findRoom(s.resourceId ?? "")}
          onSelectSlot={atSlot}
          onSlotClick={(slot, e) => {
            if (slot.resourceId && findRoom(slot.resourceId))
              start(e.currentTarget as HTMLElement, "reserve", slot.resourceId, isoDay(slot.date));
          }}
          canDropEvent={(v) => {
            const next = proposal(v);
            return !!next && editable(next) && !stayIssue(rows, next);
          }}
          onEventUpdate={(v) => {
            const next = proposal(v);
            if (!next || !editable(next) || stayIssue(rows, next)) return false;
            move(next);
            return true;
          }}
          renderNoResources={() => <p className="p-4 text-sm">No rooms match these filters.</p>}
          onKeyDown={(e) => {
            if (
              !e.altKey ||
              !["ArrowLeft", "ArrowRight"].includes(e.key) ||
              !(e.target instanceof HTMLElement)
            )
              return;
            const stayId = e.target
              .closest('[data-slot="gantt-bar"]')
              ?.querySelector("[data-stay]")
              ?.getAttribute("data-stay");
            const s = rows.find((row) => row.id === stayId);
            if (!s || !editable(s)) return;
            e.preventDefault();
            const delta = e.key === "ArrowRight" ? 1 : -1;
            move({
              ...s,
              start: e.shiftKey ? s.start : shift(s.start, delta),
              end: shift(s.end, delta),
            });
          }}
        >
          <GanttNav className="flex-wrap gap-2 px-3 py-2">
            <Button size="sm" variant="outline" onClick={() => changeDay(today)}>
              Today
            </Button>
            <GanttScaleSwitcher scales={["week", "month"]} />
            <div className="flex gap-1">
              <GanttNavPrev />
              <GanttNavNext />
            </div>
            <GanttTitle className="max-sm:basis-full" />
            <div className="w-full min-w-0 sm:ms-auto sm:w-52">
              <GridSearch
                label="Search rooms and guests"
                placeholder="Room or guest"
                value={search}
                onChange={setSearch}
              />
            </div>
            <Filters
              fields={selectors}
              query={query}
              onQueryChange={setQuery}
              showClear
              className="min-w-0 max-w-full [&_[role=toolbar]]:min-w-0 [&_[role=toolbar]]:max-w-full [&_[data-slot=filter-chip]]:max-w-full [&_[data-slot=filter-chip]_button]:truncate"
              trigger={
                <Button size={compact ? "icon-sm" : "sm"} variant="outline" aria-label="Filters">
                  <Filter />
                  {!compact && "Filters"}
                </Button>
              }
            />
            <BoardDay day={day} onChange={changeDay} />
          </GanttNav>
          <GanttView />
        </Gantt>
      </FramePanel>
      <FrameFooter className="flex-row flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 text-xs text-muted-foreground">
        {legends.map((label) => (
          <span key={label} className="flex items-center gap-1.5">
            <span style={{ backgroundColor: colors[label] }} className="size-1.5 rounded-full" />
            {label}
          </span>
        ))}
        <span className="ms-auto hidden sm:inline">
          Drag across empty nights to reserve them
          <span className="sr-only">. Alt + arrows move a stay. Add Shift to resize.</span>
        </span>
      </FrameFooter>
    </Frame>
  );
}
