import { useId, useState, type ReactNode } from "react";
import { CircleDollarSign, Route, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameHeader, FrameTitle, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field, FieldLabel } from "@/components/ui/field";
import { DashboardDialog } from "../application/dash-shared";
import { InvoiceSelect } from "./grid-advanced-invoice-manager-controls";
import { invoiceDate, invoiceMoney } from "./grid-advanced-invoice-manager-model";
import { RecordSheet } from "./ops-record";
import {
  budgets,
  createSpend,
  initialTokenDraft,
  tokenCount,
  tokenPools,
  tokenPrompts,
  tokenProvider,
  tokenPrompt,
  type TokenSpend,
} from "./ops-spend-model";

export function NewUsage({
  rows,
  returnTo,
  close,
  save,
}: {
  rows: TokenSpend[];
  returnTo: HTMLElement | null;
  close: () => void;
  save: (entry: TokenSpend) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(initialTokenDraft);
  const [error, setError] = useState("");
  return (
    <RecordSheet
      title="Add Usage Entry"
      description="Add a local entry to the token ledger."
      returnTo={returnTo}
      close={close}
      footer={
        <>
          <Button
            variant="outline"
            onClick={() => {
              setDraft(initialTokenDraft);
              setError("");
            }}
          >
            Reset
          </Button>
          <Button type="submit" form={id}>
            Add Entry
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-4"
        id={id}
        onSubmit={(event) => {
          event.preventDefault();
          const next = createSpend(rows, draft);
          if (typeof next === "string") {
            setError(next);
            return;
          }
          save(next);
        }}
      >
        <InvoiceSelect
          field
          label="Provider"
          value={draft.provider}
          onChange={(provider) => setDraft({ ...draft, provider })}
          options={tokenPools.map((pool) => ({ value: pool.id, label: pool.name }))}
        />
        <InvoiceSelect
          field
          label="Prompt"
          value={draft.prompt}
          onChange={(prompt) => setDraft({ ...draft, prompt })}
          options={tokenPrompts.map((item) => ({ value: item.id, label: item.name }))}
        />
        {(["input", "output"] as const).map((field) => (
          <Field key={field}>
            <FieldLabel htmlFor={id + field}>
              {field === "input" ? "Input Tokens" : "Output Tokens"}
            </FieldLabel>
            <Input
              id={id + field}
              inputMode="numeric"
              value={draft[field]}
              onChange={(event) => {
                setDraft({ ...draft, [field]: event.target.value });
                setError("");
              }}
            />
          </Field>
        ))}
        <InvoiceSelect
          field
          label="Budget State"
          value={draft.budget}
          onChange={(budget) => setDraft({ ...draft, budget })}
          options={budgets.map((value) => ({ value, label: value }))}
        />
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
      </form>
    </RecordSheet>
  );
}

export function UsageDetail({
  entry,
  returnTo,
  close,
}: {
  entry: TokenSpend;
  returnTo: HTMLElement | null;
  close: () => void;
}) {
  const pool = tokenProvider(entry);
  const prompt = tokenPrompt(entry);
  const notes = [
    [pool.id, pool.team + " owns this provider route."],
    [
      tokenCount(entry.input + entry.output) + " Tokens",
      tokenCount(entry.input) + " input · " + tokenCount(entry.output) + " output",
    ],
    [
      invoiceMoney(entry.cents, "USD", true),
      entry.cap +
        "% of the " +
        invoiceMoney(Math.round((100 * entry.cents) / entry.cap), "USD", true) +
        " daily cap",
    ],
    [prompt.id, prompt.name + " · " + invoiceDate(entry.date)],
    [
      "BUD-" + pool.id.slice(-4),
      entry.budget === "Pending Invoice"
        ? "Finance will review this entry before closing."
        : "The sampling rule checks this route against its daily allowance.",
    ],
    ["Review Path", "Finance verifies spend and the safety team reviews the prompt checks."],
  ];
  return (
    <RecordSheet
      title={entry.id}
      description={pool.name + " · " + prompt.name}
      returnTo={returnTo}
      close={close}
      footer={
        <Button variant="outline" onClick={close}>
          Close
        </Button>
      }
    >
      <Badge variant="outline">{entry.budget}</Badge>
      <div className="divide-y rounded-lg border">
        {notes.map(([title, detail]) => (
          <div key={title} className="space-y-1 p-3">
            <div className="font-medium">{title}</div>
            <p className="text-muted-foreground">{detail}</p>
          </div>
        ))}
      </div>
    </RecordSheet>
  );
}

function FollowRow({
  title,
  tag,
  note,
  icon: Icon,
  children,
}: {
  title: string;
  tag: string;
  note: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-3 px-3 py-3">
      <div className="flex min-w-0 flex-auto items-start gap-2.5">
        <IconTile variant="frame" className="shrink-0 text-muted-foreground">
          <Icon />
        </IconTile>
        <div className="min-w-0 space-y-0.5 text-sm">
          <div className="flex flex-wrap items-center gap-2 font-medium">
            {title}
            <Badge
              variant={
                tag === "Finance" || tag === "Queued"
                  ? "warning-light"
                  : tag === "Covered"
                    ? "success-light"
                    : tag === "Active" || tag.includes("%")
                      ? "focus-light"
                      : "secondary"
              }
            >
              {tag}
            </Badge>
          </div>
          <p className="text-muted-foreground">{note}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

export function FollowUps({ inspect }: { inspect: (index: number, anchor: HTMLElement) => void }) {
  const [flags, setFlags] = useState<Record<string, boolean>>({
    "Cap Watch": true,
    "Batch Limit": true,
    "Owner Digest": true,
    "Backup Route": true,
    "Safety Check": false,
  });
  const [sent, setSent] = useState(false);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  function toggle(label: string) {
    return (
      <Switch
        checked={flags[label]}
        aria-label={label}
        onCheckedChange={(checked) => setFlags({ ...flags, [label]: checked })}
      />
    );
  }
  function action(index: number, label: string) {
    return (
      <Button variant="outline" size="sm" onClick={(event) => inspect(index, event.currentTarget)}>
        {label}
      </Button>
    );
  }
  const panels = [
    {
      title: "Review Routing",
      content: (
        <>
          <FollowRow
            title="Invoice Hold"
            tag="Finance"
            note="Inez reviews BUD-3312."
            icon={CircleDollarSign}
          >
            {action(0, "Open")}
          </FollowRow>
          <FollowRow title="Cap Watch" tag="83% cap" note="Watch the Beacon route." icon={Route}>
            {toggle("Cap Watch")}
          </FollowRow>
          <FollowRow
            title="Batch Limit"
            tag="57% cap"
            note="Ellis reviews overnight costs."
            icon={CircleDollarSign}
          >
            {toggle("Batch Limit")}
          </FollowRow>
        </>
      ),
    },
    {
      title: "Evidence Checks",
      content: (
        <>
          <FollowRow
            title="SAFE-1730"
            tag="Covered"
            note="Guardrail results are attached."
            icon={ShieldCheck}
          >
            {action(1, "Review")}
          </FollowRow>
          <FollowRow
            title="Owner Digest"
            tag="2 owners"
            note="Inez and Jai receive updates."
            icon={Users}
          >
            {toggle("Owner Digest")}
          </FollowRow>
          <FollowRow
            title="Prompt Log"
            tag="Stored"
            note="PRM-6210 changes are archived."
            icon={ShieldCheck}
          >
            {action(0, "Open")}
          </FollowRow>
        </>
      ),
    },
    {
      title: "Owner Handoff",
      content: (
        <>
          <FollowRow
            title="Nora Review"
            tag={sent ? "Queued" : "Today"}
            note="Replies fit the daily budget."
            icon={Users}
          >
            <Button variant="outline" size="sm" onClick={(event) => setAnchor(event.currentTarget)}>
              {sent ? "View" : "Send"}
            </Button>
          </FollowRow>
          <FollowRow
            title="Backup Route"
            tag={flags["Backup Route"] ? "Active" : "Paused"}
            note="Track fallback costs."
            icon={Route}
          >
            {toggle("Backup Route")}
          </FollowRow>
          <FollowRow
            title="Safety Check"
            tag={flags["Safety Check"] ? "Active" : "Queued"}
            note="Review finance wording."
            icon={ShieldCheck}
          >
            {toggle("Safety Check")}
          </FollowRow>
        </>
      ),
    },
  ];
  return (
    <div className="mt-3 grid gap-3 lg:grid-cols-3">
      {panels.map((panel) => (
        <Frame key={panel.title} className="min-w-0">
          <FrameHeader className="px-3 py-1.5">
            <FrameTitle>{panel.title}</FrameTitle>
          </FrameHeader>
          <FramePanel className="divide-y p-0">{panel.content}</FramePanel>
        </Frame>
      ))}
      {anchor && (
        <DashboardDialog
          title="Owner handoff"
          description="This preview keeps the handoff on this page. No message will be sent."
          onClose={() => setAnchor(null)}
          returnTo={anchor}
        >
          <p className="text-sm">
            {sent
              ? "Review queued locally for Nora Quinn."
              : "Queue the support budget review for Nora Quinn?"}
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAnchor(null)}>
              Close
            </Button>
            <Button
              onClick={() => {
                setSent(!sent);
                setAnchor(null);
              }}
            >
              {sent ? "Undo handoff" : "Queue handoff"}
            </Button>
          </div>
        </DashboardDialog>
      )}
    </div>
  );
}
