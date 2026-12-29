import { useEffect, useRef, useState } from "react";
import { PanelRight, Plus, Search, X } from "lucide-react";
import { toast } from "sonner";
import type { BlockProps } from "@/data/types";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { cn } from "@/lib/utils";
import { DashboardDialog } from "../application/dash-shared";
import { ExampleConfirmation } from "../application/preferences-keys-confirm";
import { FinanceSelect } from "./grid-advanced-finance-controls";
import { invoiceDate } from "./grid-advanced-invoice-manager-model";
import { Initial, StageBadge } from "./pipeline-common";
import {
  amountCents,
  accounts,
  createDeskDeal,
  filterDesk,
  setupDesk,
  totals,
  type DeskDeal,
} from "./pipeline-desk-model";
import {
  closed,
  dollars,
  salesStages,
  selectOptions,
  type Stage,
  type Touch,
} from "./pipeline-record-model";
import { DeskDetail } from "./pipeline-desk-detail";
import { DeskActivity, type ActivityRequest } from "./pipeline-desk-activity";

function AddDeal({
  anchor,
  submit,
  close,
}: {
  anchor: HTMLElement | null;
  submit: (row: DeskDeal) => void;
  close: () => void;
}) {
  const [account, setAccount] = useState(accounts[0].company);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [check, setCheck] = useState(false);
  const cents = amountCents(amount);
  return (
    <DashboardDialog
      title="New Deal"
      description="Starts in Qualified, owned by you."
      returnTo={anchor}
      onClose={close}
    >
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setCheck(true);
          if (!name.trim() || !cents) return;
          submit(
            createDeskDeal(
              "",
              accounts.find((row) => row.company === account) ?? accounts[0],
              name,
              cents,
            ),
          );
        }}
      >
        <FinanceSelect
          field
          label="Account"
          options={selectOptions(accounts.map((a) => a.company))}
          value={account}
          onChange={setAccount}
        />
        <Field>
          <FieldLabel htmlFor="desk-deal-name">Deal Name</FieldLabel>
          <Input
            id="desk-deal-name"
            value={name}
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
            placeholder="Growth Plan, 20 seats"
            aria-invalid={check && !name.trim()}
          />
          {check && !name.trim() && <FieldError>Enter a deal name.</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor="desk-amount">Amount</FieldLabel>
          <InputGroup>
            <InputGroupAddon>$</InputGroupAddon>
            <InputGroupInput
              id="desk-amount"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="18,000"
              inputMode="decimal"
              aria-invalid={check && !cents}
            />
          </InputGroup>
          {check && !cents && (
            <FieldError>Enter an amount from $0.01 to $99,999,999.99.</FieldError>
          )}
        </Field>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit">Create Deal</Button>
        </div>
      </form>
    </DashboardDialog>
  );
}

export default function PipelineDesk({ block }: BlockProps) {
  const [deals, setDeals] = useState(setupDesk);
  const [selected, setSelected] = useState(deals[0].id);
  const [screen, setScreen] = useState<"queue" | "detail" | "activity">("queue");
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState<Stage | "All Stages">("All Stages");
  const [search, setSearch] = useState(false);
  const [request, setRequest] = useState<ActivityRequest>();
  const [add, setAdd] = useState<HTMLElement | null>(null);
  const [remove, setRemove] = useState<{ trigger: HTMLElement | null }>();
  const seq = useRef(4822);
  const create = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const lens = useRef<HTMLButtonElement>(null);
  const area = useRef<HTMLElement>(null);
  const deal = deals.find((row) => row.id === selected) ?? deals[0];
  const rows = filterDesk(deals, stage, query);
  function find() {
    setScreen("queue");
    setSearch(true);
    requestAnimationFrame(() => input.current?.focus());
  }
  function cancelSearch() {
    setQuery("");
    setSearch(false);
    requestAnimationFrame(() => lens.current?.focus());
  }
  useEffect(() => {
    function listen(event: KeyboardEvent) {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k" &&
        !document.querySelector('[role="dialog"],[role="alertdialog"]')
      ) {
        event.preventDefault();
        find();
      }
    }
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);
  function open(id: string) {
    setSelected(id);
    setRequest(undefined);
    setScreen("detail");
    requestAnimationFrame(() => {
      if (!window.matchMedia("(min-width: 80rem)").matches)
        area.current?.querySelector<HTMLElement>('[aria-label="Deal detail"] button')?.focus();
    });
  }
  function activity(kind?: Touch) {
    setScreen("activity");
    if (kind) setRequest((previous) => ({ kind, ticket: (previous?.ticket ?? 0) + 1 }));
    else
      requestAnimationFrame(() =>
        area.current?.querySelector<HTMLElement>('[aria-label="Deal activity"] button')?.focus(),
      );
  }
  function back() {
    setScreen("queue");
    requestAnimationFrame(() =>
      (area.current?.querySelector<HTMLElement>('[aria-current="true"]') ?? lens.current)?.focus(),
    );
  }
  function change(next: DeskDeal) {
    setDeals((all) => all.map((row) => (row.id === next.id ? next : row)));
  }
  function insert(row: DeskDeal) {
    const id = "DEAL-" + seq.current++;
    setDeals([{ ...row, id }, ...deals]);
    setStage("All Stages");
    setQuery("");
    setSearch(false);
    setAdd(null);
    open(id);
    toast.success("Deal added to this preview.");
  }
  return (
    <main
      ref={area}
      className="reui-reference grid h-dvh min-h-0 min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] bg-background text-sm xl:grid-cols-[20rem_minmax(0,1fr)_22rem]"
      aria-label="Deal desk"
    >
      <h1 className="sr-only">{block.name}</h1>
      <aside
        aria-label="Deal queue"
        className={cn(
          "min-h-0 min-w-0 flex-col border-e xl:flex",
          screen === "queue" || !deal ? "flex" : "hidden",
        )}
      >
        <div className="flex h-11 shrink-0 items-center gap-2 px-3">
          <h2 className="font-semibold">Deals</h2>
          <span className="me-auto text-xs text-muted-foreground">{rows.length}</span>
          {deal && (
            <Button variant="outline" size="sm" className="xl:hidden" onClick={() => activity()}>
              <PanelRight />
              Activity
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-xs"
            ref={lens}
            aria-label="Search deals"
            title="Search deals (⌘K)"
            aria-expanded={search}
            onClick={() => (search ? cancelSearch() : find())}
          >
            <Search />
          </Button>
          <Button
            ref={create}
            variant="ghost"
            size="icon-xs"
            aria-label="New deal"
            onClick={(e) => setAdd(e.currentTarget)}
          >
            <Plus />
          </Button>
        </div>
        {search && (
          <div className="flex items-center gap-2 px-3 pb-1">
            <Input
              ref={input}
              type="search"
              aria-label="Search deal records"
              placeholder="Search deals..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  cancelSearch();
                } else if (e.key === "Enter" && rows.length) open(rows[0].id);
              }}
            />
            <Button aria-label="Close search" size="icon-xs" variant="ghost" onClick={cancelSearch}>
              <X />
            </Button>
          </div>
        )}
        <div className="flex h-11 shrink-0 items-center border-b px-3">
          <FinanceSelect
            label="Filter by stage"
            value={stage}
            options={selectOptions(["All Stages", ...salesStages] as const)}
            onChange={setStage}
            className="h-7"
          />
        </div>
        <ul aria-label="Deals" className="min-h-0 flex-1 space-y-2 overflow-auto p-3">
          {rows.map((row) => (
            <li key={row.id}>
              <button
                className="flex w-full items-start gap-2 rounded-xl border border-transparent px-2 py-1.5 text-left hover:bg-muted/40 aria-current:border-border aria-current:bg-muted/45"
                aria-current={row.id === deal?.id ? "true" : undefined}
                onClick={() => open(row.id)}
              >
                <Initial name={row.account.contact} className="size-8 text-lg" />
                <span className="grid min-w-0 flex-1 grid-cols-[1fr_auto] gap-x-1 text-xs leading-4">
                  <span className="truncate text-sm font-medium leading-4">
                    {row.account.company}
                  </span>
                  <span className="text-right text-sm font-medium leading-4 tabular-nums">
                    {dollars(totals(row).total)}
                  </span>
                  <span className="truncate text-muted-foreground">{row.plan}</span>
                  <span className="text-right text-muted-foreground">
                    {closed(row.stage) ? "Closed" : "Closes"} {invoiceDate(row.close)}
                  </span>
                  <span className="col-span-2 mt-1">
                    <StageBadge stage={row.stage} />
                  </span>
                </span>
              </button>
            </li>
          ))}
          {!rows.length && (
            <li className="p-3 text-center text-muted-foreground">No matching deals.</li>
          )}
        </ul>
      </aside>
      {deal ? (
        <>
          <DeskDetail
            key={"detail" + deal.id}
            deal={deal}
            visible={screen === "detail"}
            back={back}
            activity={activity}
            change={change}
            clone={() => insert({ ...deal, plan: deal.plan + " (copy)", messages: [] })}
            remove={(trigger) => setRemove({ trigger })}
          />
          <DeskActivity
            key={"conversation" + deal.id}
            deal={deal}
            deals={deals}
            request={request}
            change={change}
            visible={screen === "activity"}
            open={open}
            back={back}
          />
        </>
      ) : (
        <div className="col-span-2 hidden place-items-center xl:grid">
          <Button variant="outline" onClick={(e) => setAdd(e.currentTarget)}>
            Create a deal
          </Button>
        </div>
      )}
      {add && <AddDeal anchor={add} submit={insert} close={() => setAdd(null)} />}
      {remove && deal && (
        <ExampleConfirmation
          title="Delete Deal"
          description={"Remove " + deal.plan + " from the local queue?"}
          label="Delete Deal"
          destructive
          anchor={remove.trigger}
          fallback={create}
          close={() => setRemove(undefined)}
          apply={() => {
            const remaining = deals.filter((row) => row.id !== deal.id);
            setDeals(remaining);
            setSelected(remaining[0]?.id ?? "");
            setRequest(undefined);
            setScreen("queue");
          }}
        />
      )}
    </main>
  );
}
