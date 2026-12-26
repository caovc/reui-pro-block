// Free ReUI c-sheet-2 (MIT), inset, with a named dismissal button and a scrollable activity body.
import { ListChecks, X } from "lucide-react";
import { useRef, useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { BlockMeta } from "@/data/types";
import { FinanceFeed } from "./history-finance";
import { financeEvents, type FinanceState } from "./history-finance-model";
import { TeamFeed } from "./history-team";
import { initialTeam, teamItems } from "./history-team-model";

export default function ActivitySheet({ block }: { block: BlockMeta }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const finance = block.id === "timeline-9";
  // Keep updates above the sheet portal, so dismissing and reopening does not erase work.
  const [records, setRecords] = useState<FinanceState>({});
  const [team, setTeam] = useState(initialTeam);
  const count = finance ? financeEvents.length : teamItems(team, true).length;
  const title = finance ? "Finance Activity" : "Team Activity";
  return (
    <section
      aria-label={block.name}
      className="reui-reference grid min-h-svh place-items-center p-4"
    >
      <h1 className="sr-only">{title} timeline sheet</h1>
      <Sheet defaultOpen>
        <SheetTrigger asChild>
          <Button ref={trigger} variant="outline">
            <ListChecks />
            Open timeline
          </Button>
        </SheetTrigger>
        <SheetContent
          showCloseButton={false}
          className="reui-reference gap-0 overflow-hidden rounded-xl border bg-background p-0 data-[side=right]:inset-y-4 data-[side=right]:right-4 data-[side=right]:h-[calc(100dvh-2rem)] data-[side=right]:w-[calc(100vw-2rem)] data-[side=right]:sm:max-w-sm"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            trigger.current?.focus();
          }}
        >
          <SheetHeader className="shrink-0 flex-row items-center gap-2 border-b px-5 py-4">
            <SheetTitle className="text-base font-medium">{title}</SheetTitle>
            <Badge size="xs" radius="full" aria-label={count + " updates"}>
              {count}
            </Badge>
            <SheetDescription className="sr-only">
              {finance
                ? "Finance queue updates, disputes and payout records."
                : "Launch work, team meetings, decisions and follow-ups."}
            </SheetDescription>
            <SheetClose asChild>
              <Button
                className="ms-auto"
                variant="ghost"
                size="icon-sm"
                aria-label={
                  finance ? "Dismiss finance activity timeline" : "Dismiss activity timeline"
                }
              >
                <X />
              </Button>
            </SheetClose>
          </SheetHeader>
          <ScrollArea className="min-h-0 min-w-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:block! [&_[data-slot=scroll-area-viewport]>div]:w-full! [&_[data-slot=scroll-area-viewport]>div]:min-w-0!">
            <div className="p-4">
              {finance ? (
                <FinanceFeed state={records} onChange={setRecords} expanded />
              ) : (
                <TeamFeed state={team} onChange={setTeam} expanded />
              )}
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>
    </section>
  );
}
