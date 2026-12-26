// Follow the navbar's ReUI c-dropdown-menu-11 adaptation. A Popover allows ordinary
// tab stops and nested file dialogs inside this dropdown, instead of menuitem rows.
import { CheckCheck, ListChecks } from "lucide-react";
import { useRef, useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";
import { RolloutFeed } from "./history-rollout";
import { rolloutItems } from "./history-rollout-data";
import { useNotificationsFeedModel } from "./navbar-variants/toolbars/notification-feed-model";

export default function RolloutDropdown({ block }: { block: BlockMeta }) {
  const model = useNotificationsFeedModel(rolloutItems);
  const unread = rolloutItems.length - model.readIds.length;
  const [showHint, setShowHint] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <section
      aria-label={block.name}
      className="reui-reference flex min-h-svh justify-center px-4 py-6 sm:py-12"
    >
      <h1 className="sr-only">Account rollout timeline dropdown</h1>
      <Popover defaultOpen>
        <PopoverTrigger asChild>
          <Button variant="outline">
            <ListChecks />
            Open timeline
          </Button>
        </PopoverTrigger>
        <PopoverContent
          aria-label="Account Rollout"
          sideOffset={8}
          collisionPadding={12}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            heading.current?.focus();
          }}
          className="reui-reference w-[min(34rem,calc(100vw-2rem))] gap-0 overflow-hidden p-0"
        >
          <header className="flex items-center gap-2 border-b px-4 py-3">
            <h2 ref={heading} tabIndex={-1} className="text-sm font-semibold outline-none">
              Account Rollout
            </h2>
            <Badge size="xs" radius="full">
              {rolloutItems.length}
            </Badge>
            <span aria-live="polite" className="ms-auto text-xs text-muted-foreground">
              {unread === rolloutItems.length ? (
                <span className="sr-only">{unread} unread</span>
              ) : unread ? (
                unread + " unread"
              ) : (
                "All read"
              )}
            </span>
            <TooltipProvider>
              <Tooltip open={showHint} onOpenChange={setShowHint}>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon-xs"
                    aria-label="Mark all as read"
                    aria-disabled={!unread}
                    className="aria-disabled:opacity-50"
                    onClick={() => {
                      setShowHint(false);
                      if (unread) model.markAllRead();
                    }}
                  >
                    <CheckCheck />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{unread ? "Mark all as read" : "All read"}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </header>
          <ScrollArea className="h-[min(34rem,calc(100dvh-9.5rem))] [&_[data-slot=scroll-area-viewport]>div]:block! [&_[data-slot=scroll-area-viewport]>div]:w-full! [&_[data-slot=scroll-area-viewport]>div]:min-w-0!">
            <div className="p-4">
              <RolloutFeed model={model} />
            </div>
          </ScrollArea>
        </PopoverContent>
      </Popover>
    </section>
  );
}
