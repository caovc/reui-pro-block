import {
  CalendarClock,
  Check,
  CheckCircle2,
  Ellipsis,
  Link2,
  Mail,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Frame,
  FrameHeader,
  FrameTitle,
  FrameDescription,
  FramePanel,
} from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription } from "@/components/ui/empty";
import { Item, ItemContent, ItemTitle, ItemDescription } from "@/components/ui/item";
import { actions, updateQueue, type ShiftAction, type Decision } from "./dash-coverage-model";

const glyphs = {
  swaps: [RefreshCw, "text-amber-500"],
  invites: [Mail, "text-violet-500"],
  lead: [MapPin, "text-rose-500"],
  sync: [Link2, "text-emerald-500"],
  routes: [CalendarClock, "text-amber-500"],
  audit: [ShieldCheck, "text-emerald-500"],
} as const;

export default function CoverageQueue() {
  const [done, setDone] = useState<ShiftAction[]>([]);
  const [hide, setHide] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const notification = useId();
  const left = actions.length - done.length;
  const visible = actions.filter(({ id }) => !hide || !done.includes(id));

  function apply(decision: Decision, message: string) {
    const previous = done;
    const next = updateQueue(done, decision);
    if (hide && decision !== "resolve" && decision !== "reopen") {
      const index = visible.findIndex(({ id }) => id === decision);
      const following = visible[index + 1] ?? visible[index - 1];
      const sibling =
        following &&
        menu.current
          ?.closest('[data-slot="frame"]')
          ?.querySelector<HTMLButtonElement>('[data-queue-task="' + following.id + '"]');
      (sibling || menu.current)?.focus();
    }
    setDone(next);
    toast.success(message, {
      id: notification,
      action: { label: "Undo", onClick: () => setDone(previous) },
    });
  }

  return (
    <Frame role="region" aria-label="Action Queue" className="min-w-0">
      <FrameHeader className="flex-row items-center justify-between">
        <div>
          <FrameTitle>Action Queue</FrameTitle>
          <FrameDescription aria-live="polite">{left} open before cutoff</FrameDescription>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button ref={menu} variant="ghost" size="icon-sm" aria-label="Action queue options">
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="reui-reference w-44">
            <DropdownMenuLabel>Queue</DropdownMenuLabel>
            <DropdownMenuItem
              disabled={!left}
              onSelect={() => apply("resolve", "All tasks resolved")}
            >
              Resolve All
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!done.length}
              onSelect={() => apply("reopen", "All tasks reopened")}
            >
              Reopen All
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>View</DropdownMenuLabel>
            <DropdownMenuCheckboxItem
              checked={hide}
              onCheckedChange={(checked) => setHide(checked === true)}
            >
              Hide Done
            </DropdownMenuCheckboxItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </FrameHeader>
      <FramePanel className="divide-y p-0">
        {visible.map(({ id, title, note, cta }) => {
          const finished = done.includes(id);
          const [Icon, color] = glyphs[id];
          return (
            <Item key={id} className="min-h-16 flex-nowrap gap-3 rounded-none border-0 px-4 py-3">
              <IconTile variant="elevated" className={finished ? "text-success" : color}>
                {finished ? <Check /> : <Icon />}
              </IconTile>
              <ItemContent className="min-w-0 gap-0">
                <ItemTitle className={finished ? "text-muted-foreground line-through" : ""}>
                  {title}
                </ItemTitle>
                <ItemDescription className="text-xs">
                  {finished ? "Resolved" : note}
                </ItemDescription>
              </ItemContent>
              <Button
                data-queue-task={id}
                variant="outline"
                size="xs"
                aria-label={finished ? "Reopen " + title : cta}
                onClick={() => apply(id, title + (finished ? " reopened" : " resolved"))}
              >
                {finished ? "Reopen" : cta}
              </Button>
            </Item>
          );
        })}
        {!visible.length && (
          <Empty className="min-h-56 gap-3">
            <EmptyHeader>
              <CheckCircle2 className="mb-2 size-6 text-success" />
              <EmptyTitle>Queue clear</EmptyTitle>
              <EmptyDescription>All six tasks are complete.</EmptyDescription>
            </EmptyHeader>
            <Button
              size="sm"
              variant="outline"
              onClick={() => apply("reopen", "All tasks reopened")}
            >
              Reopen All
            </Button>
          </Empty>
        )}
      </FramePanel>
    </Frame>
  );
}
