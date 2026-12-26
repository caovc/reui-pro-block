// Local demo built with ReUI Stepper, IconStack and Alert. The currency picker
// adapts the free c-combobox-24 popup composition to a single currency.
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CreditCard,
  Clock,
  Info,
  Landmark,
  ReceiptText,
  LockKeyhole,
  Search,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { IconStack } from "@/components/reui/icon-stack";
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "@/components/reui/stepper";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "@/components/ui/combobox";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";

import { useEntryPickerFocus } from "./dialog-variants/workspace-final/free/use-entry-picker-focus";
import {
  arrivals,
  demoCode,
  findPayees,
  fundingSources,
  money,
  payees,
  transferCurrencies,
  transferQuote,
  newTransfer,
  formatAmount,
  transferFee,
  type TransferDraft,
  type Payee,
  type TransferCurrency,
} from "./wizard-transfer-model";

const steps = ["Payee", "Amount", "Details", "Authorize"];
type Quote = NonNullable<ReturnType<typeof transferQuote>>;

function Portrait({ person, large = false }: { person: Payee; large?: boolean }) {
  return (
    <span className="relative shrink-0" aria-hidden>
      <Avatar className={large ? "size-12" : "size-10"}>
        <AvatarFallback className="text-foreground">
          {person.name
            .split(" ")
            .map((part) => part[0])
            .join("")}
        </AvatarFallback>
      </Avatar>
      <span className="absolute -right-0.5 -bottom-0.5 grid size-4 place-items-center overflow-hidden rounded-full bg-background text-[11px] leading-none ring-1 ring-background">
        {person.flag}
      </span>
    </span>
  );
}

function description(person: Payee) {
  return person.bank + " · " + person.purpose + " ending " + person.suffix;
}

function PayeeList({ selected, choose }: { selected: Payee | null; choose: (p: Payee) => void }) {
  const [query, setQuery] = useState("");
  const [wallets, setWallets] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const matches = findPayees(query, wallets);
  function reset() {
    setQuery("");
    search.current?.focus();
  }
  return (
    <div className="grid min-w-0 grid-cols-1 gap-6">
      <section aria-label="Recent payees" className="grid min-w-0 grid-cols-1 gap-3">
        <h2 className="text-sm font-medium">Recent payees</h2>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {payees.slice(0, 6).map((person) => (
            <Button
              key={person.id}
              type="button"
              variant="ghost"
              aria-label={person.name}
              aria-pressed={person === selected}
              title={person.name + " · " + description(person)}
              onClick={() => choose(person)}
              className="h-auto min-w-0 flex-col gap-0.5 rounded-xl px-1.5 py-2 aria-pressed:bg-primary/5 aria-pressed:ring-1 aria-pressed:ring-primary/50"
            >
              <span className="mb-1.5">
                <Portrait person={person} large />
              </span>
              <span className="block w-full truncate">{person.name}</span>
              <span className="block w-full truncate text-xs font-normal text-muted-foreground">
                {description(person)}
              </span>
            </Button>
          ))}
        </div>
      </section>
      <section aria-label="Saved accounts" className="grid min-w-0 grid-cols-1 gap-3">
        <h2 className="text-sm font-medium">Saved accounts</h2>
        <InputGroup>
          <InputGroupAddon>
            <Search aria-hidden />
          </InputGroupAddon>
          <InputGroupInput
            ref={search}
            value={query}
            autoComplete="off"
            spellCheck={false}
            aria-label="Search payees"
            placeholder="Name, bank, ending, or country"
            onChange={(event) => setQuery(event.currentTarget.value.replace(/\d{5,}/g, ""))}
          />
          {query && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="button"
                size="icon-xs"
                aria-label="Clear search"
                onClick={reset}
              >
                <X />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        <div className="flex gap-2" aria-label="Account type" role="group">
          <Button
            type="button"
            variant={wallets ? "outline" : "secondary"}
            aria-pressed={!wallets}
            size="sm"
            onClick={() => setWallets(false)}
          >
            All
          </Button>
          <Button
            type="button"
            variant={wallets ? "secondary" : "outline"}
            aria-pressed={wallets}
            size="sm"
            onClick={() => setWallets(true)}
          >
            My wallets
          </Button>
        </div>
        <ScrollArea className="h-[clamp(14rem,40svh,24rem)] min-w-0 [&_[data-slot=scroll-area-viewport]>div]:block!">
          {matches.length ? (
            <div className="grid min-w-0 grid-cols-1 gap-1 p-0.5 pr-2">
              {matches.map((person) => (
                <Item
                  asChild
                  key={person.id}
                  size="sm"
                  className="w-full min-w-0 cursor-pointer flex-nowrap rounded-lg px-1.5 py-3 text-start hover:bg-muted aria-pressed:border-primary/30 aria-pressed:bg-primary/5"
                >
                  <button
                    type="button"
                    onClick={() => choose(person)}
                    aria-label={person.name + " ending in " + person.suffix}
                    aria-pressed={selected === person}
                  >
                    <ItemMedia>
                      <Portrait person={person} />
                    </ItemMedia>
                    <ItemContent className="min-w-0">
                      <ItemTitle>{person.name}</ItemTitle>
                      <ItemDescription className="block truncate" title={description(person)}>
                        {description(person)}
                      </ItemDescription>
                    </ItemContent>
                    {person.history && (
                      <span className="hidden text-xs text-muted-foreground sm:block">
                        {person.history}
                      </span>
                    )}
                    {selected === person ? (
                      <Check aria-hidden className="size-4 shrink-0" />
                    ) : (
                      <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                    )}
                  </button>
                </Item>
              ))}
            </div>
          ) : (
            <Empty role="status">
              <EmptyHeader>
                <IconStack>
                  <UserRound className="size-6" />
                </IconStack>
                <EmptyTitle>No matching payees</EmptyTitle>
                <EmptyDescription>Try another name or bank.</EmptyDescription>
              </EmptyHeader>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  reset();
                  setWallets(false);
                }}
              >
                Show all payees
              </Button>
            </Empty>
          )}
        </ScrollArea>
      </section>
    </div>
  );
}

function CurrencyPicker({
  value,
  change,
}: {
  value: TransferCurrency;
  change: (value: TransferCurrency) => void;
}) {
  const current = transferCurrencies.find((item) => item.code === value)!;
  const { triggerRef, actionsRef, onOpenChange, onTriggerKeyDown } = useEntryPickerFocus({
    restoreOnSelection: true,
  });
  return (
    <Combobox
      items={transferCurrencies}
      value={current}
      autoHighlight
      actionsRef={actionsRef}
      onOpenChange={onOpenChange}
      itemToStringLabel={(item) => item.code + " " + item.label}
      itemToStringValue={(item) => item.code}
      onValueChange={(next) => {
        if (next) change(next.code);
      }}
    >
      <ComboboxTrigger
        aria-label="Currency"
        ref={triggerRef}
        onKeyDown={onTriggerKeyDown}
        render={<Button type="button" variant="ghost" size="sm" className="shrink-0" />}
      >
        <span aria-hidden>{current.flag}</span>
        {current.code}
      </ComboboxTrigger>
      <ComboboxContent className="reui-reference w-64 max-w-[calc(100vw-2rem)]">
        <ComboboxInput
          placeholder="Find currency"
          aria-label="Find currency"
          showTrigger={false}
          autoComplete="off"
        />
        <ComboboxEmpty>No matching currencies.</ComboboxEmpty>
        <ComboboxList>
          {(item) => (
            <ComboboxItem key={item.code} value={item}>
              <span aria-hidden>{item.flag}</span>
              {item.code} · {item.label}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

type EntryProps = {
  draft: TransferDraft;
  update: (changes: Partial<TransferDraft>) => void;
  quote: Quote | null;
};
type EditTarget = "source" | "debit" | "arrival" | "memo";

function SourcePicker({
  draft,
  update,
  review = false,
}: Pick<EntryProps, "draft" | "update"> & { review?: boolean }) {
  const label = review ? "Change Source" : "Change";
  return (
    <Select
      value={draft.source.id}
      onValueChange={(id) => {
        const source = fundingSources.find((item) => item.id === id);
        if (source) update({ source });
      }}
    >
      <SelectTrigger
        data-edit="source"
        aria-label={label}
        className="w-auto shrink-0 border-none bg-secondary text-xs font-medium shadow-none sm:text-sm"
      >
        {label}
      </SelectTrigger>
      <SelectContent
        position="popper"
        align="end"
        className="reui-reference w-60 max-w-[calc(100vw-2rem)]"
      >
        {fundingSources.map((item) => (
          <SelectItem key={item.id} value={item.id}>
            <span className="grid gap-0.5">
              <span>{item.title}</span>
              <span className="text-xs text-muted-foreground">{money(item.balance)} available</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function FundingRow({
  icon,
  title,
  value,
  action,
  description,
}: {
  icon: ReactNode;
  title: string;
  value: string;
  action: ReactNode;
  description?: string;
}) {
  return (
    <Item className="flex-nowrap items-start gap-2.5 rounded-none border-none p-0 sm:gap-4">
      <ItemMedia
        variant="icon"
        className="hidden size-11 shrink-0 items-center justify-center rounded-full border bg-muted/70 min-[360px]:flex"
      >
        {icon}
      </ItemMedia>
      <ItemContent className="min-w-0">
        <ItemDescription className="text-sm">{title}</ItemDescription>
        <ItemTitle className="w-full text-sm font-semibold sm:text-base">{value}</ItemTitle>
        {description && (
          <ItemDescription className="text-xs sm:text-sm">{description}</ItemDescription>
        )}
      </ItemContent>
      {action}
    </Item>
  );
}

function AmountEntry({ draft, update, quote }: EntryProps) {
  const id = useId();
  const { amount, currency, person, source, memo, arrival } = draft;
  const invalid = Boolean(amount && !quote);
  const SourceIcon =
    source.id === "wallet" ? Wallet : source.id === "debit" ? CreditCard : Landmark;
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <Field data-invalid={invalid}>
        <FieldLabel htmlFor={id + "amount"}>Debit from wallet</FieldLabel>
        <InputGroup className="border-transparent shadow-none dark:bg-transparent">
          <InputGroupAddon className="pl-0">
            <CurrencyPicker value={currency} change={(currency) => update({ currency })} />
          </InputGroupAddon>
          <InputGroupInput
            id={id + "amount"}
            data-edit="debit"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            value={amount}
            aria-invalid={invalid}
            aria-describedby={id + "rate"}
            onChange={(event) => update({ amount: event.currentTarget.value })}
            className="text-right font-semibold tabular-nums"
          />
        </InputGroup>
        <div id={id + "rate"}>
          {invalid ? (
            <FieldError>
              Enter more than {money(transferFee, currency)} with up to two decimal places.
            </FieldError>
          ) : (
            quote &&
            currency !== "USD" && (
              <FieldDescription className="text-xs">
                Sample rate · 1 {currency} = {quote.rate.toFixed(2)} USD
              </FieldDescription>
            )
          )}
        </div>
      </Field>
      <div aria-live="polite" className="flex flex-wrap items-center justify-between gap-2">
        <span className="grid gap-1.5 text-sm">
          <span>{person.name} gets</span>
          <span className="text-xs font-medium">🇺🇸 USD</span>
        </span>
        <strong className="text-2xl font-semibold tabular-nums sm:text-4xl">
          {quote ? formatAmount(quote.received) : "—"}
        </strong>
      </div>
      <Separator className="mb-3 sm:mb-5" />
      <FundingRow
        title="Funding source"
        icon={<SourceIcon />}
        value={source.title + " / USD"}
        description={formatAmount(source.balance) + " USD available"}
        action={<SourcePicker {...{ draft, update }} />}
      />
      {quote && quote.shortfall > 0 && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Balance is short</AlertTitle>
          <AlertDescription>
            You need {money(quote.shortfall)} more. Change the funding source or lower the debit.
          </AlertDescription>
        </Alert>
      )}
      <Separator />
      <FundingRow
        title="Arrival target"
        icon={<Clock />}
        value={arrival}
        action={
          <Select
            value={arrival}
            onValueChange={(arrival) => {
              if (arrival) update({ arrival });
            }}
          >
            <SelectTrigger
              aria-label="Schedule delivery"
              data-edit="arrival"
              className="w-auto shrink-0"
            >
              Update
            </SelectTrigger>
            <SelectContent position="popper" align="end" className="reui-reference">
              {arrivals.map((value) => (
                <SelectItem key={value} value={value}>
                  {value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <Separator />
      <FundingRow
        title="Transfer fee"
        icon={<ReceiptText />}
        value="Included in the wallet debit"
        action={
          <span className="self-center text-sm font-medium tabular-nums">
            {money(transferFee, currency)}
          </span>
        }
      />
      <Separator />
      <Field>
        <FieldLabel htmlFor={id + "memo"}>Memo for {person.name} (optional)</FieldLabel>
        <Input
          id={id + "memo"}
          data-edit="memo"
          autoComplete="off"
          maxLength={80}
          value={memo}
          onChange={(event) => update({ memo: event.currentTarget.value })}
        />
      </Field>
    </div>
  );
}

type Move = (next: number, target?: EditTarget) => void;
function Summary({
  draft,
  quote,
  update,
  move,
  complete,
}: EntryProps & { quote: Quote; move: Move; complete: boolean }) {
  const { person, source, currency, arrival, memo } = draft;
  const rows: { label: string; value: string; detail: string; target?: EditTarget }[] = [
    { label: "Payee", value: person.name, detail: person.purpose + " ending " + person.suffix },
    {
      label: "Wallet debit",
      value: money(quote.cents, currency),
      detail: money(transferFee, currency) + " fee",
      target: "debit",
    },
    {
      label: "Funding",
      value: source.title,
      detail: currency === "USD" ? source.detail : money(quote.debit) + " USD",
      target: "source",
    },
    {
      label: "Should arrive",
      value: arrival,
      detail: "Standard delivery window",
      target: "arrival",
    },
    {
      label: "Memo",
      value: memo.trim() || "None",
      detail: "Recipient statement note",
      target: "memo",
    },
  ];
  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <div className="grid justify-items-center gap-1.5 pt-1 text-center">
        <Portrait person={person} large />
        <span className="mt-1 text-sm font-medium">{person.name} gets</span>
        <strong className="text-3xl font-semibold tabular-nums sm:text-4xl">
          {formatAmount(quote.received)}
        </strong>
        <span className="text-sm text-muted-foreground">USD</span>
      </div>
      {quote.shortfall > 0 && (
        <Alert variant="warning">
          <CircleAlert />
          <AlertTitle>Funding Source Required</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {source.title} is short by {money(quote.shortfall)}.
            </span>
            <SourcePicker {...{ draft, update }} review />
          </AlertDescription>
        </Alert>
      )}
      <div className="grid min-w-0 grid-cols-1 divide-y rounded-xl border px-3 sm:px-4">
        {rows.map(({ label, value, detail, target }) => {
          const content = (
            <>
              <span className="text-sm font-normal">{label}</span>
              <span className="ml-auto grid min-w-0 gap-0.5 text-right [overflow-wrap:anywhere]">
                <span className="font-medium">{value}</span>
                <span className="text-xs font-normal text-muted-foreground">{detail}</span>
              </span>
            </>
          );
          return complete ? (
            <div key={label} className="flex items-center gap-3 py-3 text-sm">
              {content}
            </div>
          ) : (
            <Button
              key={label}
              variant="ghost"
              type="button"
              onClick={() => move(target ? 2 : 1, target)}
              aria-label={"Edit " + label}
              className="h-auto min-w-0 justify-start gap-3 rounded-none px-0 py-3 text-start whitespace-normal"
            >
              {content}
              <ChevronRight className="size-4 text-muted-foreground" />
            </Button>
          );
        })}
      </div>
      {complete && (
        <p className="text-center text-sm text-muted-foreground">
          Sample balance after debit · {money(quote.remaining)}
        </p>
      )}
    </div>
  );
}

function Authorize({
  draft,
  quote,
  applied,
  accepted,
  setApplied,
  setAccepted,
}: {
  draft: TransferDraft;
  quote: Quote;
  applied: boolean;
  accepted: boolean;
  setApplied: (value: boolean) => void;
  setAccepted: (value: boolean) => void;
}) {
  const id = useId();
  const { person, memo, arrival, currency } = draft;
  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <Item variant="muted" className="gap-3 border">
        <ItemMedia>
          <Portrait person={person} />
        </ItemMedia>
        <ItemContent className="min-w-0">
          <ItemTitle className="w-full [overflow-wrap:anywhere]">
            {money(quote.cents, currency)} to {person.name}
          </ItemTitle>
          {memo.trim() && (
            <ItemDescription className="[overflow-wrap:anywhere]">{memo.trim()}</ItemDescription>
          )}
        </ItemContent>
        <div className="grid gap-0.5 text-right text-sm">
          <span className="text-xs text-muted-foreground">Arrival</span>
          {arrival}
        </div>
      </Item>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,16rem)] sm:items-start">
        <div className="grid gap-1">
          <span className="flex items-center gap-1.5 text-sm font-medium">
            Authenticator code
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  type="button"
                  size="icon-xs"
                  aria-label="Authenticator code details"
                >
                  <Info />
                </Button>
              </TooltipTrigger>
              <TooltipContent className="max-w-56">
                Only the code shown here works in this local demo.
              </TooltipContent>
            </Tooltip>
          </span>
          <p className="text-xs text-muted-foreground">
            Local demo code <strong className="font-mono text-foreground">{demoCode}</strong>
          </p>
        </div>
        <div className="grid gap-2">
          <output aria-label="Demo code status" className="grid w-full grid-cols-6 gap-1.5">
            <span className="sr-only">{applied ? "Demo code applied" : "Demo code required"}</span>
            {demoCode.split("").map((digit, index) => (
              <span
                key={index}
                aria-hidden
                className="grid h-10 place-items-center rounded-lg border font-mono text-lg font-medium"
              >
                {applied ? digit : "·"}
              </span>
            ))}
          </output>
          <Button variant="outline" size="sm" type="button" onClick={() => setApplied(!applied)}>
            {applied ? "Clear demo code" : "Use demo code"}
          </Button>
        </div>
      </div>
      <Field orientation="horizontal" className="items-start gap-3 rounded-lg border p-3.5">
        <Checkbox
          id={id}
          className="mt-0.5"
          aria-label="Authorize this transfer"
          checked={accepted}
          onCheckedChange={(value) => setAccepted(value === true)}
        />
        <div className="grid gap-1">
          <FieldLabel htmlFor={id}>Authorize this transfer</FieldLabel>
          <FieldDescription>
            I reviewed the details and agree to simulate this transfer. No funds will move.
          </FieldDescription>
        </div>
      </Field>
    </div>
  );
}

export default function TransferWizard({ block }: { block: BlockMeta }) {
  const [step, setStep] = useState(1);
  const [closed, setClosed] = useState(false);
  const [draft, setDraft] = useState(newTransfer);
  const update = (changes: Partial<TransferDraft>) =>
    setDraft((current) => ({ ...current, ...changes }));
  const [applied, setApplied] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [phase, setPhase] = useState<"editing" | "sending" | "complete">("editing");
  const panel = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const focusAfterMove = useRef<EditTarget | "panel" | null>(null);
  const quote = transferQuote(draft.amount, draft.currency, draft.source);
  const sending = phase === "sending";
  const complete = phase === "complete";
  const ready = Boolean(quote && !quote.shortfall);
  const canAdvance =
    step === 1 ||
    (step === 2 && Boolean(quote)) ||
    (step === 3 && ready) ||
    (step === 4 && ready && applied && accepted);
  const titles = ["Recipient", "Amount", "Transfer details", "Authorize"];
  const details = [
    "Select a payee for this transfer.",
    "Set the debit, funding source, delivery time and memo.",
    "Check the payee, arrival, funding and memo before authorizing.",
    "Verify the payout details and apply the six-digit demo code.",
  ];

  useEffect(() => {
    if (closed) {
      launcher.current?.focus();
      return;
    }
    if (focusAfterMove.current || complete) {
      const target =
        panel.current?.querySelector<HTMLElement>('[data-edit="' + focusAfterMove.current + '"]') ??
        panel.current;
      focusAfterMove.current = null;
      panel.current?.scrollIntoView({ block: "start" });
      target?.focus({ preventScroll: true });
      if (target !== panel.current) target?.scrollIntoView({ block: "center" });
    }
  }, [step, complete, closed]);

  useEffect(() => {
    if (!sending) return;
    const timeout = window.setTimeout(() => setPhase("complete"), 550);
    return () => window.clearTimeout(timeout);
  }, [sending]);

  const move: Move = (next, target) => {
    if (
      sending ||
      complete ||
      next < 1 ||
      next > 4 ||
      next === step ||
      next > step + 1 ||
      (next > step && !canAdvance)
    )
      return;
    setApplied(false);
    setAccepted(false);
    focusAfterMove.current = target ?? "panel";
    setStep(next);
  };

  function restart() {
    setClosed(false);
    focusAfterMove.current = "panel";
    setStep(1);
    setDraft(newTransfer());
    setApplied(false);
    setAccepted(false);
    setPhase("editing");
  }

  if (closed)
    return (
      <div className="reui-reference grid min-h-svh place-items-center bg-background">
        <Button ref={launcher} type="button" variant="outline" onClick={restart}>
          Open fund transfer
        </Button>
      </div>
    );

  return (
    <TooltipProvider>
      <div className="reui-reference min-h-svh w-full min-w-0 bg-background">
        <header className="sticky top-0 z-10 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-y-3 border-b bg-background px-4 py-3 sm:px-8 sm:py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,28rem)_minmax(0,1fr)]">
          <h1 className="text-base font-medium">{block.name}</h1>
          <Stepper
            className="col-span-2 row-start-2 md:col-span-1 md:col-start-2 md:row-start-1"
            aria-label="Transfer steps"
            value={step}
            onValueChange={move}
            indicators={{ completed: <Check className="size-3.5" /> }}
          >
            <StepperNav>
              {steps.map((label, index) => (
                <StepperItem
                  key={label}
                  step={index + 1}
                  completed={complete}
                  disabled={sending || complete || index + 1 > step}
                >
                  <StepperTrigger type="button" aria-label={label} className="gap-1.5">
                    <StepperIndicator className="border border-border bg-muted text-muted-foreground data-[state=active]:border-dashed data-[state=active]:border-foreground data-[state=active]:bg-muted data-[state=active]:text-foreground">
                      {index + 1}
                    </StepperIndicator>
                    <StepperTitle className="max-sm:sr-only">{label}</StepperTitle>
                  </StepperTrigger>
                  {index < steps.length - 1 && (
                    <StepperSeparator className="mx-2 bg-border data-[state=completed]:bg-primary sm:mx-3" />
                  )}
                </StepperItem>
              ))}
            </StepperNav>
          </Stepper>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Close fund transfer"
            disabled={sending}
            className="col-start-2 row-start-1 justify-self-end md:col-start-3"
            onClick={() => setClosed(true)}
          >
            <X />
          </Button>
        </header>
        <div className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-8 px-4 py-8 sm:py-10">
          <div
            ref={panel}
            role="tabpanel"
            id={"stepper-panel-" + step}
            aria-labelledby={"stepper-tab-" + step}
            tabIndex={-1}
            className="grid min-w-0 scroll-mt-32 grid-cols-1 content-start gap-5 outline-none md:scroll-mt-26 md:min-h-[min(34rem,65svh)]"
          >
            <div className={step === 1 ? "sr-only" : "grid gap-1.5"} aria-live="polite">
              {complete && (
                <IconStack>
                  <CircleCheck className="size-7 text-emerald-600" />
                </IconStack>
              )}
              <h2 className="text-base font-semibold">
                {complete ? "Demo transfer complete" : titles[step - 1]}
              </h2>
              <p className="text-sm text-muted-foreground">
                {complete
                  ? "No funds moved. This receipt is available only in this preview."
                  : details[step - 1]}
              </p>
            </div>
            {step === 1 && (
              <PayeeList
                selected={draft.person}
                choose={(person) => {
                  update({ person });
                  move(2);
                }}
              />
            )}
            {step === 2 && <AmountEntry {...{ draft, update, quote }} />}
            {(step === 3 || complete) && quote && (
              <Summary {...{ draft, quote, update, move, complete }} />
            )}
            {step === 4 && !complete && quote && (
              <fieldset disabled={sending} className="min-w-0">
                <Authorize {...{ draft, quote, applied, accepted, setApplied, setAccepted }} />
              </fieldset>
            )}
          </div>
          <div className="grid gap-4">
            {complete ? (
              <Button type="button" onClick={restart}>
                New transfer
              </Button>
            ) : (
              <div className="flex flex-wrap justify-between gap-2">
                {step > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={sending}
                    onClick={() => move(step - 1)}
                  >
                    <ArrowLeft />
                    Back
                  </Button>
                )}
                <Button
                  type="button"
                  className="ml-auto"
                  disabled={sending || !canAdvance}
                  aria-busy={sending}
                  onClick={() => {
                    if (canAdvance && !sending) {
                      if (step === 4) setPhase("sending");
                      else move(step + 1);
                    }
                  }}
                >
                  {sending ? <Spinner aria-hidden /> : step === 4 ? <LockKeyhole /> : null}
                  {step === 4 ? "Send transfer" : "Continue"}
                  {step !== 4 && <ArrowRight />}
                </Button>
              </div>
            )}
            <p className="text-center text-xs text-muted-foreground">
              Local demo · No real payments or account details
            </p>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
