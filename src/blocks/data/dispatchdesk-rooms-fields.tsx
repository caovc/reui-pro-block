// The free ReUI DateSelector and c-number-field-1 supply date parsing,
// typed input, stepping and locale formatting. MIT © Keenthemes.
import { CalendarDays } from "lucide-react";
import { useMemo, useState } from "react";
import {
  DateSelector,
  type DateSelectorValue,
} from "@/templates/business/surge-free/date-selector";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
  NumberFieldScrubArea,
} from "@/components/reui/number-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxList,
  ComboboxItem,
  ComboboxEmpty,
} from "@/components/ui/combobox";
import { DispatchFrame } from "./dispatchdesk-sheet";
import { RecordSheet } from "./ops-record";
import { Choice } from "./grid-advanced-shared";
import {
  bill,
  channels,
  conflict,
  dateOf,
  dayText,
  euros,
  isoDay,
  nights,
  nightsText,
  planPrice,
  plans,
  rooms,
  shift,
  stayIssue,
  type Stay,
} from "./dispatchdesk-rooms-model";

function DateControl({
  day,
  onSelect,
  label,
}: {
  day: string;
  onSelect: (next: string) => void;
  label: string;
}) {
  const value = useMemo<DateSelectorValue>(
    () => ({ period: "day", operator: "is", startDate: dateOf(day) }),
    [day],
  );
  const [draft, setDraft] = useState(value);
  const target = draft.period === "day" && draft.startDate ? isoDay(draft.startDate) : null;
  return (
    <>
      <DateSelector
        label={label}
        className="max-w-full"
        presetMode="is"
        inputHint="MM/DD/YYYY"
        value={draft}
        allowRange={false}
        showTwoMonths={false}
        maxYear={2036}
        periodTypes={["day"]}
        onChange={setDraft}
      />
      <Button
        size="sm"
        className="w-full"
        disabled={!target}
        onClick={() => target && onSelect(target)}
      >
        Use {target ? dayText(target) : "date"}
      </Button>
    </>
  );
}

export function BoardDay({
  day,
  label = "Board date",
  onChange,
}: {
  day: string;
  label?: string;
  onChange: (next: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={label === "Board date" ? label + ", " + dayText(day) : label}
        >
          <CalendarDays />
          <span className={label === "Board date" ? "sr-only sm:not-sr-only" : undefined}>
            {dayText(day)}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="reui-reference w-[min(19rem,calc(100vw-1rem))] space-y-2 p-2"
      >
        <DateControl
          label={label}
          day={day}
          onSelect={(v) => {
            onChange(v);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

function DeskNumber({
  value,
  onChange,
  label,
  min,
  max,
  currency,
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
  min: number;
  max: number;
  currency?: boolean;
}) {
  return (
    <NumberField
      className="min-w-0"
      value={value}
      min={min}
      max={max}
      onValueChange={(n) => onChange(n ?? min)}
      format={
        currency
          ? { style: "currency", currency: "EUR", maximumFractionDigits: 0 }
          : { maximumFractionDigits: 0 }
      }
    >
      <NumberFieldScrubArea label={label} />
      <NumberFieldGroup className="w-full min-w-0">
        <NumberFieldDecrement aria-label={"Decrease " + label} />
        <NumberFieldInput aria-label={label} />
        <NumberFieldIncrement aria-label={"Increase " + label} />
      </NumberFieldGroup>
    </NumberField>
  );
}

export function StayEditor({
  initial,
  rows,
  anchor,
  close,
  save,
}: {
  initial: Stay;
  rows: Stay[];
  anchor: HTMLElement | null;
  close: () => void;
  save: (s: Stay) => void;
}) {
  const editing = rows.some((s) => s.id === initial.id);
  const block = initial.status === "Maintenance block";
  const [draft, setDraft] = useState(initial);
  const [newGuest, setNewGuest] = useState(editing || initial.channel === "Walk-in");
  const [manual, setManual] = useState(editing);
  const [attempt, setAttempt] = useState(false);
  const issue = stayIssue(rows, draft);
  const profiles = rows.filter((s) => s.status !== "Maintenance block");
  const names = [...new Set(profiles.map((s) => s.name))];
  const change = (v: Partial<Stay>) => setDraft({ ...draft, ...v });
  const roomField = (
    <div className="grid gap-2">
      <span>Room</span>
      <Select
        value={draft.room}
        onValueChange={(room) =>
          change({ room, price: block ? 0 : manual ? draft.price : planPrice(room, draft.plan) })
        }
      >
        <SelectTrigger aria-label="Room" className="w-full">
          <SelectValue placeholder="Pick a room" />
        </SelectTrigger>
        <SelectContent>
          {rooms.map((r) => {
            const taken = !!conflict(rows, { ...draft, room: r.id });
            return (
              <SelectItem value={r.id} key={r.id} disabled={taken}>
                {r.id} · {r.type}
                {taken ? " · Taken" : ""}
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground">
        Taken and blocked rooms are greyed out for these nights.
      </p>
    </div>
  );
  const timing = (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        {dayText(draft.start)} to {dayText(draft.end)}
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid flex-1 gap-2">
          {block ? "From" : "Arrival"}
          <BoardDay
            label={block ? "From" : "Arrival"}
            day={draft.start}
            onChange={(start) => change({ start, end: shift(start, nights(draft)) })}
          />
        </div>
        <div className="min-w-28 flex-1">
          <DeskNumber
            min={1}
            max={90}
            value={nights(draft)}
            label="Nights"
            onChange={(n) => change({ end: shift(draft.start, n) })}
          />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        {block ? "Back on sale" : "Leaves"} {dayText(draft.end)}
      </p>
    </div>
  );
  return (
    <RecordSheet
      title={
        editing
          ? block
            ? "Edit Block"
            : "Edit Stay"
          : block
            ? "Block Room"
            : draft.channel === "Walk-in"
              ? "Walk-in"
              : "Reserve Room"
      }
      description={
        block
          ? "Stop selling a room for specific nights."
          : initial.channel === "Walk-in" && !editing
            ? "Arrives today, " + dayText(initial.start)
            : "Holds the room the moment it saves."
      }
      returnTo={anchor}
      close={close}
      footer={
        <>
          {attempt && issue && (
            <p role="alert" className="w-full text-sm text-destructive">
              {issue}
            </p>
          )}
          <span className="me-auto text-xs">
            {nightsText(nights(draft))}
            {block ? " off sale" : ", " + euros(bill(draft))}
          </span>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              setAttempt(true);
              if (!issue) save(draft);
            }}
          >
            {editing ? "Save changes" : block ? "Block Room" : "Reserve"}
          </Button>
        </>
      }
    >
      {block ? (
        <>
          <DispatchFrame title="Room">{roomField}</DispatchFrame>
          <DispatchFrame title="Window">{timing}</DispatchFrame>
          <DispatchFrame title="Reason">
            <Input
              aria-label="Reason"
              placeholder="Window repair"
              maxLength={80}
              value={draft.name}
              onChange={(e) => change({ name: e.target.value })}
            />
          </DispatchFrame>
        </>
      ) : (
        <>
          <DispatchFrame
            title="Guest"
            actions={
              <ToggleGroup
                type="single"
                aria-label="Guest profile"
                size="sm"
                variant="outline"
                spacing={0}
                value={newGuest ? "New Guest" : "On File"}
                onValueChange={(v) => {
                  if (v) {
                    setNewGuest(v === "New Guest");
                    change({ name: "", country: "United Kingdom", email: "", vip: false });
                  }
                }}
              >
                <ToggleGroupItem value="On File" aria-label="On File">
                  On File
                </ToggleGroupItem>
                <ToggleGroupItem value="New Guest" aria-label="New Guest">
                  New Guest
                </ToggleGroupItem>
              </ToggleGroup>
            }
          >
            {newGuest ? (
              <div className="grid gap-3">
                <label className="grid gap-1.5">
                  Full Name
                  <Input
                    autoComplete="off"
                    placeholder="Example name"
                    maxLength={60}
                    value={draft.name}
                    onChange={(e) => change({ name: e.target.value })}
                  />
                </label>
                <label className="grid gap-1.5">
                  Email
                  <Input
                    autoComplete="off"
                    placeholder="guest@example.test"
                    type="email"
                    maxLength={99}
                    value={draft.email}
                    onChange={(e) => change({ email: e.target.value.trim() })}
                  />
                </label>
                <div className="grid gap-1.5">
                  Country
                  <Choice
                    label="Country"
                    options={Array.from(
                      new Set(["United Kingdom", ...profiles.map((s) => s.country)]),
                    ).sort()}
                    value={draft.country}
                    onChange={(country) => change({ country })}
                    className="w-full"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Use sample details only. This preview stays in your browser.
                </p>
              </div>
            ) : (
              <div className="grid min-w-0 gap-1.5">
                Profile
                <Combobox
                  items={names}
                  value={draft.name || null}
                  onValueChange={(v) => {
                    const profile = profiles.find((s) => s.name === v);
                    change({
                      name: profile?.name ?? "",
                      country: profile?.country ?? "United Kingdom",
                      email: profile?.email ?? "",
                      vip: profile?.vip ?? false,
                    });
                  }}
                >
                  <ComboboxInput aria-label="Profile" placeholder="Search guest profiles" />
                  <ComboboxContent>
                    <ComboboxEmpty>No matching guests</ComboboxEmpty>
                    <ComboboxList>
                      {(name: string) => (
                        <ComboboxItem key={name} value={name}>
                          {name}
                        </ComboboxItem>
                      )}
                    </ComboboxList>
                  </ComboboxContent>
                </Combobox>
              </div>
            )}
          </DispatchFrame>
          <DispatchFrame title="Stay">
            <div className="space-y-4">
              {timing}
              {roomField}
              <div className="grid grid-cols-2 gap-3">
                <DeskNumber
                  min={1}
                  max={4}
                  value={draft.adults}
                  label="Adults"
                  onChange={(adults) => change({ adults })}
                />
                <DeskNumber
                  min={0}
                  max={3}
                  value={draft.children}
                  label="Children"
                  onChange={(children) => change({ children })}
                />
              </div>
            </div>
          </DispatchFrame>
          <DispatchFrame title="Rate">
            <div className="grid gap-3">
              <p className="text-xs text-muted-foreground">
                {euros(draft.price)} a night, {euros(bill(draft))} in all
              </p>
              <div className="grid gap-1.5">
                Rate Plan
                <Choice
                  label="Rate Plan"
                  value={draft.plan}
                  options={plans}
                  onChange={(plan) => {
                    setManual(false);
                    change({ plan, price: planPrice(draft.room, plan) });
                  }}
                  className="w-full"
                />
              </div>
              <DeskNumber
                label="Nightly Rate"
                min={0}
                max={9999}
                value={draft.price}
                currency
                onChange={(price) => {
                  setManual(true);
                  change({ price });
                }}
              />
              {manual ? (
                <Button
                  variant="link"
                  className="justify-start px-0"
                  size="sm"
                  onClick={() => {
                    setManual(false);
                    change({ price: planPrice(draft.room, draft.plan) });
                  }}
                >
                  Use room rate
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground">Follows the room and plan</p>
              )}
              <div className="grid gap-1.5">
                Channel
                <Choice
                  label="Channel"
                  options={channels}
                  value={draft.channel}
                  onChange={(channel) => change({ channel })}
                  className="w-full"
                />
              </div>
            </div>
          </DispatchFrame>
          <DispatchFrame title="Desk Note">
            <label className="grid gap-2">
              Desk note
              <Textarea
                value={draft.note}
                maxLength={280}
                onChange={(e) => change({ note: e.target.value })}
              />
            </label>
            <p className="mt-1 text-end text-xs text-muted-foreground">
              {draft.note.length} of 280
            </p>
          </DispatchFrame>
        </>
      )}
    </RecordSheet>
  );
}
