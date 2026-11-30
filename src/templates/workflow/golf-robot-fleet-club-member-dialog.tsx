import { useState, type FormEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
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
  addGolfClubMember,
  golfMemberships,
  golfMoney,
  parseGolfPayment,
  removeGolfClubMember,
  updateGolfClubMember,
} from "./golf-robot-fleet-club-members-model";
import { recordGolfHousePayment, type GolfClubMember } from "./golf-robot-fleet-club-model";
import type { GolfClubPageProps } from "./golf-robot-fleet-club";

export type GolfMemberDialogState =
  | { type: "add" }
  | { type: "edit" | "payment" | "remove"; member: GolfClubMember };

function MemberForm({
  member,
  onChange,
  book,
  close,
}: Pick<GolfClubPageProps, "book" | "onChange"> & { member?: GolfClubMember; close: () => void }) {
  const [name, setName] = useState(member?.name ?? "");
  const [email, setEmail] = useState(member?.email ?? "");
  const [phone, setPhone] = useState(member?.phone ?? "");
  const [tier, setTier] = useState<string>(member?.tier ?? "");
  const [handicap, setHandicap] = useState(
    member?.handicap === null || !member ? "" : String(member.handicap),
  );
  const [locker, setLocker] = useState(member?.locker ?? "");
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const membership = golfMemberships.find((option) => option.name === tier);
    if (!membership) return setError("Choose a membership.");
    const draft = {
      name,
      email,
      phone,
      tier: membership.name,
      handicap: handicap.trim() ? Number(handicap) : null,
      locker,
    };
    try {
      const result = member
        ? updateGolfClubMember(book, member.id, draft)
        : addGolfClubMember(book, draft, `golf-member-${crypto.randomUUID()}`);
      onChange(result.book, result.notice);
      close();
    } catch (error) {
      setError(error instanceof Error ? error.message : "The member could not be saved.");
    }
  }
  return (
    <form onSubmit={submit} noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="golf-member-name">Name</FieldLabel>
          <Input
            id="golf-member-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Morgan Ash"
            maxLength={100}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="golf-member-email">Email</FieldLabel>
          <Input
            id="golf-member-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="morgan@juniper.test"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="golf-member-phone">Phone</FieldLabel>
          <Input
            id="golf-member-phone"
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="(202) 555-0180"
            maxLength={40}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="golf-member-membership">Membership</FieldLabel>
          <Select value={tier} onValueChange={setTier}>
            <SelectTrigger id="golf-member-membership" className="w-full">
              <SelectValue placeholder="Choose a membership" />
            </SelectTrigger>
            <SelectContent className="golf-popup">
              {golfMemberships.map((option) => (
                <SelectItem key={option.name} value={option.name}>
                  {option.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="golf-member-index">Handicap index</FieldLabel>
          <Input
            id="golf-member-index"
            inputMode="decimal"
            value={handicap}
            onChange={(event) => setHandicap(event.target.value)}
            placeholder="18.4"
          />
          <FieldDescription>Leave it blank for a new golfer.</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="golf-member-locker">Locker</FieldLabel>
          <Input
            id="golf-member-locker"
            value={locker}
            onChange={(event) => setLocker(event.target.value)}
            placeholder="C028"
            maxLength={16}
          />
          <FieldDescription>Leave it blank if they rent none.</FieldDescription>
        </Field>
        {error && <FieldError role="alert">{error}</FieldError>}
      </FieldGroup>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={close}>
          Cancel
        </Button>
        <Button type="submit" className="golf-accent" disabled={!name.trim() || !tier}>
          {member ? "Save changes" : "Add member"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function PaymentForm({
  member,
  book,
  onChange,
  close,
}: Pick<GolfClubPageProps, "book" | "onChange"> & { member: GolfClubMember; close: () => void }) {
  const [amount, setAmount] = useState(String(Math.max(0, member.balanceCents) / 100));
  const [paidBy, setPaidBy] = useState("Card on file");
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const cents = parseGolfPayment(amount);
      const next = recordGolfHousePayment(
        book,
        member.id,
        cents,
        `golf-payment-${crypto.randomUUID()}`,
        `${paidBy} payment`,
      );
      onChange(next, `${golfMoney(cents)} payment recorded for ${member.name}.`);
      close();
    } catch (error) {
      setError(error instanceof Error ? error.message : "The payment could not be recorded.");
    }
  }
  return (
    <form onSubmit={submit} noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="golf-payment-amount">Amount</FieldLabel>
          <div className="golf-member-amount">
            <Input
              id="golf-payment-amount"
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0"
            />
            <span>USD</span>
          </div>
        </Field>
        <Field>
          <FieldLabel>Paid by</FieldLabel>
          <RadioGroup
            value={paidBy}
            onValueChange={setPaidBy}
            orientation="horizontal"
            aria-label="Paid by"
            className="golf-club-choices"
          >
            {["Card on file", "Check", "Bank transfer"].map((method) => (
              <Label key={method}>
                <RadioGroupItem className="sr-only" value={method} />
                {method}
              </Label>
            ))}
          </RadioGroup>
        </Field>
        <p className="golf-club-muted">
          {!/^\d+(?:\.\d{1,2})?$/.test(amount.trim()) || Number(amount) <= 0
            ? "Enter a payment amount"
            : Number(amount) * 100 >= member.balanceCents
              ? "Settles the account"
              : `${golfMoney(Math.max(0, member.balanceCents - Math.round(Number(amount) * 100)))} would remain`}
        </p>
        {error && <FieldError role="alert">{error}</FieldError>}
      </FieldGroup>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={close}>
          Cancel
        </Button>
        <Button type="submit" className="golf-accent">
          Record payment
        </Button>
      </DialogFooter>
    </form>
  );
}

export function GolfMemberDialog({
  state,
  book,
  onChange,
  close,
  returnFocus,
}: Pick<GolfClubPageProps, "book" | "onChange"> & {
  state: GolfMemberDialogState | null;
  close: () => void;
  returnFocus: () => HTMLElement | null;
}) {
  const [removeError, setRemoveError] = useState("");
  const restore = (event: Event) => {
    const target = returnFocus();
    if (target?.isConnected) {
      event.preventDefault();
      target.focus({ preventScroll: true });
    }
  };
  const member = state && state.type !== "add" ? state.member : undefined;
  return (
    <>
      <Dialog
        open={Boolean(state && state.type !== "remove")}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <DialogContent
          className="golf-popup golf-club-dialog golf-member-dialog"
          onCloseAutoFocus={restore}
        >
          <DialogHeader>
            <DialogTitle>
              {state?.type === "edit"
                ? `Edit ${member?.name}`
                : state?.type === "payment"
                  ? "Record payment"
                  : "Add member"}
            </DialogTitle>
            <DialogDescription>
              {state?.type === "edit"
                ? "Update their details, membership, handicap index or locker."
                : state?.type === "payment"
                  ? `${member?.name} ${member && member.balanceCents > 0 ? `owes ${golfMoney(member.balanceCents)}` : "has no amount owing"} on their house account.`
                  : "They join active today, with a house account at $0."}
            </DialogDescription>
          </DialogHeader>
          {state?.type === "payment" ? (
            <PaymentForm
              key={state.member.id}
              member={state.member}
              book={book}
              onChange={onChange}
              close={close}
            />
          ) : state && state.type !== "remove" ? (
            <MemberForm
              key={state.type === "edit" ? state.member.id : "new"}
              member={state.type === "edit" ? state.member : undefined}
              book={book}
              onChange={onChange}
              close={close}
            />
          ) : null}
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={state?.type === "remove"}
        onOpenChange={(open) => {
          if (!open) {
            close();
            setRemoveError("");
          }
        }}
      >
        <AlertDialogContent className="golf-popup golf-club-dialog" onCloseAutoFocus={restore}>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {member?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Members with account balances or club activity stay in the roster. You can put them on
              hold instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {removeError && (
            <p role="alert" className="golf-club-error">
              {removeError}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Keep member</AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={() => {
                if (!member) return;
                try {
                  const next = removeGolfClubMember(book, member.id);
                  onChange(next.book, next.notice);
                  close();
                  setRemoveError("");
                } catch (error) {
                  setRemoveError(
                    error instanceof Error ? error.message : "The member could not be removed.",
                  );
                }
              }}
            >
              Remove member
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
