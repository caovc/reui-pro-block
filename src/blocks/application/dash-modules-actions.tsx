import {
  Archive,
  CopyPlus,
  Ellipsis,
  FileText,
  Star,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
} from "lucide-react";
import { useRef, useState } from "react";
import type { SortingState } from "@tanstack/react-table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Choice } from "../data/grid-advanced-shared";
import { DashboardDialog } from "./dash-shared";
import { ProgressCircle } from "@/components/reui/progress-circle";
import {
  progress,
  moduleStatuses,
  renameError,
  windowDates,
  type ProjectModule,
} from "./dash-modules-model";

export type ModuleCommand = {
  item: ProjectModule;
  kind: "open" | "favorite" | "duplicate" | "archive";
  anchor: HTMLElement | null;
};
export type CommandHandler = (command: ModuleCommand) => void;

export function ModuleCommands({ item, run }: { item: ProjectModule; run: CommandHandler }) {
  const menu = useRef<HTMLButtonElement>(null);
  const transfer = useRef<"duplicate" | "archive" | null>(null);
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        variant="ghost"
        size="icon-xs"
        data-module-open={item.id}
        aria-label={"Open " + item.name}
        onClick={(event) => run({ item, kind: "open", anchor: event.currentTarget })}
      >
        <FileText />
      </Button>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={(item.favorite ? "Unfavorite " : "Favorite ") + item.name}
        aria-pressed={item.favorite}
        onClick={(event) => run({ item, kind: "favorite", anchor: event.currentTarget })}
      >
        <Star className={item.favorite ? "fill-warning/15 text-warning" : ""} />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={menu}
            size="icon-xs"
            variant="ghost"
            aria-label={"More actions for " + item.name}
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          onCloseAutoFocus={(event) => {
            const target = transfer.current;
            if (!target) return;
            event.preventDefault();
            transfer.current = null;
            // Wait for the menu's focus trap to release before inserting a
            // row. This is also the point where the old trigger would refocus.
            if (target === "duplicate") run({ item, kind: target, anchor: menu.current });
          }}
        >
          <DropdownMenuItem
            onSelect={() => {
              transfer.current = "duplicate";
            }}
          >
            <CopyPlus />
            Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => {
              transfer.current = "archive";
              run({ item, kind: "archive", anchor: menu.current });
            }}
          >
            <Archive />
            Archive
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function ModuleProgress({ item }: { item: ProjectModule }) {
  const value = progress(item);
  return (
    <div className="flex items-center gap-3">
      <ProgressCircle
        value={value}
        size={36}
        strokeWidth={3}
        trackClassName="text-border"
        indicatorClassName={
          value >= 80 ? "text-success" : value >= 40 ? "text-warning" : "text-info"
        }
        aria-hidden="true"
      >
        <span className="text-[9px] text-muted-foreground">{value}%</span>
      </ProgressCircle>
      <div>
        <p className="font-medium">{value}% ready</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {item.done}/{item.total} tasks
        </p>
      </div>
    </div>
  );
}

const sorts = [
  { id: "name", title: "Name" },
  { id: "start", title: "Window" },
  { id: "progress", title: "Progress" },
  { id: "status", title: "Status" },
];

export function ModuleSort({
  sorting,
  change,
}: {
  sorting: SortingState;
  change: (next: SortingState) => void;
}) {
  const current = sorting[0];
  const Direction = current?.desc ? ArrowDown : ArrowUp;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <ArrowUpDown />
          {sorts.find((option) => option.id === current?.id)?.title ?? "Sort"}
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {sorts.map(({ id, title }) => (
          <DropdownMenuItem
            key={id}
            onSelect={() =>
              change([{ id, desc: current?.id === id ? !current.desc : id === "progress" }])
            }
          >
            {title}
            {current?.id === id && <Direction className="ms-auto" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ModuleEditor({
  view,
  modules,
  close,
  save,
  onArchive,
  focusList,
}: {
  view: ModuleCommand;
  modules: ProjectModule[];
  close: () => void;
  save: (item: ProjectModule) => void;
  onArchive: () => void;
  focusList: () => void;
}) {
  const { item, anchor } = view;
  const [name, setName] = useState(item.name);
  const [status, setStatus] = useState(item.status);
  const warning = renameError(modules, item.id, name);
  if (view.kind === "archive")
    return (
      <AlertDialog
        open
        onOpenChange={(opened) => {
          if (!opened) close();
        }}
      >
        <AlertDialogContent
          className="max-w-[calc(100vw-2rem)]"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (anchor?.isConnected) anchor.focus();
            else focusList();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle className="wrap-anywhere">Archive {item.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Remove the module from this preview. Use Undo above the table to restore it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onArchive}>Archive module</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  return (
    <DashboardDialog
      title={item.name}
      description={item.kind + " · " + item.domain}
      returnTo={anchor}
      onClose={close}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border p-3">
        <ModuleProgress item={item} />
        <p className="font-medium">
          {item.owner}
          <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
            {windowDates(item)}
          </span>
        </p>
      </div>
      <form
        className="grid min-w-0 grid-cols-1 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!warning) save({ ...item, name: name.trim(), status });
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="module-name">Module name</Label>
          <Input
            id="module-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={80}
            aria-invalid={!!warning}
            aria-describedby={warning ? "module-warning" : undefined}
          />
          {warning && (
            <p id="module-warning" role="alert" className="text-xs text-destructive">
              {warning}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label>Status</Label>
          <Choice
            options={[...moduleStatuses]}
            label="Module status"
            className="w-full"
            value={status}
            onChange={(value) => setStatus(moduleStatuses.find((s) => s === value) ?? status)}
          />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" disabled={!!warning}>
            Save changes
          </Button>
        </DialogFooter>
      </form>
    </DashboardDialog>
  );
}
