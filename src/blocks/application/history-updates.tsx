// ReUI c-timeline-3 and c-timeline-4 (MIT) custom indicator rows.
import type { ReactNode } from "react";
import {
  TimelineContent,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from "@/components/reui/timeline";
import { cn } from "@/lib/utils";
import { HistoryAvatar } from "./history-shared";

export function ActivityRow({
  step,
  avatar,
  title,
  menu,
  children,
}: {
  step: number;
  avatar?: string;
  title: ReactNode;
  menu?: ReactNode;
  children: ReactNode;
}) {
  return (
    <TimelineItem
      step={step}
      className={cn(
        "min-w-0 gap-1 group-data-[orientation=vertical]/timeline:ms-10",
        !menu && "group-data-[orientation=vertical]/timeline:not-last:pb-5",
      )}
    >
      <TimelineHeader className="flex items-start gap-2">
        <TimelineSeparator
          className={cn(
            "bg-border",
            menu
              ? "group-data-[orientation=vertical]/timeline:-left-7 group-data-[orientation=vertical]/timeline:h-[calc(100%-2.25rem)] group-data-[orientation=vertical]/timeline:translate-y-7"
              : "group-data-[orientation=vertical]/timeline:-left-8 group-data-[orientation=vertical]/timeline:h-[calc(100%-2.25rem)] group-data-[orientation=vertical]/timeline:translate-y-7",
          )}
        />
        <TimelineIndicator
          className={cn(
            "flex items-center justify-center group-data-[orientation=vertical]/timeline:-top-0.5",
            menu
              ? "size-6 group-data-[orientation=vertical]/timeline:-left-7"
              : "size-7 group-data-[orientation=vertical]/timeline:-left-8",
            avatar ? "border-0" : "border bg-background",
          )}
        >
          {avatar ? (
            <HistoryAvatar name={avatar} className="size-full" />
          ) : (
            <span className="size-2 rounded-full bg-muted-foreground/40" />
          )}
        </TimelineIndicator>
        <TimelineTitle className="min-w-0 flex-1 font-normal text-muted-foreground">
          {title}
        </TimelineTitle>
        {menu}
      </TimelineHeader>
      <TimelineContent className="min-w-0 space-y-2">{children}</TimelineContent>
    </TimelineItem>
  );
}
