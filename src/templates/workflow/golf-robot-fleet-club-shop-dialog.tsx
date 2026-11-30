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
import { golfTime, type GolfBook } from "./golf-robot-fleet-model";
import { readGolfClubMembers } from "./golf-robot-fleet-club-model";
import { golfNowMinute } from "./golf-robot-fleet-seed";
import {
  shopMoney,
  completeGolfShopSale,
  receiveGolfShopStock,
  saveGolfShopProduct,
  checkOutGolfShopRental,
  bookGolfShopLesson,
  readGolfClubShop,
  golfShopCategories,
  golfShopEquipment,
  golfShopCoaches,
  golfShopToday,
  type GolfShopProduct,
} from "./golf-robot-fleet-club-shop-model";

const makeId = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;
export type GolfShopDialogState =
  | { kind: "sale" }
  | { kind: "receive"; product: GolfShopProduct }
  | { kind: "product"; product?: GolfShopProduct }
  | { kind: "rental"; equipmentId?: string }
  | { kind: "lesson"; date: string; coachId?: string; minute?: number };
export function ShopChoice({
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
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={onChange}
      orientation="horizontal"
      className="golf-club-choices golf-shop-choices"
    >
      {options.map((option) => (
        <Label key={option}>
          <RadioGroupItem value={option} className="sr-only" />
          {option}
        </Label>
      ))}
    </RadioGroup>
  );
}
export function ShopSelect({
  label,
  value,
  options,
  onChange,
  placeholder = "Choose an option",
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent className="golf-popup">
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
function ShopForm({
  title,
  description,
  children,
  footer,
  error,
  submit,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  footer: React.ReactNode;
  error: string;
  submit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form onSubmit={submit}>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className={description ? "" : "sr-only"}>
          {description ?? "Update the club's shared pro shop ledger."}
        </DialogDescription>
      </DialogHeader>
      <FieldGroup>
        {children}
        {error && <FieldError role="alert">{error}</FieldError>}
      </FieldGroup>
      <DialogFooter>{footer}</DialogFooter>
    </form>
  );
}
function SaleForm({ book, apply, close }: FormProps) {
  const shop = readGolfClubShop(book);
  const [customer, setCustomer] = useState("Member");
  const [payment, setPayment] = useState("House account");
  const [memberId, setMemberId] = useState("");
  const [guest, setGuest] = useState("");
  const [shelf, setShelf] = useState("Balls");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [id] = useState(() => makeId("shop-sale"));
  const items = shop.products.filter((product) => (cart[product.id] ?? 0) > 0);
  const total = items.reduce((sum, product) => sum + product.priceCents * cart[product.id], 0);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      apply(
        completeGolfShopSale(book, {
          id,
          memberId: customer === "Member" ? memberId : null,
          guest,
          payment: payment === "House account" ? "House account" : "Card",
          items: items.map((product) => ({ productId: product.id, quantity: cart[product.id] })),
        }),
        `Sale completed · ${shopMoney(total)}`,
      );
      close();
    } catch (cause) {
      setError((cause as Error).message);
    }
  };
  return (
    <ShopForm
      title="New sale"
      error={error}
      submit={submit}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            type="submit"
            className="golf-accent"
            disabled={!total || (customer === "Member" ? !memberId : !guest.trim())}
          >
            Complete sale
          </Button>
        </>
      }
    >
      <div className="golf-shop-form-two">
        <Field>
          <FieldLabel>Customer</FieldLabel>
          <ShopChoice
            label="Customer"
            value={customer}
            options={["Member", "Guest"]}
            onChange={(value) => {
              setCustomer(value);
              if (value === "Guest") setPayment("Card");
            }}
          />
        </Field>
        <Field>
          <FieldLabel>Payment</FieldLabel>
          <ShopChoice
            label="Payment"
            value={payment}
            options={customer === "Guest" ? ["Card"] : ["House account", "Card"]}
            onChange={setPayment}
          />
        </Field>
      </div>
      {customer === "Member" ? (
        <ShopSelect
          label="Member"
          value={memberId}
          onChange={setMemberId}
          placeholder="Choose a member at the club"
          options={readGolfClubMembers(book).map((member) => ({
            value: member.id,
            label: member.name,
          }))}
        />
      ) : (
        <Field>
          <FieldLabel htmlFor="shop-guest">Guest name</FieldLabel>
          <Input
            id="shop-guest"
            value={guest}
            onChange={(event) => setGuest(event.target.value)}
            required
          />
        </Field>
      )}
      <div className="golf-shop-shelf-heading">
        <span>Items</span>
        <ShopChoice
          label="Shelf"
          value={shelf}
          options={[...golfShopCategories]}
          onChange={setShelf}
        />
      </div>
      <ul className="golf-shop-sale-picker">
        {shop.products
          .filter((product) => product.category === shelf)
          .map((product) => (
            <li key={product.id}>
              <div>
                <strong>{product.name}</strong>
                <small>
                  {shopMoney(product.priceCents)},{" "}
                  {product.onHand ? `${product.onHand} on hand` : "sold out"}
                </small>
              </div>
              <NumberField
                aria-label={`Quantity of ${product.name}`}
                min={0}
                max={product.onHand}
                value={cart[product.id] ?? 0}
                onValueChange={(value) =>
                  setCart((current) => ({ ...current, [product.id]: value ?? 0 }))
                }
                size="sm"
              >
                <NumberFieldGroup>
                  <NumberFieldDecrement aria-label={`One fewer ${product.name}`} />
                  <NumberFieldInput aria-label={`Quantity of ${product.name}`} />
                  <NumberFieldIncrement aria-label={`One more ${product.name}`} />
                </NumberFieldGroup>
              </NumberField>
            </li>
          ))}
      </ul>
      <div className="golf-shop-cart">
        <p>In this sale</p>
        {items.length ? (
          <ul>
            {items.map((product) => (
              <li key={product.id}>
                <span>
                  {cart[product.id]} × {product.name}
                </span>
                <strong>{shopMoney(product.priceCents * cart[product.id])}</strong>
              </li>
            ))}
            <li>
              <strong>Total</strong>
              <strong>{shopMoney(total)}</strong>
            </li>
          </ul>
        ) : (
          <p className="golf-club-muted">Nothing yet. Add items from the shelves above.</p>
        )}
      </div>
    </ShopForm>
  );
}
interface FormProps {
  book: GolfBook;
  apply: (next: GolfBook, notice: string) => void;
  close: () => void;
}
function StockForm({
  book,
  state,
  apply,
  close,
}: FormProps & { state: Extract<GolfShopDialogState, { kind: "receive" | "product" }> }) {
  const product = state.product;
  const receiving = state.kind === "receive";
  const [name, setName] = useState(product?.name ?? "");
  const [category, setCategory] = useState<string>(product?.category ?? "Balls");
  const [supplier, setSupplier] = useState(product?.supplier ?? "Dunewood Sporting");
  const [price, setPrice] = useState(product ? String(product.priceCents / 100) : "");
  const [reorder, setReorder] = useState(String(product?.reorderAt ?? 6));
  const [units, setUnits] = useState(
    String(
      receiving ? Math.max(1, product!.reorderAt * 2 - product!.onHand) : (product?.onHand ?? 12),
    ),
  );
  const [id] = useState(() => makeId(receiving ? "shop-receipt" : "shop-product"));
  const [error, setError] = useState("");
  const title = receiving ? `Receive ${product!.name}` : product ? "Edit item" : "Add an item";
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const next = receiving
        ? receiveGolfShopStock(book, product!.id, Number(units), id)
        : saveGolfShopProduct(book, {
            id: product?.id ?? id,
            sku: product?.sku ?? `JD-${id.slice(-8).toUpperCase()}`,
            name,
            category: category as GolfShopProduct["category"],
            supplier,
            priceCents: Math.round(Number(price) * 100),
            reorderAt: Number(reorder),
            onHand: Number(units),
          });
      apply(
        next,
        receiving ? `${units} ${product!.name} received` : `${name} saved on the shelves`,
      );
      close();
    } catch (cause) {
      setError((cause as Error).message);
    }
  }
  return (
    <ShopForm
      title={title}
      description={receiving ? undefined : "It goes on the shelves and into the New sale list."}
      error={error}
      submit={submit}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" className="golf-accent" disabled={!receiving && !name.trim()}>
            {receiving ? "Receive" : product ? "Save item" : "Add item"}
          </Button>
        </>
      }
    >
      {!receiving && (
        <>
          <Field>
            <FieldLabel htmlFor="shop-item-name">Name</FieldLabel>
            <Input
              id="shop-item-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </Field>
          <ShopSelect
            label="Category"
            value={category}
            onChange={setCategory}
            options={golfShopCategories.map((value) => ({ value, label: value }))}
          />
          <ShopSelect
            label="Supplier"
            value={supplier}
            onChange={setSupplier}
            options={[
              ...new Set(readGolfClubShop(book).products.map((product) => product.supplier)),
            ].map((value) => ({ value, label: value }))}
          />
          <div className="golf-shop-form-two">
            <Field>
              <FieldLabel htmlFor="shop-price">Price ($)</FieldLabel>
              <Input
                id="shop-price"
                type="number"
                min="0.01"
                step="0.01"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="shop-reorder">Reorder at</FieldLabel>
              <Input
                id="shop-reorder"
                type="number"
                min="0"
                step="1"
                value={reorder}
                onChange={(event) => setReorder(event.target.value)}
                required
              />
            </Field>
          </div>
        </>
      )}
      <Field>
        <FieldLabel htmlFor="shop-stock-units">
          {receiving ? "Units delivered" : "On hand"}
        </FieldLabel>
        <Input
          id="shop-stock-units"
          type="number"
          min={receiving ? 1 : 0}
          step="1"
          value={units}
          onChange={(event) => setUnits(event.target.value)}
          required
        />
      </Field>
      {receiving && (
        <p className="golf-club-muted">
          From {product!.supplier}: {product!.onHand} on hand now,{" "}
          {product!.onHand + Number(units || 0)} after.
        </p>
      )}
    </ShopForm>
  );
}
function RentalForm({
  book,
  state,
  apply,
  close,
}: FormProps & { state: Extract<GolfShopDialogState, { kind: "rental" }> }) {
  const shop = readGolfClubShop(book);
  const [equipmentId, setEquipmentId] = useState(state.equipmentId ?? "");
  const [kind, setKind] = useState("On the tee sheet");
  const [memberId, setMemberId] = useState("");
  const [guest, setGuest] = useState("");
  const [due, setDue] = useState("18:00");
  const [error, setError] = useState("");
  const [id] = useState(() => makeId("shop-rental"));
  const members = readGolfClubMembers(book);
  const teeMembers = members.filter((member) =>
    book.teeTimes.some(
      (time) =>
        time.member === member.name &&
        time.players > 0 &&
        ["Booked", "Checked in", "On the tee"].includes(time.status),
    ),
  );
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const [hours, minutes] = due.split(":").map(Number);
      const next = checkOutGolfShopRental(book, {
        id,
        equipmentId,
        memberId: kind === "On the tee sheet" ? memberId : null,
        guest,
        payment: kind === "On the tee sheet" ? "House account" : "Card",
        due: hours * 60 + minutes,
      });
      apply(next, "Rental checked out");
      close();
    } catch (cause) {
      setError((cause as Error).message);
    }
  }
  return (
    <ShopForm
      title="Check out a rental"
      error={error}
      submit={submit}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            type="submit"
            className="golf-accent"
            disabled={!equipmentId || (kind === "On the tee sheet" ? !memberId : !guest.trim())}
          >
            Check out
          </Button>
        </>
      }
    >
      <ShopSelect
        label="Rental"
        value={equipmentId}
        onChange={setEquipmentId}
        placeholder="Choose a unit in the shop"
        options={golfShopEquipment
          .filter(
            (equipment) =>
              !shop.rentals.some(
                (rental) => rental.equipmentId === equipment.id && rental.returnedAt === null,
              ),
          )
          .map((equipment) => ({
            value: equipment.id,
            label: `${equipment.label} · ${shopMoney(equipment.priceCents)}`,
          }))}
      />
      <Field>
        <FieldLabel>Renter</FieldLabel>
        <ShopChoice
          label="Renter"
          value={kind}
          options={["On the tee sheet", "Walk-in"]}
          onChange={setKind}
        />
      </Field>
      {kind === "On the tee sheet" ? (
        <ShopSelect
          label="Player"
          value={memberId}
          onChange={setMemberId}
          placeholder="Choose a player"
          options={teeMembers.map((member) => ({ value: member.id, label: member.name }))}
        />
      ) : (
        <Field>
          <FieldLabel htmlFor="shop-renter-name">Renter name</FieldLabel>
          <Input
            id="shop-renter-name"
            value={guest}
            onChange={(event) => setGuest(event.target.value)}
            required
          />
        </Field>
      )}
      <Field>
        <FieldLabel htmlFor="shop-due-time">Due back</FieldLabel>
        <Input
          id="shop-due-time"
          type="time"
          min="15:21"
          max="20:00"
          value={due}
          onChange={(event) => setDue(event.target.value)}
          required
        />
      </Field>
      <p className="golf-club-muted">
        {kind === "On the tee sheet"
          ? "Charged to the player's house account."
          : "Card payment for a walk-in rental."}{" "}
        Return the unit when the round ends.
      </p>
    </ShopForm>
  );
}
function LessonForm({
  book,
  state,
  apply,
  close,
}: FormProps & { state: Extract<GolfShopDialogState, { kind: "lesson" }> }) {
  const shop = readGolfClubShop(book);
  const [coachId, setCoachId] = useState(state.coachId ?? golfShopCoaches[0].id);
  const [minute, setMinute] = useState(
    String(state.minute ?? (state.date === golfShopToday ? 960 : 480)),
  );
  const [memberId, setMemberId] = useState("");
  const [topic, setTopic] = useState("Driving");
  const [error, setError] = useState("");
  const [id] = useState(() => makeId("shop-lesson"));
  const coach = golfShopCoaches.find((row) => row.id === coachId)!;
  const options = Array.from({ length: 9 }, (_, hour) => (hour + 8) * 60).filter(
    (hour) =>
      (state.date !== golfShopToday || hour >= golfNowMinute) &&
      !shop.lessons.some(
        (lesson) =>
          lesson.coachId === coachId &&
          lesson.date === state.date &&
          lesson.minute === hour &&
          lesson.status !== "Cancelled",
      ),
  );
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      apply(
        bookGolfShopLesson(book, {
          id,
          coachId,
          memberId,
          guest: "",
          date: state.date,
          minute: Number(minute),
          topic,
        }),
        "Lesson booked",
      );
      close();
    } catch (cause) {
      setError((cause as Error).message);
    }
  }
  return (
    <ShopForm
      title={`Book a lesson ${state.date === golfShopToday ? "today" : "tomorrow"}`}
      error={error}
      submit={submit}
      footer={
        <>
          <p>{shopMoney(coach.priceCents)} an hour, on account after the lesson</p>
          <Button type="button" variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            type="submit"
            className="golf-accent"
            disabled={!memberId || !options.includes(Number(minute))}
          >
            Book lesson
          </Button>
        </>
      }
    >
      <ShopSelect
        label="Pro"
        value={coachId}
        onChange={(value) => {
          setCoachId(value);
          setMinute("");
        }}
        options={golfShopCoaches.map((coach) => ({ value: coach.id, label: coach.name }))}
      />
      <ShopSelect
        label="Hour"
        value={minute}
        onChange={setMinute}
        placeholder="Choose an open hour"
        options={options.map((hour) => ({
          value: String(hour),
          label: `${golfTime(hour)} to ${golfTime(hour + 60)}`,
        }))}
      />
      <ShopSelect
        label="Member"
        value={memberId}
        onChange={setMemberId}
        placeholder="Choose a member"
        options={readGolfClubMembers(book).map((member) => ({
          value: member.id,
          label: member.name,
        }))}
      />
      <Field>
        <FieldLabel>Focus</FieldLabel>
        <ShopChoice
          label="Focus"
          value={topic}
          onChange={setTopic}
          options={["Driving", "Short game", "Putting", "Playing lesson"]}
        />
      </Field>
    </ShopForm>
  );
}
export function GolfShopDialog({
  state,
  book,
  onChange,
  close,
  opener,
}: {
  state: GolfShopDialogState;
  book: GolfBook;
  onChange: FormProps["apply"];
  close: () => void;
  opener: HTMLElement | null;
}) {
  const props = { book, apply: onChange, close };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        className={`golf-dialog golf-club-dialog golf-shop-dialog ${state.kind === "sale" ? "golf-shop-sale-dialog" : ""}`}
        onCloseAutoFocus={(event) => {
          if (opener?.isConnected) {
            event.preventDefault();
            opener.focus();
          }
        }}
      >
        {state.kind === "sale" ? (
          <SaleForm {...props} />
        ) : state.kind === "receive" || state.kind === "product" ? (
          <StockForm {...props} state={state} />
        ) : state.kind === "rental" ? (
          <RentalForm {...props} state={state} />
        ) : (
          <LessonForm {...props} state={state} />
        )}
      </DialogContent>
    </Dialog>
  );
}
