import { useState } from "react";
import { Trash2, Funnel } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { addStage, type Board, type CardData } from "../application/board-model";
import { Signal } from "../application/board-ui";
import { DashboardDialog } from "../application/dash-shared";
import { Choice, DateChoice } from "../application/wizard-billing-fields";
import { Quantity } from "./pipeline-common";
import {
  dealIssue,
  executives,
  noFilter,
  riskTones,
  saveRisk,
  severities,
  severity,
  windows,
  type RiskFilter,
} from "./pipeline-risk-model";

export function RiskFilters({
  current,
  change,
}: {
  current: RiskFilter;
  change: (value: RiskFilter) => void;
}) {
  const [open, setOpen] = useState(false);
  const count = [
    current.owner,
    current.choice,
    current.query,
    current.period !== noFilter.period,
  ].filter(Boolean).length;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button size="sm" variant="outline" aria-label="Filters">
          <Funnel />
          Filters{count > 0 && " (" + count + ")"}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label="Deal filters"
        className="reui-reference max-h-[min(35rem,85dvh)] w-72 max-w-[calc(100vw-1rem)] space-y-3 overflow-y-auto p-3 text-sm"
      >
        <h3 className="font-semibold">Deal filters</h3>
        <Field>
          <FieldLabel htmlFor="deal-query">Search deals</FieldLabel>
          <Input
            id="deal-query"
            value={current.query}
            onChange={(event) => change({ ...current, query: event.target.value })}
          />
        </Field>
        <Choice
          label="Risk"
          value={current.choice || "Any risk"}
          options={["Any risk", ...severities]}
          change={(next) => change({ ...current, choice: next === "Any risk" ? "" : next })}
        />
        <Choice
          label="Owner"
          value={current.owner || "All owners"}
          options={["All owners", ...executives]}
          change={(next) => change({ ...current, owner: next === "All owners" ? "" : next })}
        />
        <Choice
          label="Close window"
          value={current.period}
          options={windows}
          change={(period) => change({ ...current, period })}
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" disabled={!count} onClick={() => change(noFilter)}>
            Reset filters
          </Button>
          <Button size="sm" onClick={() => setOpen(false)}>
            Done
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
type Actions = {
  board: Board;
  trigger: HTMLElement;
  close: () => void;
  commit: (next: Board, message: string) => void;
};
export function StageForm({ board, trigger, close, commit }: Actions) {
  const [name, set] = useState("");
  const [tried, attempt] = useState(false);
  const result = addStage(board, name);
  return (
    <DashboardDialog
      title="Add Stage"
      description="Add a column to the local deal board."
      returnTo={trigger}
      onClose={close}
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          attempt(true);
          if (result !== board) commit(result, "Added " + name.trim() + ".");
        }}
      >
        <Field>
          <FieldLabel htmlFor="stage-title">Stage name</FieldLabel>
          <Input
            id="stage-title"
            value={name}
            maxLength={40}
            aria-invalid={tried && result === board}
            onChange={(event) => set(event.target.value)}
          />
          {tried && result === board && (
            <span role="alert" className="text-sm text-destructive">
              Enter a unique stage name.
            </span>
          )}
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit">Add Stage</Button>
        </div>
      </form>
    </DashboardDialog>
  );
}
export type RiskRequest = { lane: string; item: CardData; editing: boolean };
export function DealForm({
  board,
  request,
  trigger,
  close,
  commit,
  ask,
}: { request: RiskRequest; ask: (button: HTMLButtonElement) => void } & Actions) {
  const [item, set] = useState(request.item);
  const [lane, place] = useState(request.lane);
  const [tried, attempt] = useState(false);
  const issue = dealIssue(item);
  const label = severity(Number(item.confidence));
  const names = Object.keys(board.columns).map((id) => board.stages[id].name);
  function patch(changes: Record<string, string>) {
    set((old) => ({ ...old, ...changes }));
  }
  return (
    <DashboardDialog
      title={request.editing ? "Edit Deal" : "New Deal"}
      description="Only this local preview changes. Confidence determines risk."
      returnTo={trigger}
      onClose={close}
    >
      <form
        className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          attempt(true);
          if (issue) return;
          commit(saveRisk(board, lane, item), "Saved " + item.title.trim() + ".");
        }}
      >
        <Field className="sm:col-span-2">
          <FieldLabel htmlFor="account-name">Account name</FieldLabel>
          <Input
            id="account-name"
            maxLength={80}
            value={item.title}
            aria-invalid={tried && !item.title.trim()}
            onChange={(e) => patch({ title: e.target.value })}
          />
        </Field>
        <Choice
          label="Stage"
          value={board.stages[lane].name}
          options={names}
          change={(name) => {
            const selected = Object.keys(board.columns).find(
              (id) => board.stages[id].name === name,
            );
            if (selected) place(selected);
          }}
        />
        <Choice
          label="Owner"
          value={item.owner}
          options={executives}
          change={(owner) => patch({ owner })}
        />
        <Quantity
          label="Amount"
          max={99999999}
          value={Number(item.amount)}
          change={(v) => patch({ amount: String(v) })}
        />
        <DateChoice label="Close date" value={item.date} change={(date) => patch({ date })} />
        <Quantity
          label="Confidence"
          max={100}
          value={Number(item.confidence)}
          change={(v) => patch({ confidence: String(v) })}
        />
        <div className="flex items-end pb-1">
          <Signal label={label} tone={riskTones[label]} />
        </div>
        {tried && issue && (
          <span role="alert" className="text-sm text-destructive sm:col-span-2">
            {issue}
          </span>
        )}
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 sm:col-span-2">
          {request.editing && (
            <Button
              type="button"
              variant="destructive"
              size="icon"
              className="me-auto"
              aria-label="Delete deal"
              onClick={(e) => ask(e.currentTarget)}
            >
              <Trash2 />
            </Button>
          )}
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit">{request.editing ? "Save changes" : "Create Deal"}</Button>
        </div>
      </form>
    </DashboardDialog>
  );
}
