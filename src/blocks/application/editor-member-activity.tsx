import { format } from "date-fns";
import { Check } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Badge } from "@/components/reui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Spinner } from "@/components/ui/spinner";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Choice } from "../data/grid-advanced-shared";
import { MemberGroup } from "./editor-member-fields";
import { activityYears, memberActivity } from "./editor-member-model";

export function SyncBadge({ synced }: { synced: boolean }) {
  return synced ? (
    <Badge variant="success-light">
      <Check />
      Synced
    </Badge>
  ) : (
    <Badge variant="warning-light">
      <Spinner aria-hidden className="size-3 motion-reduce:animate-none" />
      Syncing
    </Badge>
  );
}

const tones: Record<number, string> = {
  3: "bg-foreground/20",
  7: "bg-foreground/45",
  8: "bg-foreground/60",
  14: "bg-foreground",
};

export function MemberActivity({
  year,
  changeYear,
  synced,
}: {
  year: string;
  changeYear: (value: string) => void;
  synced: boolean;
}) {
  const cells = useMemo(() => memberActivity(Number(year)), [year]);
  const active = cells.filter(({ count }) => count > 0);
  const [selection, setSelected] = useState<number>();
  const selected =
    selection ?? active.findIndex(({ date }) => date.getMonth() === 3 && date.getDate() === 22);
  const current = active[selected];
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  return (
    <MemberGroup
      title="User Activity"
      description="A lightweight trace of recent profile and workspace activity."
      action={
        <Choice
          label="Activity year"
          options={activityYears}
          value={year}
          onChange={(value) => {
            setSelected(undefined);
            changeYear(value);
          }}
          className="w-28"
        />
      }
      className="gap-4 p-5 py-5"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2" aria-live="polite">
        <Badge variant="outline" className="text-muted-foreground">
          {active.length} active days
        </Badge>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge asChild variant="outline" className="text-muted-foreground">
              <button
                type="button"
                onClick={() => buttons.current[selected]?.focus()}
                aria-label={
                  format(current.date, "EEEE, MMM d") + " · " + current.count + " activity events"
                }
              >
                {format(current.date, "MMM d")}
              </button>
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            {current.count} events on {format(current.date, "MMMM d, yyyy")}
          </TooltipContent>
        </Tooltip>
        <SyncBadge synced={synced} />
        <Badge variant="success-light">{synced ? "Synced just now" : "Synced 20m ago"}</Badge>
      </div>
      <div className="flex min-w-0 gap-2">
        <div
          aria-hidden
          className="grid h-fit gap-1 pt-0.5 text-center text-[9px] leading-3 text-muted-foreground"
        >
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
            <span key={day}>{day[0]}</span>
          ))}
        </div>
        <ScrollArea type="always" className="min-w-0 flex-1">
          <div className="w-max p-0.5 pb-3" role="group" aria-label={year + " activity"}>
            <div className="grid grid-flow-col grid-rows-7 gap-1">
              {cells.map((cell) => {
                const { date, count } = cell;
                const key = date.getTime();
                if (!count)
                  return <span key={key} aria-hidden className="size-3 rounded-full bg-muted" />;
                const position = active.indexOf(cell);
                const label = format(date, "EEEE, MMM d") + ": " + count + " events";
                return (
                  <Tooltip key={key}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        ref={(node) => {
                          buttons.current[position] = node;
                        }}
                        className={
                          "size-3 rounded-full outline-offset-1 focus-visible:outline-1 focus-visible:outline-ring " +
                          tones[count]
                        }
                        aria-label={label}
                        aria-pressed={selected === position}
                        tabIndex={selected === position ? 0 : -1}
                        onClick={() => setSelected(position)}
                        onKeyDown={(event) => {
                          const moves: Record<string, number> = {
                            Home: 0,
                            End: active.length - 1,
                            ArrowLeft: position - 1,
                            ArrowRight: position + 1,
                          };
                          const next = moves[event.key];
                          if (next === undefined) return;
                          event.preventDefault();
                          if (next < 0 || next >= active.length) return;
                          setSelected(next);
                          buttons.current[next]?.focus();
                        }}
                      />
                    </TooltipTrigger>
                    <TooltipContent>{label}</TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
            <div className="mt-2 grid grid-cols-12 text-xs text-muted-foreground" aria-hidden>
              {Array.from({ length: 12 }, (_, month) =>
                format(new Date(Number(year), month, 1), "MMM"),
              ).map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>
    </MemberGroup>
  );
}
