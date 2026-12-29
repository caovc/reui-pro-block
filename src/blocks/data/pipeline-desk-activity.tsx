import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, Mail, MessageSquareText, Send, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { invoiceDate } from "./grid-advanced-invoice-manager-model";
import { cn } from "@/lib/utils";
import { FinanceSelect } from "./grid-advanced-finance-controls";
import { Initial, StageBadge } from "./pipeline-common";
import { type DeskDeal, post, totals, ownerBook, age, stale } from "./pipeline-desk-model";
import {
  deskTeam,
  dollars,
  probability,
  closed,
  selectOptions,
  type Touch,
} from "./pipeline-record-model";

const channels = { Email: Mail, Note: MessageSquareText, Call: Smartphone };
const kinds = ["Email", "Note", "Call"] as const;
const filters = ["All Types", "Emails", "Calls", "Notes"] as const;
export type ActivityRequest = { kind: Touch; ticket: number };
type Props = {
  deal: DeskDeal;
  deals: DeskDeal[];
  request?: ActivityRequest;
  change: (deal: DeskDeal) => void;
  open: (id: string) => void;
  back: () => void;
  visible: boolean;
};
function History({ deal, filter }: { deal: DeskDeal; filter: string }) {
  const log = useRef<HTMLDivElement>(null);
  const messages = deal.messages.filter(
    (message) => filter === filters[0] || filter === message.kind + "s",
  );
  const dates = Array.from(new Set(messages.map((m) => m.date)));
  useLayoutEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [deal.id, filter, messages.length]);
  return (
    <div
      ref={log}
      className="min-h-0 flex-1 space-y-3 overflow-auto overscroll-contain p-3 text-sm"
    >
      {!messages.length && (
        <p className="text-center text-muted-foreground">No matching activity.</p>
      )}
      {dates.map((date) => (
        <section key={date} aria-label={date}>
          <h3 className="mb-1.5 text-xs font-medium text-muted-foreground">{date}</h3>
          <ul className="space-y-2">
            {messages
              .filter((m) => m.date === date)
              .map((message, i) => {
                const Icon = channels[message.kind];
                return (
                  <li key={i} className="rounded-xl border p-2.5">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="rounded-lg border p-1.5">
                        <Icon className="size-4" />
                      </span>
                      <span className="font-medium">{message.kind}</span>
                      <span className="ms-auto">{message.time}</span>
                    </div>
                    <p className="my-2 whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere]">
                      {message.body}
                    </p>
                    <div className="flex items-center gap-1.5 text-xs">
                      <Initial name={message.from} className="size-5" />
                      {message.from}
                      {deskTeam.includes(message.from) && (
                        <span className="text-muted-foreground">
                          · {message.from === deskTeam[1] ? "Sales Manager" : "Enterprise AE"}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function DeskActivity({ deal, deals, request, change, open, back, visible }: Props) {
  const [tab, setTab] = useState("Activity");
  const [kind, setKind] = useState<Touch>(request?.kind ?? "Email");
  const [drafts, setDrafts] = useState({ Email: "", Note: "", Call: "" });
  const [filter, setFilter] = useState<(typeof filters)[number]>("All Types");
  const [ticket, setTicket] = useState(request?.ticket);
  const area = useRef<HTMLTextAreaElement>(null);
  if (request && ticket !== request.ticket) {
    setTicket(request.ticket);
    setTab("Activity");
    setKind(request.kind);
    setFilter("All Types");
  }
  useLayoutEffect(() => {
    if (ticket !== undefined) area.current?.focus();
  }, [ticket]);
  const who = deal.account.contact;
  const book = ownerBook(deals, deal);
  const lines = book.others;
  function submit() {
    const revised = post(
      deal,
      kind,
      drafts[kind],
      new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
    );
    if (revised === deal) return;
    change(revised);
    setDrafts({ ...drafts, [kind]: "" });
    setFilter("All Types");
    area.current?.focus();
    toast.success("Activity logged in this preview. Nothing was sent.");
  }
  return (
    <aside
      aria-label="Deal activity"
      className={cn("min-h-0 min-w-0 flex-col border-s xl:flex", visible ? "flex" : "hidden")}
    >
      <div className="flex h-11 shrink-0 items-center gap-2 px-3">
        <Button
          variant="ghost"
          size="icon-xs"
          className="xl:hidden"
          aria-label="Back to deals"
          onClick={back}
        >
          <ArrowLeft />
        </Button>
        <Initial name={who} />
        <h2 className="truncate text-sm font-medium">{who}</h2>
        <span className="truncate text-xs text-muted-foreground">
          Last touch {deal.messages.at(-1)?.time ?? "—"}
        </span>
      </div>
      <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col gap-0">
        <div className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-x-2 border-b px-3">
          <TabsList aria-label="Activity views" className="gap-2 bg-transparent p-0">
            {["Activity", "Owner Pipeline"].map((name) => (
              <TabsTrigger
                key={name}
                value={name}
                className="h-11 rounded-none border-b-2 border-transparent px-0.5 text-xs shadow-none data-active:border-b-foreground data-active:bg-transparent data-active:shadow-none sm:text-sm"
              >
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
          {tab === "Activity" && (
            <FinanceSelect
              value={filter}
              options={selectOptions(filters)}
              label="Filter activity"
              onChange={setFilter}
              className="h-7 w-[6.4rem] text-xs"
            />
          )}
        </div>
        <TabsContent
          value="Activity"
          className="flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden"
        >
          <History key={visible ? 1 : 0} filter={filter} deal={deal} />
          <div className="shrink-0 border-t p-3">
            <div className="rounded-xl border bg-muted/40 p-2 text-xs">
              <p className="text-muted-foreground">
                {kind === "Note"
                  ? "Visible to the deal team"
                  : (kind === "Call" ? "Call with " : "To ") + who}
              </p>
              <Textarea
                aria-label={kind + " message"}
                ref={area}
                value={drafts[kind]}
                maxLength={2000}
                onChange={(e) => setDrafts({ ...drafts, [kind]: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    submit();
                  }
                }}
                placeholder={
                  kind === "Email"
                    ? "Write to " + who.split(" ")[0]
                    : kind === "Note"
                      ? "Add an internal note"
                      : "What was agreed on the call?"
                }
                className="my-1 h-16 min-h-16 resize-none border-0 bg-transparent px-0 shadow-none focus-visible:ring-1 dark:bg-transparent"
              />
              <div className="flex flex-wrap items-center justify-between gap-1">
                <div
                  role="group"
                  aria-label="Activity type"
                  className="flex rounded-lg border bg-background"
                >
                  {kinds.map((k) => {
                    const Icon = channels[k];
                    return (
                      <Button
                        key={k}
                        variant="ghost"
                        size="sm"
                        className="h-7 gap-1 px-1.5 text-xs text-muted-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
                        aria-pressed={kind === k}
                        onClick={() => {
                          setKind(k);
                          area.current?.focus();
                        }}
                      >
                        <Icon className="size-3.5" />
                        {k}
                      </Button>
                    );
                  })}
                </div>
                <Button
                  size="sm"
                  className="h-7 gap-1 px-2 text-xs"
                  disabled={!drafts[kind].trim()}
                  onClick={submit}
                >
                  <Send className="size-3.5" />
                  {kind === "Email" ? "Send" : kind === "Note" ? "Save" : "Log"}
                </Button>
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground">
                Local preview only. Nothing is sent.
              </p>
            </div>
          </div>
        </TabsContent>
        <TabsContent
          value="Owner Pipeline"
          className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3 text-sm"
        >
          <h3 className="flex items-center gap-2 font-medium">
            <Initial name={deal.owner} />
            {deal.owner}
          </h3>
          <dl className="grid grid-cols-2 gap-3 rounded-xl border p-3">
            {[
              ["Open, " + book.count + " deals", dollars(book.total)],
              ["Weighted", dollars(book.weighted)],
            ].map(([name, value]) => (
              <div key={name}>
                <dt className="text-xs text-muted-foreground">{name}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          {!lines.length && <p className="text-muted-foreground">No other deals for this owner.</p>}
          <ul className="space-y-2" aria-label={"Other deals owned by " + deal.owner}>
            {lines.map((row) => (
              <li key={row.id}>
                <button
                  className="block w-full rounded-xl border p-3 text-left hover:bg-muted"
                  onClick={() => open(row.id)}
                >
                  <span className="flex justify-between gap-2">
                    <span>{row.account.company}</span>
                    {dollars(totals(row).total)}
                  </span>
                  <span className="mb-2 block text-xs text-muted-foreground [overflow-wrap:anywhere]">
                    {row.plan}
                  </span>
                  <span
                    className={cn(
                      "mb-1 block text-xs",
                      stale(row) ? "text-warning-foreground" : "text-muted-foreground",
                    )}
                  >
                    {closed(row.stage)
                      ? row.stage
                      : (stale(row) ? "Stalled" : "On track") + ", " + age(row) + " days in stage"}
                  </span>
                  <span className="mb-2 block text-xs text-muted-foreground">
                    {closed(row.stage) ? "Closed" : "Closes"} {invoiceDate(row.close)} · Last touch{" "}
                    {row.messages.at(-1)?.date ?? "—"}
                  </span>
                  <span className="mb-2 flex justify-between gap-1 text-xs">
                    <StageBadge stage={row.stage} />
                    {probability[row.stage]}% win
                  </span>
                  <Progress
                    aria-label={row.account.company + " win probability"}
                    value={probability[row.stage]}
                  />
                </button>
              </li>
            ))}
          </ul>
        </TabsContent>
      </Tabs>
    </aside>
  );
}
