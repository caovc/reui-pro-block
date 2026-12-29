import { useState, type ReactNode } from "react";
import { GripVertical } from "lucide-react";
import {
  Kanban,
  KanbanBoard,
  KanbanColumn,
  KanbanColumnContent,
  KanbanColumnHandle,
  KanbanItem,
  KanbanItemHandle,
  KanbanOverlay,
} from "@/components/reui/kanban";
import { cn } from "@/lib/utils";

type Tile = { id: string; title: string; locked?: boolean };
type Lanes<T> = Record<string, T[]>;
type Props<T extends Tile> = {
  lanes: Lanes<T>;
  folded?: string[];
  sortable?: boolean;
  title: string;
  header: (name: string, items: T[]) => ReactNode;
  footer: (name: string, items: T[]) => ReactNode;
  nameOf?: (key: string) => string;
  labelOf?: (key: string, count: number) => string;
  after?: ReactNode;
  tile: (row: T) => ReactNode;
  open: (row: T, trigger: HTMLButtonElement) => void;
  commit: (value: Lanes<T>, id: string, group: string, column: boolean) => void;
  width?: string;
};
function focusMove(id: string) {
  requestAnimationFrame(() => {
    const el = document.getElementById("sales-" + id);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
}
export function DealLanes<T extends Tile>({
  lanes,
  folded = [],
  sortable = false,
  title,
  header,
  footer,
  tile,
  open,
  commit,
  width,
  nameOf = (key) => key,
  labelOf = (key, count) => key + ", " + count + " deals",
  after,
}: Props<T>) {
  const [preview, setPreview] = useState<Lanes<T> | null>(null);
  const [moving, setMoving] = useState(false);
  const value = moving && preview ? preview : lanes;
  const names = Object.keys(value);
  function shift(name: string, row: T | null, key: string) {
    const delta = ["ArrowLeft", "ArrowUp"].includes(key) ? -1 : 1;
    const horizontal = ["ArrowLeft", "ArrowRight"].includes(key);
    const active = names.indexOf(name);
    const destination = names[active + delta];
    if (!row) {
      if (!sortable || !horizontal || !destination) return;
      const order = names.slice();
      order.splice(active, 1);
      order.splice(active + delta, 0, name);
      commit(Object.fromEntries(order.map((lane) => [lane, value[lane]])), name, destination, true);
      focusMove("header-" + name);
      return;
    }
    const from = value[name].slice();
    const index = from.indexOf(row);
    if (index < 0 || row.locked) return;
    if (horizontal) {
      if (!destination) return;
      from.splice(index, 1);
      commit(
        { ...value, [name]: from, [destination]: [row, ...value[destination]] },
        row.id,
        destination,
        false,
      );
    } else {
      if (!from[index + delta]) return;
      from.splice(index, 1);
      from.splice(index + delta, 0, row);
      commit({ ...value, [name]: from }, row.id, name, false);
    }
    focusMove(row.id);
  }
  function item(row: T, group: string) {
    return (
      <KanbanItem
        value={row.id}
        disabled={row.locked}
        key={row.id}
        role="article"
        aria-label={row.title}
        tabIndex={-1}
        className="relative min-w-0 rounded-xl outline-none"
      >
        {tile(row)}
        <KanbanItemHandle asChild>
          <button
            type="button"
            aria-label={row.title}
            id={"sales-" + row.id}
            className="absolute inset-0 z-10 rounded-[inherit] outline-none hover:ring-1 hover:ring-ring/30 focus-visible:ring-2 focus-visible:ring-ring"
            aria-description={
              row.locked
                ? "Read only. Enter opens the record."
                : "Enter opens the record. Space starts dragging. Alt and an arrow key moves the record."
            }
            aria-keyshortcuts="Enter Space Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown"
            onClick={(e) => open(row, e.currentTarget)}
            onKeyDownCapture={(event) => {
              if (moving) return;
              if (event.key === "Enter") {
                event.preventDefault();
                event.stopPropagation();
                open(row, event.currentTarget);
              } else if (event.altKey && event.key.startsWith("Arrow")) {
                event.preventDefault();
                event.stopPropagation();
                shift(group, row, event.key);
              }
            }}
          />
        </KanbanItemHandle>
      </KanbanItem>
    );
  }
  return (
    <Kanban
      value={value}
      getItemValue={(row) => row.id}
      onValueChange={setPreview}
      restoreOnCancel
      onDragStart={() => {
        setMoving(true);
        setPreview(null);
      }}
      onDragEnd={() => {
        setPreview(null);
        setMoving(false);
      }}
      onDragCancel={() => {
        setMoving(false);
        setPreview(null);
      }}
      onValueCommit={(after, meta) => {
        const id = String(meta.event.active.id);
        setPreview(null);
        commit(after, id, meta.overContainer, meta.kind === "column");
        if (meta.event.activatorEvent instanceof KeyboardEvent)
          focusMove((meta.kind === "column" ? "header-" : "") + id);
      }}
      className="min-w-0 w-full"
    >
      <div
        role="region"
        aria-label={title}
        tabIndex={0}
        className={cn(
          "max-w-full overflow-x-auto overscroll-x-contain py-3 outline-none [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-ring",
          sortable ? "px-1" : "px-2 sm:px-3",
        )}
      >
        <KanbanBoard className="flex w-max items-start gap-3">
          {names.map((name) => {
            const items = value[name];
            const collapsed = folded.includes(name);
            return (
              <KanbanColumn
                key={name}
                value={name}
                role="region"
                aria-label={labelOf(name, items.length)}
                className={cn(
                  "relative flex shrink-0 flex-col gap-2 rounded-xl bg-muted/35 p-1.5",
                  width || "w-[min(17.5rem,88vw)]",
                  collapsed && "w-12",
                )}
              >
                {header(name, items)}
                {sortable && (
                  <KanbanColumnHandle asChild>
                    <button
                      type="button"
                      aria-label={"Move " + nameOf(name) + " stage"}
                      className="absolute top-2 end-1.5 flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring opacity-0 group-hover/kanban-column:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                      id={"sales-header-" + name}
                      onKeyDownCapture={(event) => {
                        if (!moving && event.altKey && event.key.startsWith("Arrow")) {
                          event.preventDefault();
                          event.stopPropagation();
                          shift(name, null, event.key);
                        }
                      }}
                    >
                      <GripVertical className="size-4" />
                    </button>
                  </KanbanColumnHandle>
                )}
                {!collapsed && (
                  <>
                    <KanbanColumnContent
                      value={name}
                      className={cn(
                        "flex flex-col gap-2",
                        sortable ? "min-h-0 gap-2.5" : "min-h-10",
                      )}
                    >
                      {items.map((row) => item(row, name))}
                    </KanbanColumnContent>
                    {footer(name, items)}
                  </>
                )}
              </KanbanColumn>
            );
          })}
          {after}
        </KanbanBoard>
      </div>
      <KanbanOverlay className="pointer-events-none">
        {({ value: id, variant }) => {
          const name = String(id);
          const match = Object.values(value)
            .flat()
            .find((row) => row.id === name);
          return variant === "column" ? (
            <div className="rounded-lg border bg-background p-4 shadow-xl">{nameOf(name)}</div>
          ) : match ? (
            <div className="rounded-xl shadow-xl">{tile(match)}</div>
          ) : null;
        }}
      </KanbanOverlay>
    </Kanban>
  );
}
