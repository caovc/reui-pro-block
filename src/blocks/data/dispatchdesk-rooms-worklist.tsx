// Free ReUI c-data-grid-1/7, with the existing prospect grid's density,
// movable/resizable columns and visibility controls. MIT © Keenthemes.
import {
  Check,
  Ellipsis,
  Pin,
  SlidersHorizontal,
  UserRoundPlus,
  Columns3,
  KeyRound,
  LogOut,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameHeader, FramePanel } from "@/components/reui/frame";
import { DataGridColumnVisibility } from "@/components/reui/data-grid/data-grid-column-visibility";
import { DataGrid } from "@/components/reui/data-grid/data-grid";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { MetricMenu } from "../application/metrics-gauge-menu";
import { NativeTable, NativePager } from "./grid-base-engine";
import { domainTextMatches, type DomainColumn, type DomainTable } from "./grid-advanced-model-grid";
import { DotBadge, GridSearch, Choice } from "./grid-advanced-shared";
import { initialRule, useLedger } from "./ops-ledger";
import {
  dayText,
  bill,
  balance,
  euros,
  figures,
  findRoom,
  nights,
  nightsText,
  worklists,
  type Worklist,
  type Stay,
} from "./dispatchdesk-rooms-model";
import type { RoomDesk } from "./dispatchdesk-rooms-gantt";

const defaults = {
  density: "Compact",
  lines: false,
  stripes: false,
  resizable: false,
  movable: true,
};
function Appearance({
  table,
  value,
  change,
}: {
  table: DomainTable<Stay>;
  value: typeof defaults;
  change: (v: typeof defaults) => void;
}) {
  const option = (key: "lines" | "stripes" | "resizable" | "movable", label: string) => (
    <label className="flex items-center justify-between gap-2">
      {label}
      <Switch
        size="sm"
        checked={value[key]}
        onCheckedChange={(checked) => change({ ...value, [key]: checked })}
      />
    </label>
  );
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size="sm" variant="outline" aria-label="Settings">
          <SlidersHorizontal />
          <span className="hidden sm:inline">Settings</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="reui-reference grid w-64 gap-3 text-sm">
        <h3 className="font-medium">Appearance</h3>
        <div className="flex items-center justify-between gap-1">
          Density
          <Choice
            label="Density"
            value={value.density}
            onChange={(density) => change({ ...value, density })}
            options={["Compact", "Comfortable", "Spacious"]}
          />
        </div>
        {option("lines", "Column lines")}
        {option("stripes", "Row stripes")}
        <h3 className="border-t pt-3 font-medium">Columns</h3>
        {option("resizable", "Resizable columns")}
        {option("movable", "Movable columns")}
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            table.resetColumnOrder();
            table.resetColumnSizing();
            table.resetColumnVisibility();
            table.resetColumnPinning();
            change(defaults);
          }}
        >
          Reset Columns
        </Button>
      </PopoverContent>
    </Popover>
  );
}

function Pair({ first, second }: { first: ReactNode; second: ReactNode }) {
  return (
    <div className="min-w-0 space-y-0.5">
      <div className="truncate font-medium">{first}</div>
      <div className="truncate text-xs text-muted-foreground">{second}</div>
    </div>
  );
}

export function RoomWorklist({ desk }: { desk: RoomDesk }) {
  const { day, rows, view, start } = desk;
  const [tab, setTab] = useState<Worklist>("Arrivals");
  const [search, setSearch] = useState("");
  const [pinVip, setPinVip] = useState(true);
  const [pins, setPins] = useState<Record<string, boolean>>({});
  const [hide, setHide] = useState(false);
  const [style, setStyle] = useState(defaults);
  const { groups } = figures(rows, day);
  const isPinned = (s: Stay) => pins[s.id] ?? (s.vip && pinVip);
  const pending = (s: Stay) =>
    tab === "Arrivals"
      ? s.status === "Confirmed"
      : tab === "Stayovers"
        ? s.status !== "Checked out"
        : s.status === "Checked in";
  const members = groups[tab].filter((s) => !hide || pending(s));
  const pinned = members.filter(isPinned);
  const visible = members
    .filter((s) => domainTextMatches([s.id, s.name, s.room], search))
    .sort((a, b) => Number(isPinned(b)) - Number(isPinned(a)));
  const columns: DomainColumn<Stay>[] = [
    {
      id: "guest",
      header: "Guest",
      enableHiding: false,
      accessorKey: "name",
      size: 203,
      cell: ({ row: { original: s } }) => (
        <button
          className="flex w-full min-w-0 items-center gap-2 text-start"
          aria-label={"View stay for " + s.name}
          onClick={(e) => view(s, e.currentTarget)}
        >
          <Avatar className="size-8">
            <AvatarFallback className="text-xs">
              {s.name
                .split(/\s+/)
                .map((part) => part[0])
                .slice(0, 2)
                .join("")}
            </AvatarFallback>
          </Avatar>
          <Pair
            first={
              <span className="flex min-w-0 items-center gap-1">
                <span className="truncate">{s.name}</span>
                {s.vip && (
                  <Badge variant="secondary" size="sm">
                    VIP
                  </Badge>
                )}
                {isPinned(s) && <Pin className="size-3 shrink-0" aria-label="Pinned to top" />}
              </span>
            }
            second={s.country}
          />
        </button>
      ),
    },
    {
      accessorKey: "room",
      header: "Room",
      size: 194,
      cell: ({ row: { original: s } }) => {
        const r = findRoom(s.room)!;
        return (
          <Pair
            first={
              <span className="flex items-center gap-2">
                <Badge size="sm" variant="outline">
                  {r.id}
                </Badge>
                {r.type}
              </span>
            }
            second={r.floor + " · " + r.beds}
          />
        );
      },
    },
    {
      id: "stay",
      header: "Stay",
      accessorKey: "start",
      size: 157,
      cell: ({ row: { original: s } }) => (
        <Pair
          first={dayText(s.start, "d MMM") + " – " + dayText(s.end, "d MMM")}
          second={
            nightsText(nights(s)) +
            " · " +
            (s.adults + s.children) +
            (s.adults + s.children === 1 ? " guest" : " guests")
          }
        />
      ),
    },
    {
      accessorKey: "channel",
      header: "Channel",
      size: 143,
      cell: ({ row: { original: s } }) => <Pair first={s.channel} second={s.plan} />,
    },
    {
      id: "folio",
      header: "Folio",
      accessorFn: bill,
      size: 116,
      cell: ({ row: { original: s } }) => (
        <Pair
          first={euros(bill(s))}
          second={
            <span
              className={balance(s) === 0 ? "text-emerald-600 dark:text-emerald-400" : undefined}
            >
              {balance(s) === 0
                ? "Paid"
                : balance(s) > 0
                  ? "Due " + euros(balance(s))
                  : "Credit " + euros(-balance(s))}
            </span>
          }
        />
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      size: 122,
      cell: ({ row: { original: s } }) => (
        <DotBadge
          tone={s.status === "Checked in" ? "good" : s.status === "Confirmed" ? "violet" : "muted"}
        >
          {s.status}
        </DotBadge>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      size: 150,
      enableSorting: false,
      enableHiding: false,
      cell: ({ row: { original: s } }) => (
        <div className="flex items-center justify-end gap-1">
          {tab !== "Stayovers" && pending(s) && (
            <Button
              variant="outline"
              size="sm"
              onClick={(e) =>
                view(s, e.currentTarget, tab === "Arrivals" ? "Check In" : "Check Out")
              }
            >
              {tab === "Arrivals" ? (
                <>
                  <KeyRound />
                  Check In
                </>
              ) : (
                <>
                  <LogOut />
                  Check Out
                </>
              )}
            </Button>
          )}
          <MetricMenu
            label={"Actions for " + s.name}
            heading={s.name}
            triggerIcon={Ellipsis}
            items={[
              { name: "View Stay", dialog: true, run: (el) => view(s, el) },
              {
                name: "Edit Stay",
                dialog: true,
                disabled: s.status === "Checked out",
                run: (el) => view(s, el, "edit"),
              },
              {
                name: isPinned(s) ? "Unpin Row" : "Pin Row",
                run: () => {
                  setPins({ ...pins, [s.id]: !isPinned(s) });
                  ledger.table.resetSorting();
                  ledger.resetPage();
                },
              },
              ...(s.status === "Confirmed"
                ? [
                    {
                      name: "Cancel Stay",
                      destructive: true,
                      dialog: true,
                      run: (el: HTMLElement | null) => view(s, el, "Cancel Stay"),
                    },
                  ]
                : []),
            ]}
          />
        </div>
      ),
    },
  ];
  const ledger = useLedger({
    records: visible,
    columns,
    pageSize: 10,
    order: [],
    initial: initialRule("name"),
    fields: (s) => ({ name: s.name }),
  });
  return (
    <Frame dense className="min-w-0" role="region" aria-label="Guest Worklist">
      <FrameHeader className="flex-row flex-wrap items-center justify-between gap-x-2 gap-y-2 px-4 py-2">
        <div className="min-w-0 flex-1 leading-tight">
          <h2 className="font-semibold">Guest Worklist</h2>
          <p className="truncate text-xs text-muted-foreground">
            {groups[tab].length} {tab.toLowerCase()} on {dayText(day)}, {pinned.length} pinned
          </p>
        </div>
        <ToggleGroup
          type="single"
          size="sm"
          spacing={0}
          variant="outline"
          className="order-last grid w-full max-w-full grid-cols-3 lg:order-none lg:flex lg:w-fit"
          aria-label="Worklist"
          value={tab}
          onValueChange={(v) => {
            if (v) {
              setTab(v as Worklist);
              setSearch("");
              ledger.resetPage();
            }
          }}
        >
          {worklists.map((name) => (
            <ToggleGroupItem
              key={name}
              className="min-w-0 px-1 text-xs sm:px-3 sm:text-sm"
              aria-label={name + " " + groups[name].length}
              value={name}
            >
              {name}
              <span className="hidden rounded-full border bg-background px-1 text-xs lg:inline">
                {groups[name].length}
              </span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Button
          variant="outline"
          size="sm"
          aria-label="Walk-in"
          onClick={(e) => start(e.currentTarget, "walk")}
        >
          <UserRoundPlus />
          <span className="hidden sm:inline">Walk-in</span>
        </Button>
        <MetricMenu
          label="Worklist options"
          heading="List"
          triggerVariant="outline"
          triggerIcon={Ellipsis}
          items={[
            {
              name: "Pin VIP Guests",
              icon: pinVip ? Check : undefined,
              run: () => {
                setPinVip(!pinVip);
                setPins({});
                ledger.table.resetSorting();
                ledger.resetPage();
              },
            },
            {
              name: "Hide Completed",
              icon: hide ? Check : undefined,
              run: () => {
                setHide(!hide);
                ledger.resetPage();
              },
            },
            {
              name: "Reset Pins",
              run: () => {
                setPins({});
                setPinVip(true);
                ledger.table.resetSorting();
                ledger.resetPage();
              },
            },
          ]}
        />
      </FrameHeader>
      <FramePanel className="mx-0! min-w-0 border-x-0 p-0">
        <DataGrid
          table={ledger.table}
          recordCount={visible.length}
          tableLayout={{
            width: "fixed",
            rowBorder: true,
            headerBorder: true,
            dense: style.density === "Compact",
            cellBorder: style.lines,
            stripped: style.stripes,
            columnsResizable: style.resizable,
            columnsPinnable: true,
            columnsMovable: style.movable,
            columnsVisibility: true,
          }}
          tableClassNames={{
            base: "text-sm [&_th]:px-2.5 [&_td]:px-2.5",
            headerRow: "h-9",
            bodyRow:
              style.density === "Compact"
                ? "h-13"
                : style.density === "Comfortable"
                  ? "h-16"
                  : "h-20",
          }}
          emptyMessage={"No " + tab.toLowerCase() + " match this list."}
        >
          <div className="flex min-w-0 items-center gap-2 px-3 py-2">
            <div className="me-auto min-w-0 flex-1 sm:max-w-64">
              <GridSearch
                label={"Search " + tab.toLowerCase()}
                placeholder="Guest, room or reference"
                value={search}
                onChange={(v) => {
                  setSearch(v);
                  ledger.resetPage();
                }}
              />
            </div>
            <DataGridColumnVisibility
              table={ledger.table}
              trigger={
                <Button variant="outline" size="sm" aria-label="Columns">
                  <Columns3 />
                  <span className="hidden sm:inline">Columns</span>
                </Button>
              }
            />
            <Appearance table={ledger.table} value={style} change={setStyle} />
          </div>
          <NativeTable />
          <NativePager />
        </DataGrid>
      </FramePanel>
    </Frame>
  );
}
