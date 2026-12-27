// ReUI c-card-1, c-field-1 and c-input-group-1. Each free-style separator
// shares a grid track with its currency and rounded allocation label.
import { useId, useState } from "react";
import { Banknote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { DashboardDialog } from "./dash-shared";
import { amountText } from "./wizard-invoice-model";
import { parseTopup, walletSummary } from "./metrics-wallet-model";

const dollars = (cents: number) => amountText(cents, "USD");

function Topup({
  anchor,
  total,
  add,
  close,
}: {
  anchor: HTMLElement;
  total: number;
  add: (amount: number) => void;
  close: () => void;
}) {
  const id = useId();
  const [raw, setRaw] = useState("");
  const amount = parseTopup(raw);
  const invalid = raw.length > 0 && amount === null;
  return (
    <DashboardDialog
      title="Topup"
      description="Try a USD deposit in this preview. No money moves and no payment details are needed."
      returnTo={anchor}
      onClose={close}
    >
      <form
        className="grid min-w-0 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (amount) {
            add(amount);
            close();
          }
        }}
      >
        <Field data-invalid={invalid}>
          <FieldLabel htmlFor={id}>Demo amount</FieldLabel>
          <InputGroup>
            <InputGroupAddon>$</InputGroupAddon>
            <InputGroupInput
              id={id}
              placeholder="0.00"
              inputMode="decimal"
              autoComplete="off"
              value={raw}
              aria-invalid={invalid}
              aria-describedby={invalid ? id + "-error" : undefined}
              onChange={(event) => setRaw(event.currentTarget.value)}
            />
            <InputGroupAddon align="inline-end">USD</InputGroupAddon>
          </InputGroup>
          {invalid && (
            <FieldError id={id + "-error"}>
              Enter $0.01 to $10,000 with up to two decimal places.
            </FieldError>
          )}
        </Field>
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          New balance <strong>{dollars(total + (amount ?? 0))}</strong>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" disabled={!amount}>
            Add demo funds
          </Button>
        </DialogFooter>
      </form>
    </DashboardDialog>
  );
}

export default function WalletBalance({ block }: BlockProps) {
  const [added, setAdded] = useState<number[]>([]);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const { total, change, parts } = walletSummary(added.reduce((sum, amount) => sum + amount, 0));
  const tracks = { gridTemplateColumns: parts.map((item) => item.cents + "fr").join(" ") };
  const compact = parts.some((item) => item.percent < 15);
  return (
    <section
      aria-label={block.name}
      className="reui-reference mx-auto p-10 max-[380px]:px-4 lg:p-20"
    >
      <Card className="mx-auto w-full max-w-md gap-8 rounded-2xl bg-zinc-900 pb-7 text-white">
        <CardHeader className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-zinc-400">Balance</CardTitle>
          <Button
            type="button"
            variant="secondary"
            className="bg-zinc-800 text-zinc-100 hover:bg-zinc-700 focus-visible:ring-white"
            onClick={(event) => setAnchor(event.currentTarget)}
          >
            <Banknote />
            Topup
          </Button>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1" aria-live="polite">
            <strong className="text-3xl font-bold tracking-tight">{dollars(total)}</strong>
            {change !== null && (
              <span
                className={cn(
                  "text-base font-semibold",
                  change < 0 ? "text-red-400" : "text-emerald-400",
                )}
              >
                {change > 0 ? "+" : ""}
                {change.toFixed(1)}%
              </span>
            )}
          </div>
          <Separator className="mt-5 mb-6 bg-zinc-700" />
          <div aria-hidden className="grid gap-x-1.5" style={tracks}>
            {parts.map((part) => (
              <Separator
                key={part.code}
                className={cn("min-w-0 rounded-full data-horizontal:h-2.5", part.color)}
              />
            ))}
          </div>
          <dl
            aria-label="Currency allocation"
            className={cn("mt-2 grid gap-x-1.5", compact && "grid-cols-5")}
            style={compact ? undefined : tracks}
          >
            {parts.map((part) => (
              <div
                key={part.code}
                className="min-w-0"
                title={dollars(part.cents) + " USD equivalent"}
              >
                <dt className="flex items-center gap-1 text-xs font-medium text-zinc-400">
                  {compact && (
                    <span aria-hidden className={cn("size-1.5 rounded-full", part.color)} />
                  )}
                  {part.code}
                </dt>
                <dd className="text-base font-semibold">{part.percent}%</dd>
              </div>
            ))}
          </dl>
          {added.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span role="status">{dollars(added[added.length - 1])} demo funds added</span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="bg-zinc-800 text-white hover:bg-zinc-700"
                onClick={() => setAdded((values) => values.slice(0, -1))}
              >
                Undo topup
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
      {anchor && (
        <Topup
          anchor={anchor}
          total={total}
          add={(amount) => setAdded((values) => [...values, amount])}
          close={() => setAnchor(null)}
        />
      )}
    </section>
  );
}
