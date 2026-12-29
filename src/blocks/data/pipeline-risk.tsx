// ReUI Kanban handles pointer and keyboard moves. Use the application board model to
// reconcile filtered drag results, including cards that are currently out of view.
import { useRef, useState } from "react";
import {
  CalendarClock,
  ChartNoAxesColumn,
  CircleDollarSign,
  Plus,
  Redo2,
  Undo2,
} from "lucide-react";
import { PipelineNotice } from "./pipeline-common";
import { Badge } from "@/components/reui/badge";
import { IconStack } from "@/components/reui/icon-stack";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { palette } from "../application/board-definition";
import {
  commitOrder,
  historyFor,
  locate,
  record,
  removeCard,
  rewind,
  type Board,
  type CardData,
} from "../application/board-model";
import { Meter, Person, Signal } from "../application/board-ui";
import { ExampleConfirmation } from "../application/preferences-keys-confirm";
import { invoiceDate } from "./grid-advanced-invoice-manager-model";
import { DealLanes } from "./pipeline-lanes";
import { initials } from "./pipeline-record-model";
import { DealForm, RiskFilters, StageForm, type RiskRequest } from "./pipeline-risk-dialog";
import {
  daysRemaining,
  draftRisk,
  executives,
  noFilter,
  riskBoard,
  riskTones,
  roles,
  severity,
  visibleRisk,
} from "./pipeline-risk-model";
import { abbreviated } from "./pipeline-workspace-model";

const tones = [
  "text-blue-600",
  "text-emerald-600",
  "text-violet-600",
  "text-fuchsia-600",
  "text-cyan-600",
];
function DealTile({ row }: { row: CardData }) {
  const left = daysRemaining(row.date);
  const level = severity(Number(row.confidence));
  const tone = riskTones[level];
  return (
    <Card size="sm" className="gap-3 rounded-[0.875rem] px-3 py-3">
      <header className="flex h-5 items-center gap-2.5">
        <span
          aria-hidden
          className={cn(
            "inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-semibold",
            tones[executives.indexOf(row.owner)],
          )}
        >
          {initials(row.title)}
        </span>
        <strong className="min-w-0 flex-1 truncate font-medium">{row.title}</strong>
        <Signal label={level} tone={tone} />
      </header>
      <dl className="grid grid-cols-2 gap-2">
        <div className="grid h-14 grid-cols-[auto_1fr] items-start gap-x-2 rounded-[0.625rem] border px-3 py-2.5">
          <dt className="contents">
            <CircleDollarSign className="row-span-2 mt-0.5 size-3.5 text-muted-foreground" />
            <span className="col-start-2 row-start-2 text-[11px] leading-4 text-muted-foreground">
              Value
            </span>
          </dt>
          <dd className="col-start-2 row-start-1 truncate font-medium">
            {abbreviated(Number(row.amount))}
          </dd>
        </div>
        <div className="grid h-14 grid-cols-[auto_1fr] items-start gap-x-2 rounded-[0.625rem] border px-3 py-2.5">
          <dt className="contents">
            <CalendarClock className="row-span-2 mt-0.5 size-3.5 text-muted-foreground" />
            <span className="col-start-2 row-start-2 text-[11px] leading-4 text-muted-foreground">
              Close
            </span>
          </dt>
          <dd className="col-start-2 row-start-1 truncate font-medium">{invoiceDate(row.date)}</dd>
        </div>
      </dl>
      <div className="space-y-2.5">
        <p className="flex justify-between text-muted-foreground">
          Confidence <span className="font-medium text-foreground">{row.confidence}%</span>
        </p>
        <Meter label={row.title + " deal confidence"} tone={tone} value={Number(row.confidence)} />
      </div>
      <footer className="flex h-9 items-center gap-2">
        <Person name={row.owner} detail={roles[executives.indexOf(row.owner)]} />
        <span className={cn("shrink-0 text-muted-foreground", left < 0 && "text-destructive")}>
          {left < 0 ? -left + "d overdue" : left === 0 ? "Today" : left + "d left"}
        </span>
      </footer>
    </Card>
  );
}

type DialogState = { trigger: HTMLButtonElement; request?: RiskRequest };
export default function PipelineRisk({ block }: BlockProps) {
  const [book, change] = useState(() => historyFor(riskBoard()));
  const [notice, announce] = useState("");
  const [filter, setFilter] = useState(noFilter);
  const [dialog, setDialog] = useState<DialogState>();
  const [confirm, ask] = useState<HTMLButtonElement | null>(null);
  const fallback = useRef<HTMLButtonElement>(null);
  const board = book.current;
  const lanes = visibleRisk(board, filter);
  const title = (lane: string) => board.stages[lane].name;
  const visible = Object.values(lanes).flat().length;
  const first = Object.keys(lanes)[0];
  const addName = (lane: string) =>
    board.stages[lane].add || "Add " + title(lane).toLowerCase() + " deal";
  const add = (trigger: HTMLButtonElement, lane: string) =>
    setDialog({ trigger, request: { lane, item: draftRisk(board), editing: false } });
  const close = () => {
    ask(null);
    setDialog(undefined);
  };
  function commit(next: Board, message: string) {
    if (next === board) return;
    change(record(book, next));
    announce(message);
  }
  function save(next: Board, message: string) {
    commit(next, message);
    close();
    const selected = dialog?.request?.item.id;
    if (selected && !locate(visibleRisk(next, filter), selected)) setFilter(noFilter);
    if (
      !dialog?.request ||
      !dialog.request.editing ||
      dialog.request.lane !== locate(next.columns, dialog.request.item.id)?.lane
    ) {
      const key = selected || "header-" + Object.keys(next.columns).at(-1);
      requestAnimationFrame(() => {
        const el = document.getElementById("sales-" + key);
        el?.focus({ preventScroll: true });
        el?.scrollIntoView({ block: "nearest", inline: "nearest" });
      });
    }
  }
  const request = dialog?.request;
  return (
    <main
      className="reui-reference mx-auto w-full min-w-0 max-w-[80rem] px-4 py-5 text-sm sm:px-5 sm:py-7"
      aria-label="Deal Pipeline"
    >
      <h1 className="sr-only">{block.name}</h1>
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            Deal Risk Board<Badge variant="outline">{visible}</Badge>
          </h2>
          <p className="mt-0.5 text-muted-foreground">Review deals by risk and close window.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!!book.past.length && (
            <Button
              aria-label="Undo"
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                change(rewind(book));
                announce("Last change undone.");
              }}
            >
              <Undo2 />
            </Button>
          )}
          {!!book.future.length && (
            <Button
              aria-label="Redo"
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                change(rewind(book, true));
                announce("Last change restored.");
              }}
            >
              <Redo2 />
            </Button>
          )}
          <RiskFilters current={filter} change={setFilter} />
          <Button ref={fallback} size="sm" onClick={(e) => add(e.currentTarget, first)}>
            <Plus /> New Deal
          </Button>
        </div>
      </header>
      <PipelineNotice message={notice} />
      <DealLanes
        title="Deal stages"
        lanes={lanes}
        sortable
        nameOf={title}
        labelOf={(id) => title(id) + (board.stages[id].note ? ": " + board.stages[id].note : "")}
        width="w-74 gap-4 bg-transparent p-2"
        header={(id, items) => (
          <header className="flex h-7 items-center gap-2 pe-9">
            <span
              className={cn("size-2.5 shrink-0 rounded-full", palette[board.stages[id].tone].dot)}
            />
            <h3 className="min-w-0 truncate font-semibold">{title(id)}</h3>
            <Badge variant="outline" className="px-1.5">
              {items.length}
            </Badge>
            <Button
              size="icon-xs"
              variant="ghost"
              aria-label={addName(id)}
              onClick={(e) => add(e.currentTarget, id)}
              className="ms-auto text-muted-foreground opacity-0 group-hover/kanban-column:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
            >
              <Plus />
            </Button>
          </header>
        )}
        tile={(item) => <DealTile row={item} />}
        open={(item, trigger) => {
          const location = locate(board.columns, item.id);
          if (location)
            setDialog({ trigger, request: { lane: location.lane, item, editing: true } });
        }}
        commit={(after, id, destination, column) =>
          commit(
            commitOrder(board, lanes, after),
            column ? "Reordered " + title(id) + "." : "Updated " + title(destination) + ".",
          )
        }
        footer={(id, items) =>
          items.length ? null : (
            <Empty className="-mt-4 gap-2 rounded-none border border-dashed px-5 py-5">
              <EmptyHeader className="gap-1">
                <IconStack className="mb-1 h-14 w-12">
                  <ChartNoAxesColumn className="size-5" />
                </IconStack>
                <EmptyTitle className="text-sm">No Deals Here</EmptyTitle>
                <EmptyDescription className="max-w-44 text-xs leading-5">
                  {board.columns[id].length
                    ? "No deals match these filters."
                    : "Drop deals into " + title(id).toLowerCase() + " when this stage is ready."}
                </EmptyDescription>
              </EmptyHeader>
              <Button size="sm" variant="ghost" onClick={(e) => add(e.currentTarget, id)}>
                <Plus />
                {addName(id)}
              </Button>
            </Empty>
          )
        }
        after={
          <Button
            variant="secondary"
            aria-label="Add deal stage"
            className="mt-2 w-60 justify-start"
            onClick={(e) => setDialog({ trigger: e.currentTarget })}
          >
            <Plus /> Add Stage
          </Button>
        }
      />
      {dialog &&
        (request ? (
          <DealForm
            request={request}
            board={board}
            trigger={dialog.trigger}
            close={close}
            commit={save}
            ask={ask}
          />
        ) : (
          <StageForm board={board} trigger={dialog.trigger} close={close} commit={save} />
        ))}
      {confirm && request && (
        <ExampleConfirmation
          title="Delete deal"
          description={"Remove " + request.item.title + " from this local board?"}
          destructive
          anchor={confirm}
          fallback={fallback}
          close={() => ask(null)}
          label="Delete deal"
          apply={() => {
            commit(removeCard(board, request.item.id), "Deal removed.");
            close();
          }}
        />
      )}
    </main>
  );
}
