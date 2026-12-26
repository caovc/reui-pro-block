import {
  BadgeCheck,
  Circle,
  CircleCheck,
  CircleDot,
  CirclePause,
  CircleX,
  Clock3,
  GripVertical,
  Inbox,
  KeyRound,
  MessageSquare,
  Plus,
  ShieldAlert,
  Timer,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/reui/badge";
import { IconStack } from "@/components/reui/icon-stack";
import { KanbanColumn, KanbanColumnContent, KanbanColumnHandle } from "@/components/reui/kanban";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { cn } from "@/lib/utils";
import { palette, type BoardLayout } from "./board-definition";
import type { Stage } from "./board-model";

const icons: Record<string, LucideIcon> = {
  Todo: Circle,
  Planned: Circle,
  Paused: CirclePause,
  Blocked: CircleX,
  Reviewing: Clock3,
  Done: CircleCheck,
  Completed: CircleCheck,
  Closed: BadgeCheck,
  Cancelled: CircleX,
  "Needs Reply": MessageSquare,
  Engineering: Timer,
  "Waiting Customer": Clock3,
  "SLA Risk": ShieldAlert,
  Resolved: CircleCheck,
  Intake: Inbox,
  "Owner Review": UserCheck,
  Risk: ShieldAlert,
  Exception: Timer,
  Removal: KeyRound,
  Certified: BadgeCheck,
};

function marker(layout: BoardLayout, stage: Stage) {
  if (layout === "bugs") return null;
  if (["workflow", "progress", "support", "access"].includes(layout)) {
    const Icon = icons[stage.name] ?? CircleDot;
    return (
      <Icon className={cn("size-4 shrink-0", layout !== "progress" && palette[stage.tone].ink)} />
    );
  }
  return <span className={cn("size-2.5 shrink-0 rounded-full", palette[stage.tone].dot)} />;
}

type LaneProps = {
  layout: BoardLayout;
  stage: Stage;
  id: string;
  folded: boolean;
  count: number;
  children: ReactNode;
  add: () => void;
  toggle: () => void;
  shift: (direction: number) => void;
  preview?: boolean;
};

export function BoardLane({
  layout,
  stage,
  id,
  folded,
  count,
  children,
  add,
  toggle,
  shift,
  preview = false,
}: LaneProps) {
  const workflow = layout === "workflow";
  const progress = layout === "progress";
  const collapsible = workflow || progress;
  const plain = layout === "sales" || layout === "renewals";
  const rim = layout === "roadmap" || layout === "release" || layout === "recruiting";
  const dragName = "Move " + stage.name + (plain ? " stage" : " column");
  const label = stage.add ?? "Add card to " + stage.name;
  const title = progress ? (
    <Badge
      className={cn(
        "h-auto gap-1.5 rounded-md border-border p-1.5 text-[11px] leading-none uppercase",
        palette[stage.tone].badge,
      )}
    >
      {marker(layout, stage)}
      {stage.name}
    </Badge>
  ) : (
    <>
      {marker(layout, stage)}
      <span className="truncate">{stage.name}</span>
    </>
  );
  const number =
    workflow || plain || layout === "bugs" || layout === "roadmap" ? (
      <Badge variant="outline" className="bg-card">
        {count}
      </Badge>
    ) : (
      <span className="text-xs font-medium text-muted-foreground tabular-nums">{count}</span>
    );
  const addButton = (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="mx-auto w-full text-muted-foreground"
      aria-label={label}
      onClick={add}
    >
      <Plus />
      {layout === "access"
        ? label
        : progress
          ? "Add task"
          : layout === "support"
            ? "Add ticket"
            : plain
              ? label
              : "Add card"}
    </Button>
  );
  const handle = (
    <KanbanColumnHandle
      asChild
      aria-label={dragName}
      className={cn("touch-none", layout === "bugs" && "opacity-60")}
      onKeyDownCapture={(event) => {
        if (!event.altKey || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        shift(event.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Drag or use Alt and an arrow key to reorder"
        aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight"
      >
        <GripVertical className="size-3.5" />
      </Button>
    </KanbanColumnHandle>
  );

  return (
    <KanbanColumn
      value={id}
      role="group"
      aria-label={stage.name}
      className={cn(
        "relative w-74 shrink-0 gap-2 rounded-xl border bg-muted/35 p-2 text-sm",
        layout === "bugs" && "w-70 gap-2 rounded-lg p-2.5",
        layout === "bugs" && palette[stage.tone].wash,
        workflow &&
          "min-h-[calc(100svh-8.5rem)] w-76 gap-3 bg-card p-3 sm:min-h-[calc(100svh-6rem)] sm:w-86",
        (progress || layout === "access" || layout === "support") && "w-64",
        layout === "release" && "w-76",
        plain && "w-74 border-transparent bg-transparent",
        rim && "rounded-2xl p-1.5",
        folded && "w-11 gap-0 p-0 sm:w-11",
        preview && "bg-card shadow-lg",
      )}
    >
      {folded ? (
        <Button
          type="button"
          variant="ghost"
          aria-label={"Expand " + stage.name + (stage.note ? ": " + stage.note : "")}
          onClick={toggle}
          className="h-auto w-full flex-1 flex-col justify-start gap-2 px-1 py-2 text-xs"
        >
          <span className="flex items-center gap-2.5 [writing-mode:vertical-rl]">{title}</span>
          <span className="text-[11px]">{count}</span>
        </Button>
      ) : (
        <>
          <header
            className={cn(
              "flex min-h-7 items-center justify-between gap-1.5",
              rim && "px-1 py-1.5",
            )}
          >
            {collapsible ? (
              <Button
                type="button"
                variant="ghost"
                className="h-auto min-w-0 gap-2 p-0"
                onClick={toggle}
                aria-label={"Collapse " + stage.name}
              >
                {title}
                {number}
              </Button>
            ) : (
              <div className="min-w-0 space-y-0.5">
                <h2 className="flex min-w-0 items-center gap-2 font-semibold">
                  {title}
                  {number}
                </h2>
                {stage.note && <p className="ml-4.5 text-xs text-muted-foreground">{stage.note}</p>}
              </div>
            )}
            <div className="flex shrink-0 items-center">
              {!!stage.add && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={stage.add}
                  onClick={add}
                  className="opacity-0 group-hover/kanban-column:opacity-100 focus-visible:opacity-100"
                >
                  <Plus />
                </Button>
              )}
              {handle}
            </div>
          </header>
          <KanbanColumnContent
            value={id}
            className={cn(
              "min-h-2 gap-2",
              workflow && "gap-3",
              progress && "gap-3.5",
              plain && "gap-3",
              layout === "support" && "gap-3.5",
            )}
          >
            {children}
          </KanbanColumnContent>
          {!count && layout === "renewals" && (
            <Empty className="gap-3 border border-dashed p-4">
              <EmptyHeader>
                <IconStack className="h-16 w-14">
                  <CircleCheck className="size-5" />
                </IconStack>
                <EmptyTitle className="text-sm">No renewals here</EmptyTitle>
                <EmptyDescription>Move an account here or add a renewal.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
          {(collapsible || layout === "support" || layout === "access" || (plain && !count)) && (
            <div
              className={cn(
                workflow &&
                  "opacity-0 group-hover/kanban-column:opacity-100 focus-within:opacity-100",
              )}
            >
              {addButton}
            </div>
          )}
        </>
      )}
    </KanbanColumn>
  );
}
