import { useRef, useState } from "react";
import { Check, CircleDashed, CircleDot } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldGroup,
  NumberFieldInput,
} from "@/components/reui/number-field";
import {
  Stepper,
  StepperItem,
  StepperNav,
  StepperTitle,
  StepperTrigger,
} from "@/components/reui/stepper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { OverviewHeader } from "./overview-stock";
import type { ReturnPoint } from "./members-controls";
import { DetailRows } from "./members-details";
import {
  blankOrder,
  bookingIssue,
  bookingTotal,
  euro,
  tiers,
  travelSteps,
  trips,
  type Booking,
} from "./overview-travel-model";

function EventPicker({ value, choose }: { value: number; choose: (trip: number) => void }) {
  return (
    <Frame spacing="sm">
      <OverviewHeader title="Event" detail="Pick the trip this order is for" />
      <FramePanel className="p-0">
        <RadioGroup
          aria-label="Event"
          value={String(value)}
          onValueChange={(val) => choose(Number(val))}
          className="gap-0 divide-y"
        >
          {trips.map((trip, index) => (
            <label
              key={trip.name}
              className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-muted/50"
            >
              <RadioGroupItem value={String(index)} />
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="font-medium">
                  {trip.name}
                  <span className="sr-only">, {trip.country}</span>
                </span>
                <span className="text-xs text-muted-foreground">
                  {trip.date} · In {trip.days} days
                </span>
              </span>
              <span className="text-xs text-muted-foreground">
                From {euro(bookingTotal({ ...blankOrder, trip: index, tier: 0, travelers: 1 }))}
              </span>
            </label>
          ))}
        </RadioGroup>
      </FramePanel>
    </Frame>
  );
}

function Quantity({
  label,
  value,
  min,
  max,
  change,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  change: (quantity: number) => void;
}) {
  return (
    <div className="grid min-w-0 gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <NumberField
        value={value}
        min={min}
        max={max}
        step={1}
        format={{ maximumFractionDigits: 0 }}
        onValueChange={(next) => {
          if (next !== null) change(Math.min(max, Math.max(min, Math.round(next))));
        }}
      >
        <NumberFieldGroup className="min-w-0">
          <NumberFieldDecrement aria-label={"Decrease " + label.toLowerCase()} />
          <NumberFieldInput className="min-w-0 px-0 text-center" aria-label={label} />
          <NumberFieldIncrement aria-label={"Increase " + label.toLowerCase()} />
        </NumberFieldGroup>
      </NumberField>
    </div>
  );
}

function ChoosePackage({
  booking,
  edit,
}: {
  booking: Booking;
  edit: (next: Partial<Booking>) => void;
}) {
  const trip = trips[booking.trip];
  const descriptions = [
    "Standard ticket, hotel and transfers",
    "Upgraded ticket, hotel and transfers",
    "Top ticket plus the hospitality lounge",
  ];
  return (
    <div className="grid min-w-0 gap-4">
      <Frame spacing="sm">
        <OverviewHeader title="Package" detail="Tier, priced per traveler" />
        <FramePanel className="p-0">
          <RadioGroup
            className="gap-0 divide-y"
            value={String(booking.tier)}
            aria-label="Package"
            onValueChange={(val) => edit({ tier: Number(val) })}
          >
            {tiers.map((name, index) => (
              <label
                key={name}
                className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-muted/50"
              >
                <RadioGroupItem value={String(index)} />
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="font-medium">{name}</span>
                  <span className="text-xs text-muted-foreground">{descriptions[index]}</span>
                </span>
                <span>{euro(trip.tiers[index] + (index === 2 ? trip.lounge : 0))}</span>
              </label>
            ))}
          </RadioGroup>
        </FramePanel>
      </Frame>
      <Frame spacing="sm">
        <OverviewHeader title="Party" detail="Each room sleeps one or two travelers" />
        <FramePanel className="grid min-w-0 gap-3 p-3 min-[360px]:grid-cols-2">
          <Quantity
            label="Travelers"
            value={booking.travelers}
            min={1}
            max={24}
            change={(travelers) =>
              edit({
                travelers,
                rooms: Math.min(travelers, Math.max(booking.rooms, Math.ceil(travelers / 2))),
              })
            }
          />
          <Quantity
            label="Rooms"
            value={booking.rooms}
            min={Math.ceil(booking.travelers / 2)}
            max={booking.travelers}
            change={(rooms) => edit({ rooms })}
          />
        </FramePanel>
      </Frame>
    </div>
  );
}

// Compose the same free ReUI c-stepper-1 triggers used by the billing wizard.
// Skip-ahead checks apply on both keyboard navigation and form submission.
export function TravelWizard({
  controls,
  create,
}: {
  controls: ReturnPoint;
  create: (draft: Booking) => void;
}) {
  const [booking, update] = useState(blankOrder);
  const [step, move] = useState(1);
  const [error, warn] = useState("");
  const content = useRef<HTMLDivElement>(null);
  function edit(next: Partial<Booking>) {
    update({ ...booking, ...next });
    warn("");
  }
  function go(next: number) {
    if (next < 1 || next > 4) return;
    const issue = bookingIssue(booking, next - 1);
    if (next > step && issue) {
      warn(issue);
      return;
    }
    warn("");
    move(next);
    requestAnimationFrame(() => {
      content.current?.focus();
      content.current?.scrollTo(0, 0);
    });
  }
  const trip = trips[booking.trip];
  const total = bookingTotal(booking);
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) controls.close();
      }}
    >
      <SheetContent
        className="reui-reference max-w-sm gap-0 rounded-s-xl data-[side=right]:w-full"
        onCloseAutoFocus={controls.restore}
      >
        <SheetHeader className="shrink-0 gap-1 border-b px-4 py-4 sm:px-5">
          <SheetTitle className="pe-7">New Order</SheetTitle>
          <SheetDescription>Package order for an upcoming event</SheetDescription>
          <Stepper
            role="group"
            aria-label="New order steps"
            value={step}
            onValueChange={go}
            className="mt-3 flex min-w-0 items-center gap-1 rounded-md border p-0.5"
          >
            <Badge variant="outline" className="text-xs text-muted-foreground uppercase">
              Step {step}/4
            </Badge>
            <div role="tablist" aria-label="New order steps" className="min-w-0 flex-1">
              <StepperNav className="flex gap-0.5">
                {travelSteps.map((name, index) => {
                  const active = step === index + 1;
                  const State = active ? CircleDot : step > index + 1 ? Check : CircleDashed;
                  return (
                    <StepperItem
                      key={name}
                      step={index + 1}
                      disabled={index + 1 > step && !!bookingIssue(booking, index)}
                      className={cn("min-w-0", active ? "!flex-1" : "!flex-none")}
                    >
                      <StepperTrigger
                        type="button"
                        aria-label={name}
                        className={cn(
                          "h-6 w-full justify-center gap-1 rounded-sm px-2 max-[360px]:px-1",
                          active
                            ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                            : step > index + 1
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-muted text-muted-foreground",
                        )}
                      >
                        <State className="size-3.5" />
                        {active && (
                          <StepperTitle className="max-[360px]:text-xs">{name}</StepperTitle>
                        )}
                      </StepperTrigger>
                    </StepperItem>
                  );
                })}
              </StepperNav>
            </div>
          </Stepper>
        </SheetHeader>
        <form
          className="flex min-h-0 min-w-0 flex-1 flex-col"
          noValidate
          aria-label="New order"
          onSubmit={(event) => {
            event.preventDefault();
            const issue = bookingIssue(booking, step);
            if (issue) {
              warn(issue);
              return;
            }
            if (step === 4) create(booking);
            else go(step + 1);
          }}
        >
          <div
            ref={content}
            id={"stepper-panel-" + step}
            role="tabpanel"
            aria-label={travelSteps[step - 1]}
            tabIndex={-1}
            className="min-h-0 min-w-0 flex-1 overflow-y-auto p-4 outline-none sm:px-5"
          >
            <p className="sr-only" aria-live="polite">
              Step {step} of 4. {travelSteps[step - 1]}
            </p>
            {step === 1 && <EventPicker value={booking.trip} choose={(trip) => edit({ trip })} />}
            {step === 2 && <ChoosePackage booking={booking} edit={edit} />}
            {step === 3 && (
              <Frame spacing="sm">
                <OverviewHeader
                  title="Lead Traveler"
                  detail="Use sample details. No confirmation or e-tickets will be sent."
                />
                <FramePanel className="grid gap-4 p-4">
                  <label className="grid gap-2 text-sm font-medium">
                    Full name
                    <Input
                      autoComplete="off"
                      placeholder="Jordan Lee"
                      maxLength={70}
                      value={booking.name}
                      onChange={(event) => edit({ name: event.target.value })}
                    />
                  </label>
                  <label className="grid gap-2 text-sm font-medium">
                    Email
                    <Input
                      type="email"
                      autoComplete="off"
                      placeholder="jordan@bricklane.example"
                      maxLength={254}
                      value={booking.email}
                      onChange={(event) => edit({ email: event.target.value })}
                    />
                  </label>
                </FramePanel>
              </Frame>
            )}
            {step === 4 && (
              <Frame spacing="sm">
                <OverviewHeader
                  title="Review order"
                  detail="Local demo only. No reservation, payment or message leaves this tab."
                />
                <FramePanel>
                  <DetailRows
                    rows={[
                      ["Event", trip.name],
                      ["Dates", trip.date],
                      ["Package", tiers[booking.tier]],
                      ["Travelers", booking.travelers],
                      ["Rooms", booking.rooms],
                      ["Lead traveler", booking.name],
                      ["Email", booking.email],
                      ["Deposit", euro(Math.round(total * 0.3))],
                      ["Order total", euro(total)],
                    ]}
                  />
                </FramePanel>
              </Frame>
            )}
          </div>
          {error && (
            <p className="px-4 pb-2 text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <SheetFooter className="shrink-0 flex-row flex-wrap items-center gap-2 border-t px-4 py-3">
            <span className="me-auto text-sm font-medium tabular-nums" aria-live="polite">
              {trip ? euro(total) + " total" : "No event yet"}
            </span>
            <Button
              variant="outline"
              type="button"
              disabled={step === 1}
              onClick={() => go(step - 1)}
            >
              Back
            </Button>
            <Button type="submit">{step === 4 ? "Create order" : "Next"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
