import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  NumberField,
  NumberFieldGroup,
  NumberFieldInput,
  NumberFieldDecrement,
  NumberFieldIncrement,
} from "@/components/reui/number-field";
import { golfTime, type GolfBook, type GolfTeeTime } from "./golf-robot-fleet-model";
import {
  addGolfTeePlayer,
  bookGolfTeeTime,
  golfClubToday,
  golfClubDay,
  golfMemberId,
  readGolfClubMembers,
} from "./golf-robot-fleet-club-model";
import type { GolfClubPageProps } from "./golf-robot-fleet-club";

export interface GolfTeeDialogState {
  time: GolfTeeTime;
  date: string;
  booking: boolean;
}

function ChoiceGroup({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <RadioGroup
        aria-label={label}
        value={value}
        onValueChange={onChange}
        orientation="horizontal"
        className="golf-club-choices"
      >
        {options.map((option) => (
          <Label key={option}>
            <RadioGroupItem value={option} className="sr-only" />
            {option}
          </Label>
        ))}
      </RadioGroup>
    </Field>
  );
}

function TeePlayerForm({
  state,
  book,
  onChange,
  close,
}: {
  state: GolfTeeDialogState;
  book: GolfBook;
  onChange: GolfClubPageProps["onChange"];
  close: () => void;
}) {
  const [kind, setKind] = useState("Member");
  const [member, setMember] = useState("");
  const [name, setName] = useState("");
  const [handicap, setHandicap] = useState<number | null>(18);
  const [players, setPlayers] = useState("4");
  const [holes, setHoles] = useState("18");
  const [caddies, setCaddies] = useState("0");
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const result = state.booking
        ? bookGolfTeeTime(
            book,
            state.time.id,
            {
              member,
              players: Number(players),
              holes: holes === "9" ? 9 : 18,
              caddies: Number(caddies),
            },
            state.date,
          )
        : addGolfTeePlayer(
            book,
            state.time.id,
            {
              id: `golf-player-${crypto.randomUUID()}`,
              name: kind === "Member" ? member : name,
              memberId: kind === "Member" ? golfMemberId(member, book) : null,
              handicap:
                kind === "Member"
                  ? (readGolfClubMembers(book).find((row) => row.name === member)?.handicap ?? null)
                  : (handicap ?? NaN),
            },
            state.date,
          );
      onChange(result.book, result.notice);
      close();
    } catch (error) {
      setError(error instanceof Error ? error.message : "The group could not be updated.");
    }
  }
  return (
    <form onSubmit={submit} noValidate>
      <FieldGroup>
        {!state.booking && (
          <ChoiceGroup
            label="Player"
            value={kind}
            options={["Member", "Guest"]}
            onChange={setKind}
          />
        )}
        {kind === "Member" || state.booking ? (
          <Field>
            <FieldLabel htmlFor="golf-tee-member">
              {state.booking ? "Booked by" : "Member"}
            </FieldLabel>
            <Select value={member} onValueChange={setMember}>
              <SelectTrigger id="golf-tee-member" className="w-full">
                <SelectValue placeholder="Choose a member" />
              </SelectTrigger>
              <SelectContent className="golf-popup">
                {readGolfClubMembers(book).map((member) => (
                  <SelectItem key={member.id} value={member.name}>
                    {member.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        ) : (
          <>
            <Field>
              <FieldLabel htmlFor="golf-tee-guest">Guest name</FieldLabel>
              <Input
                id="golf-tee-guest"
                placeholder="First and last name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={100}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="golf-tee-handicap">Handicap</FieldLabel>
              <NumberField
                id="golf-tee-handicap"
                min={-10}
                max={54}
                step={0.1}
                value={handicap}
                onValueChange={setHandicap}
              >
                <NumberFieldGroup>
                  <NumberFieldDecrement aria-label="Decrease handicap" />
                  <NumberFieldInput aria-label="Handicap" />
                  <NumberFieldIncrement aria-label="Increase handicap" />
                </NumberFieldGroup>
              </NumberField>
            </Field>
          </>
        )}
        {state.booking && (
          <>
            <ChoiceGroup
              label="Players"
              value={players}
              options={["1", "2", "3", "4"]}
              onChange={setPlayers}
            />
            <ChoiceGroup label="Holes" value={holes} options={["18", "9"]} onChange={setHoles} />
            <ChoiceGroup
              label="Follow caddies"
              value={caddies}
              options={["0", "1", "2", "4"]}
              onChange={setCaddies}
            />
          </>
        )}
        {error && <FieldError role="alert">{error}</FieldError>}
      </FieldGroup>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={close}>
          Cancel
        </Button>
        <Button
          type="submit"
          className="golf-accent"
          disabled={kind === "Member" || state.booking ? !member : !name.trim()}
        >
          {state.booking ? "Book tee time" : "Add player"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function GolfTeePlayerDialog({
  state,
  book,
  onChange,
  onClose,
  returnFocus,
}: {
  state: GolfTeeDialogState | null;
  book: GolfBook;
  onChange: GolfClubPageProps["onChange"];
  onClose: () => void;
  returnFocus: () => HTMLElement | null;
}) {
  const dateLabel =
    !state || state.date === golfClubToday
      ? ""
      : state.date === golfClubDay(1)
        ? " tomorrow"
        : ` on ${new Date(`${state.date}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}`;
  return (
    <Dialog
      open={Boolean(state)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="golf-popup golf-club-dialog"
        onCloseAutoFocus={(event) => {
          const target = returnFocus();
          if (target?.isConnected) {
            event.preventDefault();
            target.focus({ preventScroll: true });
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {state?.booking ? "Book" : "Add a player at"} {state ? golfTime(state.time.minute) : ""}
            {dateLabel}
          </DialogTitle>
          <DialogDescription className={state?.booking ? "" : "sr-only"}>
            {state?.booking
              ? "The member who books leads the group; the others are named at check-in."
              : "Choose a member or name a guest for this group."}
          </DialogDescription>
        </DialogHeader>
        {state && (
          <TeePlayerForm
            key={`${state.date}-${state.time.id}`}
            state={state}
            book={book}
            onChange={onChange}
            close={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
