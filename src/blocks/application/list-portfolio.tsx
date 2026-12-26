import { useId, useRef, useState } from "react";
import { ExternalLink, Undo2 } from "lucide-react";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { DialogSurface } from "./dialog-variants/first-run/free/dialog-surface";
import "./dialog-variants/first-run/first-run.css";
import { addHolding, portfolio, quotes, usd, type Holdings, type SymbolCode } from "./list-model";
import { Delta, InitialTile, ListHeader, ListSurface, PeriodTabs } from "./list-shared";

const quantity = new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 });

export default function PortfolioList() {
  const [local, setLocal] = useState<Holdings>({});
  const [undo, setUndo] = useState<{ before: Holdings; symbol: SymbolCode } | null>(null);
  const [open, setOpen] = useState(false);
  const [symbol, setSymbol] = useState<SymbolCode>("SOL");
  const [amount, setAmount] = useState("");
  const [invalid, setInvalid] = useState(false);
  const id = useId();
  const amountInput = useRef<HTMLInputElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  return (
    <ListSurface title="Crypto Portfolio" width="max-w-sm">
      <Tabs defaultValue="weekly">
        <Frame stacked>
          <ListHeader title="Portfolio Snapshot">
            <PeriodTabs label="Portfolio period" />
          </ListHeader>
          <FramePanel className="px-5 pt-3 pb-4 max-[360px]:px-3">
            {(["weekly", "all"] as const).map((period) => (
              <TabsContent className="m-0 min-w-0" key={period} value={period}>
                <ul className="divide-y divide-dashed">
                  {portfolio(period, local).map((asset) => (
                    <li
                      key={asset.symbol}
                      className="flex items-center gap-2.5 py-3.5 first:pt-0 last:pb-0 max-[360px]:gap-2"
                    >
                      <InitialTile name={asset.name} color={asset.color} circle small />
                      <div className="min-w-0 flex-1">
                        <div className="text-base leading-5 font-medium">{asset.name}</div>
                        <div className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
                          <span>{usd(asset.cents / 100, asset.cents < 100000)}</span>
                          <Delta value={asset.change} />
                        </div>
                      </div>
                      <div className="min-w-0 text-right break-words tabular-nums max-[400px]:max-w-[43%]">
                        <div className="text-base leading-5 font-medium wrap-anywhere">
                          {usd(asset.value, asset.value % 1 !== 0)}
                        </div>
                        <div className="text-muted-foreground wrap-anywhere">
                          {quantity.format(asset.amount)} {asset.symbol}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </TabsContent>
            ))}
          </FramePanel>
          <FramePanel fit className="space-y-2 p-3.5">
            {undo && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground" role="status">
                  {undo.symbol} updated locally.
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setLocal(undo.before);
                    setUndo(null);
                    addButton.current?.focus();
                  }}
                >
                  <Undo2 /> Undo
                </Button>
              </div>
            )}
            <Dialog
              open={open}
              onOpenChange={(next) => {
                if (next) {
                  setAmount("");
                  setInvalid(false);
                }
                setOpen(next);
              }}
            >
              <DialogTrigger asChild>
                <Button type="button" className="w-full" ref={addButton} variant="outline">
                  <ExternalLink />
                  Add Asset
                </Button>
              </DialogTrigger>
              <DialogSurface
                id={1}
                title="Add Asset"
                description="Add a sample holding to both periods. No trade or wallet connection is made."
                footer={
                  <>
                    <DialogClose asChild>
                      <Button type="button" variant="outline">
                        Cancel
                      </Button>
                    </DialogClose>
                    <Button type="submit" form={id}>
                      Add holding
                    </Button>
                  </>
                }
              >
                <form
                  id={id}
                  className="space-y-4"
                  noValidate
                  onSubmit={(event) => {
                    event.preventDefault();
                    const next = addHolding(local, symbol, amount);
                    if (!next) {
                      setInvalid(true);
                      amountInput.current?.focus();
                      return;
                    }
                    setUndo({ before: local, symbol });
                    setLocal(next);
                    setOpen(false);
                  }}
                >
                  <Field>
                    <FieldLabel htmlFor={id + "-symbol"}>Asset</FieldLabel>
                    <Select
                      value={symbol}
                      onValueChange={(value) => {
                        const selected = quotes.find((row) => row.symbol === value);
                        if (selected) {
                          setSymbol(selected.symbol);
                          setInvalid(false);
                        }
                      }}
                    >
                      <SelectTrigger id={id + "-symbol"} aria-label="Asset" className="w-full">
                        <SelectValue>
                          {quotes.find((q) => q.symbol === symbol)?.name} ({symbol})
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="reui-reference" position="popper">
                        {quotes.map((quote) => (
                          <SelectItem value={quote.symbol} key={quote.symbol}>
                            {quote.name} ({quote.symbol})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field data-invalid={invalid}>
                    <FieldLabel htmlFor={id + "-amount"}>Quantity</FieldLabel>
                    <Input
                      id={id + "-amount"}
                      ref={amountInput}
                      value={amount}
                      onChange={(event) => {
                        setInvalid(false);
                        setAmount(event.target.value);
                      }}
                      type="text"
                      inputMode="decimal"
                      maxLength={20}
                      autoComplete="off"
                      aria-invalid={invalid}
                      aria-describedby={invalid ? id + "-error" : undefined}
                    />
                    {invalid && (
                      <FieldError id={id + "-error"}>
                        Use a positive quantity with up to six decimal places and 100,000 units
                        total.
                      </FieldError>
                    )}
                  </Field>
                </form>
              </DialogSurface>
            </Dialog>
          </FramePanel>
        </Frame>
      </Tabs>
    </ListSurface>
  );
}
