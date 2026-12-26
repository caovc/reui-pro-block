// ReUI free c-kanban-2 dynamic overlay, MIT (c) Keenthemes.
// https://reui.io/r/radix-nova/c-kanban-2.json
// The official Kanban manages pointer, touch and keyboard dragging. A filtered
// drag preview is committed once, preserving hidden rows and undo history.
import { useRef, useState, type ComponentType } from "react";
import { Columns3, Filter as FilterIcon, Plus, Redo2, Undo2, UserPlus, X } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  Kanban,
  KanbanBoard,
  KanbanItem,
  KanbanItemHandle,
  KanbanOverlay,
} from "@/components/reui/kanban";
import { Button } from "@/components/ui/button";
import type { BlockMeta } from "@/data/types";
import { cn } from "@/lib/utils";
import type { BoardDefinition } from "./board-definition";
import { BoardEditor, type BoardDialog } from "./board-editor";
import { BoardLane } from "./board-lane";
import {
  allCards,
  commitOrder,
  foldLane,
  historyFor,
  initialBoard,
  locate,
  record,
  rewind,
  saveCard,
  shiftCard,
  shiftColumn,
  visibleCards,
  type Arrow,
  type Board,
  type CardData,
  type Columns,
} from "./board-model";
import type { TileProps } from "./board-ui";

export type BoardTools = { board: Board; edit: (lane: string, item: CardData) => void };
type Props = {
  block: BlockMeta;
  definition: BoardDefinition;
  tile: ComponentType<TileProps>;
  tools?: ComponentType<BoardTools>;
};

function getId(item: CardData) {
  return item.id;
}

export function BoardShell({ block, definition, tile: Tile, tools: Tools }: Props) {
  const { layout, title, description, create } = definition;
  const root = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [history, setHistory] = useState(() =>
    historyFor(initialBoard(definition.stages, definition.prefix)),
  );
  const [filter, setFilter] = useState(allCards);
  const [dialog, setDialog] = useState<BoardDialog | null>(null);
  const [message, setMessage] = useState("");
  const [moving, setMoving] = useState(false);
  const [preview, setPreview] = useState<Columns | null>(null);
  const { current: board } = history;
  const filtered = Boolean(filter.query || filter.choice || filter.owner);
  const view = filtered ? visibleCards(board, filter, definition.facet) : board.columns;
  const columns = moving && preview ? preview : view;
  const count = Object.values(columns).flat().length;
  const folding = layout === "workflow" || layout === "progress";
  const compactColumns = layout === "support" || layout === "access";
  const globalCount = layout === "sales" || layout === "renewals" || layout === "access";
  const first =
    Object.keys(columns).find((lane) => !board.folded.includes(lane)) ?? Object.keys(columns)[0];

  function commit(next: Board, notice: string) {
    if (next === board) return;
    setHistory((previous) => record(previous, next));
    setMessage(notice);
  }

  function undo(redo = false) {
    setHistory((previous) => rewind(previous, redo));
    setMessage(redo ? "Change reapplied." : "Change undone.");
  }

  function open(mode: BoardDialog) {
    if (moving) return;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setDialog(mode);
  }

  function close() {
    const previous = opener.current;
    setDialog(null);
    requestAnimationFrame(() => {
      // Never take focus back from a new card or a newly opened dialog.
      if (opener.current !== previous || document.activeElement !== document.body) return;
      if (previous?.isConnected) previous.focus();
      else root.current?.focus();
    });
  }

  function edit(lane: string, item: CardData) {
    open({ type: "edit", lane, item });
  }

  function showCard(id: string) {
    requestAnimationFrame(() => {
      const target = root.current?.querySelector<HTMLElement>('[data-board-card="' + id + '"]');
      target?.focus();
      target?.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
  }

  function card(lane: string, item: CardData, overlay = false) {
    const tile = (
      <Tile
        item={item}
        stage={board.stages[lane]}
        update={(changes) => {
          if (!overlay)
            commit(
              saveCard(board, lane, { ...item, ...changes }),
              "Updated " + definition.noun + ".",
            );
        }}
      />
    );
    if (overlay)
      return (
        <div key={item.id} inert className="min-w-0">
          {tile}
        </div>
      );
    return (
      <KanbanItem
        key={item.id}
        value={item.id}
        role="article"
        aria-label={item.title}
        tabIndex={-1}
        className="relative min-w-0 rounded-xl outline-none"
      >
        {tile}
        <KanbanItemHandle asChild>
          <button
            type="button"
            data-board-card={item.id}
            aria-label={"Edit " + item.title}
            aria-description="Enter edits. Space begins dragging. Alt and arrow keys move a card directly."
            aria-keyshortcuts="Enter Space Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown"
            className="absolute inset-0 z-10 rounded-[inherit] outline-none hover:ring-1 hover:ring-ring/40 focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => edit(lane, item)}
            onKeyDownCapture={(event) => {
              if (moving) return;
              if (event.key === "Enter") {
                event.preventDefault();
                event.stopPropagation();
                edit(lane, item);
              } else if (
                event.altKey &&
                ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)
              ) {
                event.preventDefault();
                event.stopPropagation();
                const updated = shiftCard(board, view, item.id, event.key as Arrow);
                const next = locate(updated.columns, item.id);
                if (next && updated !== board) {
                  commit(updated, "Moved to " + board.stages[next.lane].name + ".");
                  showCard(item.id);
                }
              }
            }}
          />
        </KanbanItemHandle>
      </KanbanItem>
    );
  }

  function lane(id: string, overlay = false) {
    const stage = board.stages[id];
    const folded = board.folded.includes(id);
    return (
      <BoardLane
        key={id}
        id={id}
        stage={stage}
        layout={layout}
        count={columns[id].length}
        folded={folded}
        preview={overlay}
        add={() => open({ type: "edit", lane: id })}
        toggle={() =>
          commit(foldLane(board, id, !folded), stage.name + (folded ? " expanded." : " collapsed."))
        }
        shift={(direction) =>
          commit(shiftColumn(board, id, direction), "Reordered " + stage.name + ".")
        }
      >
        {!folded && columns[id].map((item) => card(id, item, overlay))}
      </BoardLane>
    );
  }

  return (
    <div
      ref={root}
      tabIndex={-1}
      role="region"
      aria-label={block.name}
      className={cn(
        "reui-reference mx-auto min-h-svh w-full min-w-0 max-w-[1220px] px-4 py-4 text-sm outline-none sm:px-5",
        layout === "bugs" && "bg-muted/20",
        layout === "progress" && "px-6 py-7 sm:py-9",
        (layout === "sales" || layout === "roadmap" || layout === "renewals") && "max-w-7xl",
        (compactColumns || layout === "release") && "max-w-[1320px]",
        (layout === "renewals" || layout === "release" || layout === "support") && "sm:pt-7",
        layout === "recruiting" && "max-w-[1440px] sm:px-6 sm:pt-6",
      )}
    >
      <header
        className={cn(
          "mb-5 flex min-w-0 flex-wrap items-center justify-between gap-3 px-1",
          layout === "bugs" && "mb-7 items-end",
          layout === "recruiting" && "mb-4",
        )}
      >
        <div className={cn("min-w-0", layout !== "recruiting" && "space-y-0.5")}>
          <div className="flex items-center gap-2">
            <h1
              className={cn(
                "text-base font-semibold tracking-tight",
                layout === "bugs" && "text-xl",
                layout === "release" && "text-lg",
                layout === "recruiting" && "text-sm",
              )}
            >
              {title}
            </h1>
            {globalCount && <Badge variant="outline">{count}</Badge>}
          </div>
          {description && (
            <p
              className={cn("truncate text-muted-foreground", layout === "recruiting" && "text-xs")}
            >
              {description}
            </p>
          )}
        </div>
        <div
          className={cn(
            "flex flex-wrap items-center gap-2",
            !folding && "[&_button]:h-7 [&_button]:px-2 [&_button]:text-[13px]",
            layout === "support" && "max-sm:w-full",
          )}
        >
          {(history.past.length > 0 || history.future.length > 0) && (
            <>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Undo change"
                title="Undo change"
                disabled={moving || !history.past.length}
                onClick={() => undo()}
              >
                <Undo2 />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Redo change"
                title="Redo change"
                disabled={moving || !history.future.length}
                onClick={() => undo(true)}
              >
                <Redo2 />
              </Button>
            </>
          )}
          <Button type="button" variant="outline" onClick={() => open({ type: "filters" })}>
            <FilterIcon />
            Filters
          </Button>
          {folding && (
            <Button type="button" variant="outline" onClick={() => open({ type: "columns" })}>
              <Columns3 />
              Columns
            </Button>
          )}
          {Tools && <Tools board={board} edit={edit} />}
          <Button
            type="button"
            variant={
              compactColumns || layout === "roadmap" || layout === "renewals"
                ? "outline"
                : "default"
            }
            onClick={() => open({ type: "edit", lane: first })}
          >
            {layout === "recruiting" ? <UserPlus /> : <Plus />}
            {create}
          </Button>
        </div>
      </header>
      <p className="sr-only" role="status">
        {message}
      </p>
      {filtered && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground">
            {count} matching {count === 1 ? "card" : "cards"}
          </span>
          <Button type="button" size="sm" variant="ghost" onClick={() => setFilter(allCards)}>
            <X />
            Clear filters
          </Button>
        </div>
      )}
      <Kanban
        value={columns}
        getItemValue={getId}
        onValueChange={setPreview}
        restoreOnCancel
        onDragStart={() => {
          setPreview(null);
          setMoving(true);
        }}
        onDragEnd={() => setMoving(false)}
        onDragCancel={() => {
          setMoving(false);
          setMessage("Move cancelled.");
        }}
        onValueCommit={(after, meta) => {
          const next = commitOrder(board, meta.previousValue, after);
          if (meta.kind === "item") {
            commit(
              foldLane(next, meta.overContainer, false),
              "Moved to " + board.stages[meta.overContainer].name + ".",
            );
            if (meta.event.activatorEvent instanceof KeyboardEvent)
              showCard(String(meta.event.active.id));
          } else commit(next, "Reordered columns.");
        }}
        className="w-full min-w-0"
      >
        <div
          role="region"
          aria-label={title + " columns"}
          tabIndex={0}
          className="max-w-full overflow-x-auto overscroll-x-contain rounded-lg outline-none [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-ring"
        >
          <KanbanBoard
            className={cn(
              "flex w-max items-start gap-3 px-1 pt-1 pb-3",
              layout === "workflow" && "items-stretch gap-2.5",
              (layout === "progress" || compactColumns) && "gap-5",
            )}
          >
            {Object.keys(columns).map((name) => lane(name))}
            {definition.addStage && (
              <Button
                variant="outline"
                type="button"
                className={cn("mt-1 shrink-0", layout === "access" ? "w-64" : "w-74")}
                onClick={() => open({ type: "stage" })}
              >
                <Plus />
                {definition.addStage}
              </Button>
            )}
          </KanbanBoard>
        </div>
        <KanbanOverlay className="pointer-events-none">
          {({ value, variant }) => {
            const id = String(value);
            const found = locate(columns, id);
            return (
              <div className="reui-reference text-sm shadow-lg" inert>
                {variant === "column"
                  ? lane(id, true)
                  : found && card(found.lane, found.card, true)}
              </div>
            );
          }}
        </KanbanOverlay>
      </Kanban>
      {dialog && (
        <BoardEditor
          definition={definition}
          mode={dialog}
          board={board}
          filter={filter}
          onFilter={setFilter}
          commit={commit}
          close={close}
        />
      )}
    </div>
  );
}
